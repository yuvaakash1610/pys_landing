export type VariantId = 'desktop' | 'tablet' | 'mobile'

export interface SequenceVariant {
  width: number
  height: number
  format: string
  quality: number
  totalBytes: number
  frames: string[]
}

export interface FootballSequenceManifest {
  version: string
  frameCount: number
  firstFrame: number
  lastFrame: number
  sourceDimensions: { width: number; height: number }
  aspectRatio: number
  sourceTotalBytes: number
  variants: Record<VariantId, SequenceVariant>
}

export type DecodedFrame = ImageBitmap | HTMLImageElement

export interface CoverRect {
  dx: number
  dy: number
  dw: number
  dh: number
}

export interface SequenceStats {
  variant: VariantId
  frameCount: number
  requestedFrame: number
  displayedFrame: number
  decodedCount: number
  memoryBytes: number
  budgetBytes: number
  inflightCount: number
  loadedUrls: number
  lastDrawMs: number
}

export interface DeviceSignals {
  viewportWidth: number
  viewportHeight: number
  dpr: number
  deviceMemory?: number
  hardwareConcurrency?: number
  effectiveType?: string
  saveData?: boolean
}
