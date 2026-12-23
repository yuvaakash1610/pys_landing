import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { useGLTF } from '@react-three/drei'
import * as T from 'three'
import type { ExplodedConfig, PartRule } from '../immersive/sectionConfig'

interface ExplodedPart {
  obj: T.Object3D
  restPos: T.Vector3
  restRot: T.Euler
  restScale: T.Vector3
  explodedPos: T.Vector3
  explodedRot: T.Euler
  explodedScale: T.Vector3
  rule: PartRule
}

interface ExplodedModelProps {
  url: string
  config: ExplodedConfig
  /** Optional ref holding current normalized progress [0..1] for this section */
  progressRef?: React.RefObject<number>
  /** Optional material customization hook applied once on clone */
  customizeMaterial?: (mesh: T.Mesh, mat: T.MeshStandardMaterial) => void
  /** Whether to cast shadows (keep false for large architectural shells for performance) */
  castShadow?: boolean
}

function smoothStep(t: number) {
  return t * t * (3 - 2 * t)
}

function clamp01(n: number) {
  return n < 0 ? 0 : n > 1 ? 1 : n
}

const EPS = 0.002

/**
 * Checks whether `inner` Box3 lies strictly within `outer` Box3 (with small floating-point epsilon).
 */
function boxFitsInside(inner: T.Box3, outer: T.Box3): boolean {
  return (
    inner.min.x >= outer.min.x - EPS &&
    inner.min.y >= outer.min.y - EPS &&
    inner.min.z >= outer.min.z - EPS &&
    inner.max.x <= outer.max.x + EPS &&
    inner.max.y <= outer.max.y + EPS &&
    inner.max.z <= outer.max.z + EPS
  )
}

/**
 * Binary-searches the largest valid alpha in [0, 1] such that moving/rotating/scaling `node`
 * toward its rule offset keeps its transformed world-space Box3 strictly inside `containerBox`.
 */
function computeBoundedExplodedTransform(
  node: T.Object3D,
  restPos: T.Vector3,
  restRot: T.Euler,
  restScale: T.Vector3,
  rule: PartRule,
  containerBox: T.Box3,
  root: T.Object3D
) {
  const testBox = new T.Box3()

  const applyAtFactor = (alpha: number) => {
    node.position.set(
      restPos.x + rule.offset[0] * alpha,
      restPos.y + rule.offset[1] * alpha,
      restPos.z + rule.offset[2] * alpha
    )
    if (rule.rotation) {
      node.rotation.set(
        restRot.x + rule.rotation[0] * alpha,
        restRot.y + rule.rotation[1] * alpha,
        restRot.z + rule.rotation[2] * alpha
      )
    } else {
      node.rotation.copy(restRot)
    }
    const s = rule.scale !== undefined ? 1 + (rule.scale - 1) * alpha : 1
    node.scale.set(restScale.x * s, restScale.y * s, restScale.z * s)
    node.updateWorldMatrix(true, true)
    testBox.setFromObject(node)
    return boxFitsInside(testBox, containerBox)
  }

  let bestAlpha = 0
  if (applyAtFactor(1)) {
    bestAlpha = 1
  } else {
    let lo = 0
    let hi = 1
    for (let i = 0; i < 12; i++) {
      const mid = (lo + hi) * 0.5
      if (applyAtFactor(mid)) {
        bestAlpha = mid
        lo = mid
      } else {
        hi = mid
      }
    }
  }

  applyAtFactor(bestAlpha)
  const explodedPos = node.position.clone()
  const explodedRot = node.rotation.clone()
  const explodedScale = node.scale.clone()

  // Always restore exact rest transform after measuring
  node.position.copy(restPos)
  node.rotation.copy(restRot)
  node.scale.copy(restScale)
  root.updateMatrixWorld(true)

  return { explodedPos, explodedRot, explodedScale }
}

/**
 * Interpolates every tracked node deterministically between its precomputed
 * bounded exploded transform (p = 0) and exact original assembled transform (p = 1).
 */
function applyAssembly(parts: ExplodedPart[], progress: number) {
  const p = clamp01(progress)
  for (let i = 0; i < parts.length; i++) {
    const { obj, restPos, restRot, restScale, explodedPos, explodedRot, explodedScale, rule } = parts[i]
    if (p >= 1) {
      // Exact bit-for-bit restoration of the original GLB transform at 100%
      obj.position.copy(restPos)
      obj.rotation.copy(restRot)
      obj.scale.copy(restScale)
      continue
    }
    const [start, end] = rule.range
    const localT = clamp01((p - start) / Math.max(0.001, end - start))
    const assembled = smoothStep(localT)
    const f = 1 - assembled // 1 = exploded, 0 = assembled

    obj.position.set(
      restPos.x + (explodedPos.x - restPos.x) * f,
      restPos.y + (explodedPos.y - restPos.y) * f,
      restPos.z + (explodedPos.z - restPos.z) * f
    )
    obj.rotation.set(
      restRot.x + (explodedRot.x - restRot.x) * f,
      restRot.y + (explodedRot.y - restRot.y) * f,
      restRot.z + (explodedRot.z - restRot.z) * f
    )
    obj.scale.set(
      restScale.x + (explodedScale.x - restScale.x) * f,
      restScale.y + (explodedScale.y - restScale.y) * f,
      restScale.z + (explodedScale.z - restScale.z) * f
    )
  }
}

/**
 * Bounded GLB Exploded-View Assembly controller.
 * - Computes the authoritative world-space Box3 of the fully assembled model ONCE on mount
 * - Validates every part's exploded transform via binary search so NO geometry leaves the envelope
 * - Single deterministic source of truth (ZERO competing damping/lerp, ZERO drift)
 * - Initializes synchronously before first frame (zero wrong-frame flash)
 * - Restores exact original transform at assemblyProgress === 1.0
 */
export function ExplodedModel({
  url,
  config,
  progressRef,
  customizeMaterial,
  castShadow = false
}: ExplodedModelProps) {
  const { scene } = useGLTF(url)
  const world = useThree((s) => s.scene)
  const lastProgress = useRef(-1)

  const { root, parts } = useMemo(() => {
    const prepareStarted=performance.now()
    const clone = scene.clone(true)
    const candidateNodes: Array<{ node: T.Object3D; rule: PartRule }> = []

    clone.traverse((node) => {
      if (node instanceof T.Mesh) {
        const mat = (node.material as T.MeshStandardMaterial).clone()
        node.material = mat
        node.castShadow = castShadow
        node.receiveShadow = true
        customizeMaterial?.(node, mat)
      }
      if (!node.name) return
      const rule = config.rules.find((r) => r.match.test(node.name))
      if (rule) candidateNodes.push({ node, rule })
    })

    // Measure the authoritative assembled bounding box ONCE before offsetting any node
    clone.updateMatrixWorld(true)
    const containerBox = new T.Box3().setFromObject(clone)

    // Precompute exact rest and bounded exploded transforms for every tracked component
    const tracked: ExplodedPart[] = candidateNodes.map(({ node, rule }) => {
      const restPos = node.position.clone()
      const restRot = node.rotation.clone()
      const restScale = node.scale.clone()
      const { explodedPos, explodedRot, explodedScale } = computeBoundedExplodedTransform(
        node,
        restPos,
        restRot,
        restScale,
        rule,
        containerBox,
        clone
      )
      return {
        obj: node,
        restPos,
        restRot,
        restScale,
        explodedPos,
        explodedRot,
        explodedScale,
        rule
      }
    })

    // Apply initial transform synchronously before the very first rendered frame
    const initialP =
      progressRef?.current ??
      (world.userData.sectionProgress as Record<string, number> | undefined)?.[config.id] ??
      0
    applyAssembly(tracked, initialP)
    if (location.hostname==='127.0.0.1'||location.hostname==='localhost') {
      const phases=(window as unknown as {__PYS_PHASES__?:Record<string,number>}).__PYS_PHASES__??{}
      phases[config.id+' assemblyMs']=performance.now()-prepareStarted
      Object.assign(window,{__PYS_PHASES__:phases})
    }

    return { root: clone, parts: tracked }
  }, [scene, config, customizeMaterial, castShadow, progressRef, world])

  useEffect(() => {
    lastProgress.current = -1
    return () => {
      root.traverse((o) => {
        if (o instanceof T.Mesh) {
          const m = o.material
          if (Array.isArray(m)) m.forEach((mat) => mat.dispose())
          else m?.dispose()
        }
      })
    }
  }, [root])

  useFrame(() => {
    const raw =
      progressRef?.current ??
      (world.userData.sectionProgress as Record<string, number> | undefined)?.[config.id] ??
      0
    const p = clamp01(raw)
    if (p === lastProgress.current) return
    lastProgress.current = p
    applyAssembly(parts, p)
  })

  return <primitive object={root} />
}
