import type { CoverRect, DeviceSignals, VariantId } from './types'

export function clamp(n: number, min = 0, max = 1): number {
  return n < min ? min : n > max ? max : n
}

/**
 * Deterministic mapping from normalized scroll progress [0..1] to frame index [0..frameCount-1].
 * Guarantees exact first frame (0) at progress 0 and exact final frame (frameCount - 1) at progress 1.
 */
export function progressToFrameIndex(progress: number, frameCount: number): number {
  if (frameCount <= 1) return 0
  return Math.round(clamp(progress, 0, 1) * (frameCount - 1))
}

/**
 * Calculates aspect-ratio-preserving "cover" destination rectangle inside a canvas.
 * Focal point defaults slightly right-of-center vertically centered to preserve turf & goalpost framing.
 */
export function computeCoverRect(
  srcW: number,
  srcH: number,
  dstW: number,
  dstH: number,
  focalX = 0.5,
  focalY = 0.5
): CoverRect {
  if (srcW <= 0 || srcH <= 0 || dstW <= 0 || dstH <= 0) {
    return { dx: 0, dy: 0, dw: dstW, dh: dstH }
  }
  const srcRatio = srcW / srcH
  const dstRatio = dstW / dstH
  let dw: number
  let dh: number
  if (dstRatio > srcRatio) {
    dw = dstW
    dh = dstW / srcRatio
  } else {
    dh = dstH
    dw = dstH * srcRatio
  }
  const dx = (dstW - dw) * clamp(focalX, 0, 1)
  const dy = (dstH - dh) * clamp(focalY, 0, 1)
  return { dx, dy, dw, dh }
}

/**
 * Chooses the optimal responsive WebP variant based on viewport, DPR, memory, and network signals.
 * Never downloads multiple complete resolution variants on the same device.
 */
export function selectVariant(signals: DeviceSignals): VariantId {
  const effectiveW = signals.viewportWidth * Math.min(2, Math.max(1, signals.dpr))
  const mem = signals.deviceMemory ?? 8
  const slowNet =
    signals.saveData === true ||
    signals.effectiveType === 'slow-2g' ||
    signals.effectiveType === '2g' ||
    signals.effectiveType === '3g'

  if (signals.viewportWidth < 700 || mem <= 2 || slowNet) {
    return 'mobile'
  }
  if (signals.viewportWidth < 1100 || effectiveW <= 1150 || mem <= 4) {
    return 'tablet'
  }
  return 'desktop'
}

/**
 * Returns the maximum bounded decoded-frame RGBA pixel budget (bytes) for the current device.
 */
export function selectMemoryBudgetBytes(signals: DeviceSignals): number {
  const mem = signals.deviceMemory ?? 8
  if (mem <= 2 || signals.viewportWidth < 600) {
    return 32 * 1024 * 1024 // 32 MiB
  }
  if (signals.viewportWidth < 1024 || mem <= 4) {
    return 64 * 1024 * 1024 // 64 MiB
  }
  return 112 * 1024 * 1024 // 112 MiB
}

/**
 * Returns bounded network concurrency based on device & network signals.
 */
export function selectConcurrency(signals: DeviceSignals): number {
  if (
    signals.saveData === true ||
    signals.effectiveType === 'slow-2g' ||
    signals.effectiveType === '2g'
  ) {
    return 2
  }
  if (signals.viewportWidth < 760 || signals.effectiveType === '3g') {
    return 3
  }
  return 5
}

/**
 * Finds the closest available decoded frame index to `target`, searching within `maxDistance`.
 * Returns -1 if no nearby decoded frame is available.
 */
export function findNearestDecodedFrame(
  target: number,
  isDecoded: (index: number) => boolean,
  frameCount: number,
  maxDistance = 12
): number {
  if (isDecoded(target)) return target
  for (let d = 1; d <= maxDistance; d++) {
    const back = target - d
    if (back >= 0 && isDecoded(back)) return back
    const fwd = target + d
    if (fwd < frameCount && isDecoded(fwd)) return fwd
  }
  return -1
}

/**
 * Computes effective capped canvas DPR without needlessly multiplying pixel count.
 */
export function computeCanvasDpr(rawDpr: number, viewportWidth: number, lowPerf = false): number {
  const dpr = Math.max(1, rawDpr || 1)
  if (lowPerf) return 1
  if (viewportWidth < 760) return Math.min(1.5, dpr)
  return Math.min(1.75, dpr)
}
