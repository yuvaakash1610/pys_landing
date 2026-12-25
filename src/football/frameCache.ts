import type { DecodedFrame } from './types'

interface CacheEntry {
  frame: DecodedFrame
  bytes: number
  lastUsed: number
}

function releaseFrame(frame: DecodedFrame) {
  if (typeof ImageBitmap !== 'undefined' && frame instanceof ImageBitmap) {
    try {
      frame.close()
    } catch {
      // Already closed
    }
  }
}

/**
 * Bounded LRU decoded-frame cache with strict RGBA memory budgeting.
 * - Pinned indices (first frame, final frame, currently displayed frame) are protected from eviction.
 * - Evicted ImageBitmaps are explicitly closed via .close() to free GPU/pixel memory immediately.
 */
export class DecodedFrameCache {
  private entries = new Map<number, CacheEntry>()
  private pinned = new Set<number>()
  private totalBytes = 0
  private tick = 0
  private budgetBytes: number

  constructor(budgetBytes: number) {
    this.budgetBytes = Math.max(4 * 1024 * 1024, budgetBytes)
  }

  get size(): number {
    return this.entries.size
  }

  get memoryBytes(): number {
    return this.totalBytes
  }

  get budget(): number {
    return this.budgetBytes
  }

  setBudget(nextBudgetBytes: number) {
    this.budgetBytes = Math.max(4 * 1024 * 1024, nextBudgetBytes)
    this.evictIfNeeded()
  }

  has(index: number): boolean {
    return this.entries.has(index)
  }

  get(index: number): DecodedFrame | undefined {
    const entry = this.entries.get(index)
    if (!entry) return undefined
    entry.lastUsed = ++this.tick
    return entry.frame
  }

  setPinned(indices: Iterable<number>) {
    this.pinned = new Set(indices)
  }

  set(index: number, frame: DecodedFrame, width: number, height: number) {
    const existing = this.entries.get(index)
    if (existing) {
      if (existing.frame !== frame) releaseFrame(existing.frame)
      this.totalBytes -= existing.bytes
    }
    const bytes = Math.max(1, width * height * 4)
    this.entries.set(index, { frame, bytes, lastUsed: ++this.tick })
    this.totalBytes += bytes
    this.evictIfNeeded()
  }

  private evictIfNeeded() {
    while (this.totalBytes > this.budgetBytes) {
      let victimKey = -1
      let oldestTick = Infinity
      for (const [key, entry] of this.entries) {
        if (this.pinned.has(key)) continue
        if (entry.lastUsed < oldestTick) {
          oldestTick = entry.lastUsed
          victimKey = key
        }
      }
      if (victimKey === -1) break
      const victim = this.entries.get(victimKey)
      if (victim) {
        this.totalBytes -= victim.bytes
        releaseFrame(victim.frame)
        this.entries.delete(victimKey)
      }
    }
  }

  clear() {
    for (const entry of this.entries.values()) {
      releaseFrame(entry.frame)
    }
    this.entries.clear()
    this.totalBytes = 0
    this.pinned.clear()
  }
}
