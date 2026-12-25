import { DecodedFrameCache } from './frameCache'
import type { DecodedFrame } from './types'

interface QueueTask {
  index: number
  priority: number
}

interface BlobEntry {
  blob: Blob
  bytes: number
  lastUsed: number
}

interface LoaderOptions {
  urls: string[]
  width: number
  height: number
  cache: DecodedFrameCache
  concurrency: number
  blobBudgetBytes?: number
  onFrameDecoded?: (index: number) => void
  onError?: (index: number, err: unknown) => void
}

async function decodeFromBlob(blob: Blob): Promise<DecodedFrame> {
  if (typeof createImageBitmap === 'function') {
    return createImageBitmap(blob)
  }
  const objectUrl = URL.createObjectURL(blob)
  try {
    const img = new Image()
    img.decoding = 'async'
    img.src = objectUrl
    await img.decode()
    return img
  } finally {
    URL.revokeObjectURL(objectUrl)
  }
}

/**
 * Deduplicated, bounded-concurrency predictive frame loader.
 * - Retains a bounded compressed Blob cache separately so evicted frames can re-decode
 *   without forcing an immediate network request, without retaining the entire sequence.
 * - Prioritizes frames in the active scroll direction + backward buffer + final frame.
 * - Bounds retries (max 2) and supports clean abort on unmount.
 */
export class FrameLoader {
  private readonly urls: string[]
  private readonly width: number
  private readonly height: number
  private readonly cache: DecodedFrameCache
  private concurrency: number
  private readonly onFrameDecoded?: (index: number) => void
  private readonly onError?: (index: number, err: unknown) => void

  private blobCache = new Map<number, BlobEntry>()
  private blobBytes = 0
  private readonly blobBudgetBytes: number
  private blobTick = 0
  private inflight = new Map<number, AbortController>()
  private retryCounts = new Map<number, number>()
  private queue: QueueTask[] = []
  private queuedSet = new Set<number>()
  private disposed = false
  private paused = false
  private deferSort = false
  private lastPriorityCenter = -1

  constructor(options: LoaderOptions) {
    this.urls = options.urls
    this.width = options.width
    this.height = options.height
    this.cache = options.cache
    this.concurrency = Math.max(1, options.concurrency)
    this.blobBudgetBytes = Math.max(2 * 1024 * 1024, options.blobBudgetBytes ?? 16 * 1024 * 1024)
    this.onFrameDecoded = options.onFrameDecoded
    this.onError = options.onError
  }

  get inflightCount(): number {
    return this.inflight.size
  }

  get loadedCount(): number {
    return this.blobCache.size
  }

  setConcurrency(n: number) {
    this.concurrency = Math.max(1, Math.min(8, n))
    this.pump()
  }

  setPaused(paused: boolean) {
    if (this.paused === paused) return
    this.paused = paused
    if (!paused) this.pump()
  }

  /**
   * Queues a frame index with a priority (lower number = fetched/decoded sooner).
   */
  enqueue(index: number, priority: number) {
    if (this.disposed || index < 0 || index >= this.urls.length) return
    if (this.cache.has(index) || this.inflight.has(index)) return
    const attempts = this.retryCounts.get(index) ?? 0
    if (attempts >= 2) return

    if (this.queuedSet.has(index)) {
      const existing = this.queue.find((t) => t.index === index)
      if (existing && priority < existing.priority) {
        existing.priority = priority
        if (!this.deferSort) this.queue.sort((a, b) => a.priority - b.priority)
      }
      return
    }

    this.queue.push({ index, priority })
    this.queuedSet.add(index)
    if (!this.deferSort) {
      this.queue.sort((a, b) => a.priority - b.priority)
      this.pump()
    }
  }

  /**
   * Predictively prioritizes a window around `centerIndex` weighted toward scroll direction.
   * Sorts the queue ONCE instead of once per enqueued index.
   */
  prioritizeWindow(centerIndex: number, direction: 1 | -1, forwardRadius = 14, backwardRadius = 8) {
    if (this.disposed) return
    const last = this.urls.length - 1
    const priorityJump = this.lastPriorityCenter < 0 || Math.abs(centerIndex - this.lastPriorityCenter) >= 6
    this.lastPriorityCenter = centerIndex
    if (priorityJump) {
      // Fast scrolling can leave several background requests occupying all
      // decode slots. Abort only clearly stale requests; nearby work remains
      // intact and browser HTTP caching avoids a costly network refetch.
      const keepRadius = Math.max(forwardRadius, backwardRadius) + 10
      for (const [index, controller] of this.inflight) {
        if (index !== 0 && index !== last && Math.abs(index - centerIndex) > keepRadius) {
          controller.abort()
        }
      }
    }
    this.deferSort = true
    try {
      // Always protect first frame, final frame, and exact current frame
      this.enqueue(centerIndex, 0)
      this.enqueue(0, 1)
      this.enqueue(last, 2)

      for (let d = 1; d <= forwardRadius; d++) {
        this.enqueue(centerIndex + d * direction, 10 + d)
      }
      for (let d = 1; d <= backwardRadius; d++) {
        this.enqueue(centerIndex - d * direction, 30 + d * 2)
      }
    } finally {
      this.deferSort = false
    }
    this.queue.sort((a, b) => a.priority - b.priority)
    this.pump()
  }

  /**
   * Schedules background loading for all remaining frames at low priority.
   */
  enqueueRemaining() {
    if (this.disposed) return
    this.deferSort = true
    try {
      for (let i = 0; i < this.urls.length; i++) {
        this.enqueue(i, 100 + i)
      }
    } finally {
      this.deferSort = false
    }
    this.queue.sort((a, b) => a.priority - b.priority)
    this.pump()
  }

  private pump() {
    while (!this.disposed && !this.paused && this.inflight.size < this.concurrency && this.queue.length > 0) {
      const task = this.queue.shift()!
      this.queuedSet.delete(task.index)
      if (this.cache.has(task.index) || this.inflight.has(task.index)) continue
      void this.loadOne(task.index)
    }
  }

  private async loadOne(index: number) {
    const controller = new AbortController()
    this.inflight.set(index, controller)

    try {
      const cachedBlob = this.blobCache.get(index)
      let blob = cachedBlob?.blob
      if (cachedBlob) cachedBlob.lastUsed = ++this.blobTick
      if (!blob) {
        const res = await fetch(this.urls[index], { signal: controller.signal, cache: 'force-cache' })
        if (!res.ok) throw new Error(`HTTP ${res.status} loading frame ${index + 1}`)
        blob = await res.blob()
        if (this.disposed) return
        this.blobCache.set(index, { blob, bytes: blob.size, lastUsed: ++this.blobTick })
        this.blobBytes += blob.size
        this.evictBlobsIfNeeded()
      }

      const decoded = await decodeFromBlob(blob)
      if (this.disposed) {
        if (typeof ImageBitmap !== 'undefined' && decoded instanceof ImageBitmap) {
          decoded.close()
        }
        return
      }
      this.cache.set(index, decoded, this.width, this.height)
      this.retryCounts.delete(index)
      this.onFrameDecoded?.(index)
    } catch (err) {
      if ((err as Error)?.name === 'AbortError' || this.disposed) return
      const next = (this.retryCounts.get(index) ?? 0) + 1
      this.retryCounts.set(index, next)
      this.onError?.(index, err)
    } finally {
      this.inflight.delete(index)
      this.pump()
    }
  }

  dispose() {
    this.disposed = true
    for (const ctrl of this.inflight.values()) {
      ctrl.abort()
    }
    this.inflight.clear()
    this.queue.length = 0
    this.queuedSet.clear()
    this.blobCache.clear()
    this.blobBytes = 0
  }

  private evictBlobsIfNeeded() {
    while (this.blobBytes > this.blobBudgetBytes && this.blobCache.size > 0) {
      let victimKey = -1
      let oldest = Infinity
      for (const [key, entry] of this.blobCache) {
        if (entry.lastUsed < oldest) {
          oldest = entry.lastUsed
          victimKey = key
        }
      }
      if (victimKey < 0) break
      const victim = this.blobCache.get(victimKey)
      if (!victim) break
      this.blobBytes -= victim.bytes
      this.blobCache.delete(victimKey)
    }
  }
}
