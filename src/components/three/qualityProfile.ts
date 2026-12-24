export type QualityTier = 'high' | 'medium' | 'low' | 'mobile'

export interface QualityProfile {
  tier: QualityTier
  /** Target [min, max] DPR passed to R3F Canvas / adaptive scaler */
  dprMin: number
  dprMax: number
  /** Whether real-time directional shadow maps are enabled */
  shadows: boolean
  /** How many upcoming chapters ahead to prewarm during idle time (prevents cold-scroll contention) */
  prewarmAhead: number
  /** Delay after mount before starting idle prewarming so immediate user scrolls stay responsive */
  prewarmDelayMs: number
  /** Maximum antialias setting requested at context creation */
  antialias: boolean
}

export const QUALITY_PROFILES: Record<QualityTier, QualityProfile> = {
  high: {
    tier: 'high',
    dprMin: 1,
    dprMax: 1.35,
    shadows: true,
    prewarmAhead: 2,
    prewarmDelayMs: 650,
    antialias: true
  },
  medium: {
    tier: 'medium',
    dprMin: 1,
    dprMax: 1.15,
    shadows: true,
    prewarmAhead: 2,
    prewarmDelayMs: 900,
    antialias: false
  },
  low: {
    tier: 'low',
    dprMin: 0.75,
    dprMax: 1.0,
    shadows: false,
    prewarmAhead: 1,
    prewarmDelayMs: 1300,
    antialias: false
  },
  mobile: {
    tier: 'mobile',
    dprMin: 0.75,
    dprMax: 1.0,
    shadows: false,
    prewarmAhead: 1,
    prewarmDelayMs: 1200,
    antialias: true
  }
}

const STEP_DOWN_ORDER: QualityTier[] = ['high', 'medium', 'low']

export function lowerTier(tier: QualityTier): QualityTier {
  if (tier === 'mobile') return 'low'
  const idx = STEP_DOWN_ORDER.indexOf(tier)
  return idx >= 0 && idx < STEP_DOWN_ORDER.length - 1 ? STEP_DOWN_ORDER[idx + 1] : tier
}

export function higherTier(tier: QualityTier): QualityTier {
  if (tier === 'mobile' || tier === 'low') return 'medium'
  const idx = STEP_DOWN_ORDER.indexOf(tier)
  return idx > 0 ? STEP_DOWN_ORDER[idx - 1] : tier
}

/**
 * Picks a sensible initial rendering tier using hardware capability hints
 * (viewport, pointer type, deviceMemory, hardwareConcurrency, WebGL renderer hint).
 * Always treated as a hint — runtime frame-time monitoring adjusts if needed.
 */
export function detectInitialQuality(): QualityProfile {
  if (typeof window === 'undefined') return QUALITY_PROFILES.medium

  const width = window.innerWidth
  const coarse = window.matchMedia?.('(pointer: coarse)').matches ?? false
  const isMobile = width < 760 || (coarse && width < 1024)
  if (isMobile) return QUALITY_PROFILES.mobile

  const nav = navigator as Navigator & { deviceMemory?: number }
  const mem = nav.deviceMemory ?? 8
  const cores = nav.hardwareConcurrency ?? 4

  // Probe GPU renderer string gently without keeping a stray context alive
  let gpu = ''
  try {
    const canvas = document.createElement('canvas')
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl')
    const ext = gl?.getExtension('WEBGL_debug_renderer_info')
    if (gl && ext) {
      gpu = String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) || '')
    }
    gl?.getExtension('WEBGL_lose_context')?.loseContext()
  } catch {
    gpu = ''
  }

  const isSoftware = /swiftshader|llvmpipe|software/i.test(gpu)
  const isDedicated = /nvidia|geforce|rtx|gtx|radeon rx|radeon pro|apple m[1-4] (pro|max|ultra)/i.test(gpu)
  const isIntegrated = /intel|uhd|iris|arc|vega|radeon graphics|adreno|mali/i.test(gpu)

  if (isSoftware || mem <= 2 || cores <= 2) return QUALITY_PROFILES.low
  if (isDedicated && mem >= 8 && cores >= 6) return QUALITY_PROFILES.high
  if (isIntegrated || mem <= 4 || cores <= 4) return QUALITY_PROFILES.medium
  return QUALITY_PROFILES.medium
}

/**
 * Hysteresis-guarded frame-time monitor.
 * Only recommends stepping quality down or up after a sustained observation window
 * with a cooldown so quality never oscillates every few frames.
 */
export class AdaptiveQualityMonitor {
  private samples: number[] = []
  private lastSwitchAt = 0
  private readonly windowSize = 18
  private readonly cooldownMs = 4500

  record(dtMs: number, now: number, current: QualityTier): QualityTier | null {
    // Ignore tab-backgrounding gaps or one-off shader stalls
    if (dtMs <= 0 || dtMs > 400) return null
    this.samples.push(dtMs)
    if (this.samples.length < this.windowSize) return null

    const sum = this.samples.reduce((a, b) => a + b, 0)
    const avg = sum / this.samples.length
    this.samples.length = 0

    if (now - this.lastSwitchAt < this.cooldownMs) return null

    if (avg > 38 && current !== 'low') {
      this.lastSwitchAt = now
      return lowerTier(current)
    }
    if (avg < 15.5 && current === 'low') {
      this.lastSwitchAt = now
      return 'medium'
    }
    return null
  }
}
