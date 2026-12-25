import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react'
import { DecodedFrameCache } from './frameCache'
import { FrameLoader } from './frameLoader'
import {
  computeCanvasDpr,
  computeCoverRect,
  findNearestDecodedFrame,
  progressToFrameIndex,
  selectConcurrency,
  selectMemoryBudgetBytes,
  selectVariant
} from './sequenceMath'
import type { CoverRect, DeviceSignals, FootballSequenceManifest, SequenceStats, VariantId } from './types'

export interface FootballSequenceHandle {
  /** Called synchronously from Scene.tsx's master useFrame loop — zero duplicate rAF loops! */
  sync: (opacity: number, frameProgress: number) => void
  /** Starts predictive asset fetching early before the transition begins */
  prime: () => void
}

interface FootballSequenceLayerProps {
  reducedMotion: boolean
  manifestUrl?: string
  initialPosterUrl?: string
  statsKey?: '__PYS_FOOTBALL_SEQ__' | '__PYS_BADMINTON_SEQ__' | '__PYS_CRICKET_SEQ__' | '__PYS_FITNESS_SEQ__' | '__PYS_SALON_SEQ__' | '__PYS_CARWASH_SEQ__' | '__PYS_VENUES_SEQ__' | '__PYS_EXPERIENCE_SEQ__'
  mobileFocalX?: number
  zIndex?: number
  layerClassName?: string
  primeDelayMs?: number
}

const DEFAULT_MANIFEST_URL = '/assets/football-sequence/manifest.json'
const DEFAULT_FIRST_FRAME_POSTER = '/assets/football-sequence/desktop/frame-001.webp?v=6bf6ad88'

function readDeviceSignals(): DeviceSignals {
  const nav = navigator as Navigator & {
    deviceMemory?: number
    connection?: { effectiveType?: string; saveData?: boolean }
  }
  return {
    viewportWidth: window.innerWidth,
    viewportHeight: window.innerHeight,
    dpr: window.devicePixelRatio || 1,
    deviceMemory: nav.deviceMemory,
    hardwareConcurrency: nav.hardwareConcurrency,
    effectiveType: nav.connection?.effectiveType,
    saveData: nav.connection?.saveData
  }
}

/**
 * Full-viewport Football 2D image-sequence layer integrated directly into the
 * original master timeline (Scene.tsx).
 *
 * - Zero separate ScrollTrigger, zero pinning, zero duplicate rAF loop
 * - Opacity and frame index are driven directly by the master damped `progress`
 * - Smooth scene-to-scene crossfades for both intro ↔ football and football ↔ badminton
 * - Zero crossfades between individual frames of the football sequence
 * - Preserves optimized WebP variants, predictive preloading, bounded LRU cache, and ImageBitmap.close()
 */
export const FootballSequenceLayer = forwardRef<FootballSequenceHandle, FootballSequenceLayerProps>(
  function FootballSequenceLayer(
    {
      reducedMotion,
      manifestUrl = DEFAULT_MANIFEST_URL,
      initialPosterUrl = DEFAULT_FIRST_FRAME_POSTER,
      statsKey = '__PYS_FOOTBALL_SEQ__',
      mobileFocalX = 0.66,
      zIndex = 2,
      layerClassName = 'football-seq-layer',
      primeDelayMs = 150
    },
    ref
  ) {
    const layerRef = useRef<HTMLDivElement>(null)
    const canvasRef = useRef<HTMLCanvasElement>(null)
    const posterRef = useRef<HTMLImageElement>(null)
    const [posterUrl, setPosterUrl] = useState(initialPosterUrl)

    const engineRef = useRef<{
      sync: (opacity: number, frameProgress: number) => void
      prime: () => void
    } | null>(null)

    useImperativeHandle(
      ref,
      () => ({
        sync: (opacity: number, frameProgress: number) => {
          engineRef.current?.sync(opacity, frameProgress)
        },
        prime: () => {
          engineRef.current?.prime()
        }
      }),
      []
    )

    useEffect(() => {
      const layer = layerRef.current
      const canvas = canvasRef.current
      const poster = posterRef.current
      if (!layer) return

      const ctx = !reducedMotion && canvas
        ? canvas.getContext('2d', { alpha: false, desynchronized: true })
        : null

      let disposed = false
      let manifest: FootballSequenceManifest | null = null
      let variantId: VariantId = 'desktop'
      let cache: DecodedFrameCache | null = null
      let loader: FrameLoader | null = null
      let activeRect: CoverRect = { dx: 0, dy: 0, dw: 0, dh: 0 }
      let canvasW = 0
      let canvasH = 0
      let srcW = 1124
      let srcH = 606
      let lastRequested = 0
      let lastDisplayed = -1
      let lastDirection: 1 | -1 = 1
      let lastOpacity = -1
      let lastDrawMs = 0
      let hasRevealedCanvas = false
      let startedPreload = false
      const diagnosticsEnabled = Boolean(
        (window as Window & { __PYS_ENABLE_DIAGNOSTICS__?: boolean }).__PYS_ENABLE_DIAGNOSTICS__
      )

      const publishStats = () => {
        if (!diagnosticsEnabled || !manifest || !cache || !loader) return
        const stats: SequenceStats = {
          variant: variantId,
          frameCount: manifest.frameCount,
          requestedFrame: lastRequested,
          displayedFrame: lastDisplayed,
          decodedCount: cache.size,
          memoryBytes: cache.memoryBytes,
          budgetBytes: cache.budget,
          inflightCount: loader.inflightCount,
          loadedUrls: loader.loadedCount,
          lastDrawMs: Number(lastDrawMs.toFixed(2))
        }
        ;(window as unknown as Record<string, SequenceStats>)[statsKey] = stats
      }

      const drawFrameIndex = (targetIdx: number): boolean => {
        if (!ctx || !cache || !manifest || canvasW <= 0 || canvasH <= 0) return false
        const idx = findNearestDecodedFrame(
          targetIdx,
          (i) => cache!.has(i),
          manifest.frameCount,
          manifest.frameCount
        )
        if (idx === -1) return false
        if (idx === lastDisplayed && hasRevealedCanvas) return true

        const frame = cache.get(idx)
        if (!frame) return false

        const t0 = performance.now()
        ctx.drawImage(frame, activeRect.dx, activeRect.dy, activeRect.dw, activeRect.dh)
        lastDrawMs = performance.now() - t0
        lastDisplayed = idx

        const last = manifest.frameCount - 1
        cache.setPinned([0, last, idx])

        if (!hasRevealedCanvas) {
          hasRevealedCanvas = true
          if (canvas) canvas.classList.add('is-ready')
          if (poster) poster.classList.add('is-hidden')
        }
        return true
      }

      const resizeCanvas = () => {
        if (!canvas || !ctx) return
        const rect = layer.getBoundingClientRect()
        if (rect.width <= 0 || rect.height <= 0) return
        const dpr = computeCanvasDpr(window.devicePixelRatio || 1, window.innerWidth)
        const nextW = Math.max(1, Math.round(rect.width * dpr))
        const nextH = Math.max(1, Math.round(rect.height * dpr))
        if (nextW === canvasW && nextH === canvasH) return
        canvasW = nextW
        canvasH = nextH
        canvas.width = nextW
        canvas.height = nextH
        const focalX = window.innerWidth < 760 ? mobileFocalX : 0.5
        activeRect = computeCoverRect(srcW, srcH, nextW, nextH, focalX, 0.5)
        lastDisplayed = -1
        drawFrameIndex(lastRequested)
      }

      const startLoading = async () => {
        if (startedPreload || disposed || reducedMotion) return
        startedPreload = true
        try {
          const res = await fetch(manifestUrl, { cache: 'force-cache' })
          if (!res.ok) throw new Error(`HTTP ${res.status}`)
          const loadedManifest = (await res.json()) as FootballSequenceManifest
          if (disposed) return

          manifest = loadedManifest
          const signals = readDeviceSignals()
          variantId = selectVariant(signals)
          const variant = manifest.variants[variantId]
          srcW = variant.width
          srcH = variant.height
          setPosterUrl(variant.frames[0])

          const focalX = window.innerWidth < 760 ? mobileFocalX : 0.5
          activeRect = computeCoverRect(srcW, srcH, canvasW, canvasH, focalX, 0.5)
          cache = new DecodedFrameCache(selectMemoryBudgetBytes(signals))
          loader = new FrameLoader({
            urls: variant.frames,
            width: variant.width,
            height: variant.height,
            cache,
            concurrency: selectConcurrency(signals),
            blobBudgetBytes: Math.min(
              16 * 1024 * 1024,
              Math.max(4 * 1024 * 1024, selectMemoryBudgetBytes(signals) * 0.18)
            ),
            onFrameDecoded: (decodedIdx) => {
              if (disposed) return
              if (decodedIdx === lastRequested || !hasRevealedCanvas) {
                drawFrameIndex(lastRequested)
              }
              publishStats()
            }
          })

          // Prioritize exact first frame, final frame, and initial consecutive window
          loader.prioritizeWindow(lastRequested, lastDirection, 14, 4)

          const ric = (
            window as Window & {
              requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number
            }
          ).requestIdleCallback
          if (typeof ric === 'function') {
            ric(
              () => {
                if (!disposed) loader?.enqueueRemaining()
              },
              { timeout: 600 }
            )
          } else {
            window.setTimeout(() => {
              if (!disposed) loader?.enqueueRemaining()
            }, 120)
          }
        } catch {
          // Static first-frame poster stays visible on network failure
        }
      }

      const sync = (opacity: number, frameProgress: number) => {
        const clampedOp = opacity <= 0.002 ? 0 : opacity >= 0.998 ? 1 : opacity
        if (Math.abs(clampedOp - lastOpacity) > 0.001) {
          lastOpacity = clampedOp
          layer.style.opacity = clampedOp === 0 ? '0' : clampedOp === 1 ? '1' : clampedOp.toFixed(4)
          layer.style.visibility = clampedOp > 0 ? 'visible' : 'hidden'
        }

        if (clampedOp > 0 && !startedPreload) {
          void startLoading()
        }

        if (reducedMotion || !manifest) return

        const nextIdx = progressToFrameIndex(frameProgress, manifest.frameCount)
        if (nextIdx !== lastRequested) {
          lastDirection = nextIdx >= lastRequested ? 1 : -1
          lastRequested = nextIdx
          if (clampedOp > 0) {
            loader?.prioritizeWindow(nextIdx, lastDirection, 14, 8)
          }
        }

        if (clampedOp > 0) {
          drawFrameIndex(nextIdx)
          publishStats()
        }
      }

      resizeCanvas()

      let resizeRaf: number | null = null
      const ro = new ResizeObserver(() => {
        if (resizeRaf !== null) return
        resizeRaf = requestAnimationFrame(() => {
          resizeRaf = null
          if (!disposed) resizeCanvas()
        })
      })
      ro.observe(layer)

      engineRef.current = {
        sync,
        prime: () => {
          void startLoading()
        }
      }

      // Prime frame 001 early so it's decoded before the scene fade begins
      const primeTimer = window.setTimeout(() => {
        if (!disposed) void startLoading()
      }, primeDelayMs)

      return () => {
        disposed = true
        engineRef.current = null
        window.clearTimeout(primeTimer)
        if (resizeRaf !== null) cancelAnimationFrame(resizeRaf)
        ro.disconnect()
        loader?.dispose()
        cache?.clear()
      }
    }, [reducedMotion, manifestUrl, statsKey, mobileFocalX, primeDelayMs])

    return (
      <div
        ref={layerRef}
        className={`football-seq-layer ${layerClassName}`}
        aria-hidden="true"
        style={{ opacity: 0, visibility: 'hidden', zIndex }}
      >
        <img
          ref={posterRef}
          src={posterUrl}
          alt=""
          className="football-seq-poster"
          decoding="async"
          fetchPriority="low"
        />
        {!reducedMotion && <canvas ref={canvasRef} className="football-seq-canvas" />}
      </div>
    )
  }
)
