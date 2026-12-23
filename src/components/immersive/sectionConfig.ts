export type Vec3 = [number, number, number]

export interface PartRule {
  /** Regex matching the GLB node name (case-insensitive) */
  match: RegExp
  /**
   * Desired architectural separation offset when progress === 0 (exploded).
   * ExplodedModel mathematically clamps this (via world-space Box3 validation)
   * so the ENTIRE transformed geometry remains strictly inside the assembled model's envelope!
   */
  offset: Vec3
  /** Subtle Euler rotation offset (radians) when progress === 0 */
  rotation?: Vec3
  /** Scale multiplier when progress === 0 (defaults to 1) */
  scale?: number
  /** Normalized scroll range [start, end] during which this part animates from exploded → assembled */
  range: [number, number]
}

export interface AssemblyPhase {
  label: string
  at: number
}

export interface ExplodedConfig {
  id: string
  /** Static showcase pin duration AFTER assembly reaches 100% (e.g. '+=65%') */
  pinDistance: string
  phases: AssemblyPhase[]
  rules: PartRule[]
}

/**
 * Badminton Court — Controlled bounded architectural exploded view.
 * Node names verified from public/models/badminton-architecture.glb:
 *   Acoustic panels, Aluminium reveals, Anodized accents, Glazing, Mesh,
 *   Milled steel, Overgrip, Powder coated trusses, Recessed lighting, White tape
 *
 * Notice all directions are deliberately inward/vertical so every component stays
 * inside the original building envelope and recognizable as a badminton court.
 */
export const badmintonExplodedConfig: ExplodedConfig = {
  id: 'badminton',
  pinDistance: '+=65%',
  phases: [
    { label: 'Exploded', at: 0 },
    { label: 'Floor', at: 0.2 },
    { label: 'Structure', at: 0.45 },
    { label: 'Roof', at: 0.7 },
    { label: 'Details', at: 0.9 },
    { label: 'Complete', at: 1 }
  ],
  rules: [
    // Floor / court-level details (0% → 30%)
    {
      match: /^Anodized accents$/i,
      offset: [0, 0.55, 0],
      rotation: [0, -0.08, 0],
      range: [0.0, 0.3]
    },
    {
      match: /^Overgrip$/i,
      offset: [0, 0.65, 0],
      rotation: [0, 0.08, 0],
      range: [0.02, 0.32]
    },
    // Structural walls & glazing (12% → 60%) — gentle inward/vertical shifts, never outside envelope
    {
      match: /^Acoustic panels$/i,
      offset: [0, -0.85, 0],
      scale: 0.94,
      range: [0.1, 0.55]
    },
    {
      match: /^Aluminium reveals$/i,
      offset: [0, -0.55, 0],
      scale: 0.95,
      range: [0.16, 0.62]
    },
    {
      match: /^Glazing$/i,
      offset: [0, -1.15, 0],
      scale: 0.96,
      range: [0.22, 0.68]
    },
    // Roof trusses & beams (35% → 82%) — descend from upper interior region into place
    {
      match: /^Powder coated trusses$/i,
      offset: [0, -1.45, 0],
      scale: 0.96,
      range: [0.34, 0.8]
    },
    // Ceiling lighting (48% → 90%) — drop gently downward inside the ceiling cavity
    {
      match: /^Recessed lighting$/i,
      offset: [0, -1.75, 0],
      scale: 0.97,
      range: [0.46, 0.9]
    },
    // Net posts, mesh, and white tape (55% → 100%) — lift/settle right inside center court
    {
      match: /^Milled steel$/i,
      offset: [0, 0.95, 0],
      range: [0.52, 0.92]
    },
    {
      match: /^Mesh$/i,
      offset: [0, 1.35, 0],
      range: [0.58, 0.96]
    },
    {
      match: /^White tape$/i,
      offset: [0, 1.55, 0],
      range: [0.64, 1.0]
    }
  ]
}

/**
 * Football Pitch — Verified nodes from public/models/football-shell.glb
 */
export const footballExplodedConfig: ExplodedConfig = {
  id: 'football',
  pinDistance: '+=55%',
  phases: [
    { label: 'Exploded', at: 0 },
    { label: 'Base', at: 0.25 },
    { label: 'Pitch', at: 0.55 },
    { label: 'Enclosure', at: 0.85 },
    { label: 'Complete', at: 1 }
  ],
  rules: [
    {
      match: /Site.foundation/i,
      offset: [0, 0.25, 0],
      scale: 0.97,
      range: [0.0, 0.35]
    },
    {
      match: /Pitch.markings/i,
      offset: [0, 0.75, 0],
      range: [0.2, 0.6]
    },
    {
      match: /Galvanized.posts/i,
      offset: [0, -0.65, 0],
      scale: 0.96,
      range: [0.38, 0.82]
    },
    {
      match: /Tension.mesh/i,
      offset: [0, -0.95, 0],
      scale: 0.96,
      range: [0.52, 1.0]
    }
  ]
}

/**
 * Cricket Nets — Verified nodes from public/models/cricket-shell.glb
 */
export const cricketExplodedConfig: ExplodedConfig = {
  id: 'cricket',
  pinDistance: '+=55%',
  phases: [
    { label: 'Exploded', at: 0 },
    { label: 'Pitch', at: 0.35 },
    { label: 'Frame', at: 0.7 },
    { label: 'Complete', at: 1 }
  ],
  rules: [
    {
      match: /Net.supports/i,
      offset: [0, -0.75, 0],
      scale: 0.96,
      range: [0.2, 0.72]
    },
    {
      match: /Practice.nets/i,
      offset: [0, -1.05, 0],
      scale: 0.96,
      range: [0.42, 1.0]
    }
  ]
}

/**
 * Fitness Studio — Verified nodes from public/models/fitness-architecture.glb
 */
export const fitnessExplodedConfig: ExplodedConfig = {
  id: 'fitness',
  pinDistance: '+=55%',
  phases: [
    { label: 'Exploded', at: 0 },
    { label: 'Walls', at: 0.35 },
    { label: 'Roof', at: 0.7 },
    { label: 'Complete', at: 1 }
  ],
  rules: [
    {
      match: /^Fluted oak$/i,
      offset: [0, -0.5, 0.6],
      scale: 0.95,
      range: [0.05, 0.45]
    },
    {
      match: /^Acoustic panels$/i,
      offset: [0, -0.65, 0],
      scale: 0.95,
      range: [0.12, 0.55]
    },
    {
      match: /^Glazing$/i,
      offset: [0.5, -0.55, 0],
      scale: 0.96,
      range: [0.2, 0.65]
    },
    {
      match: /^Aluminium reveals$/i,
      offset: [0, -0.8, 0],
      scale: 0.95,
      range: [0.28, 0.72]
    },
    {
      match: /^Powder coated trusses$/i,
      offset: [0, -1.1, 0],
      scale: 0.96,
      range: [0.42, 0.85]
    },
    {
      match: /^Recessed lighting$/i,
      offset: [0, -1.35, 0],
      scale: 0.97,
      range: [0.55, 1.0]
    }
  ]
}

/**
 * Salon — Verified nodes from public/models/salon-architecture.glb
 */
export const salonExplodedConfig: ExplodedConfig = {
  id: 'salon',
  pinDistance: '+=55%',
  phases: [
    { label: 'Exploded', at: 0 },
    { label: 'Walls', at: 0.35 },
    { label: 'Lighting', at: 0.72 },
    { label: 'Complete', at: 1 }
  ],
  rules: [
    {
      match: /^Acoustic panels$/i,
      offset: [0, -0.5, 0],
      scale: 0.95,
      range: [0.06, 0.48]
    },
    {
      match: /^Fluted oak$/i,
      offset: [0.45, -0.35, 0],
      scale: 0.96,
      range: [0.16, 0.58]
    },
    {
      match: /^Aluminium reveals$/i,
      offset: [0, -0.65, 0],
      scale: 0.95,
      range: [0.24, 0.68]
    },
    {
      match: /^Powder coated trusses$/i,
      offset: [0, -0.95, 0],
      scale: 0.96,
      range: [0.38, 0.8]
    },
    {
      match: /^Recessed lighting$/i,
      offset: [0, -1.15, 0],
      scale: 0.97,
      range: [0.5, 0.92]
    },
    {
      match: /^Amber dispensers$|^Anodized accents$|^White tape$/i,
      offset: [0.25, 0.35, 0],
      range: [0.58, 1.0]
    }
  ]
}

/**
 * Car Wash — Verified nodes from public/models/carwash-architecture.glb
 */
export const carwashExplodedConfig: ExplodedConfig = {
  id: 'carwash',
  pinDistance: '+=55%',
  phases: [
    { label: 'Exploded', at: 0 },
    { label: 'Bay', at: 0.38 },
    { label: 'Roof', at: 0.74 },
    { label: 'Complete', at: 1 }
  ],
  rules: [
    {
      match: /^Acoustic panels$/i,
      offset: [0, -0.55, 0],
      scale: 0.95,
      range: [0.06, 0.48]
    },
    {
      match: /^Milled steel$/i,
      offset: [0.35, -0.45, 0],
      scale: 0.96,
      range: [0.18, 0.6]
    },
    {
      match: /^Aluminium reveals$/i,
      offset: [0, -0.7, 0],
      scale: 0.95,
      range: [0.28, 0.7]
    },
    {
      match: /^Powder coated trusses$/i,
      offset: [0, -1.0, 0],
      scale: 0.96,
      range: [0.42, 0.85]
    },
    {
      match: /^Recessed lighting$/i,
      offset: [0, -1.25, 0],
      scale: 0.97,
      range: [0.55, 1.0]
    }
  ]
}

export const explodedConfigs: Record<string, ExplodedConfig> = {
  badminton: badmintonExplodedConfig,
  football: footballExplodedConfig,
  cricket: cricketExplodedConfig,
  fitness: fitnessExplodedConfig,
  salon: salonExplodedConfig,
  carwash: carwashExplodedConfig
}
