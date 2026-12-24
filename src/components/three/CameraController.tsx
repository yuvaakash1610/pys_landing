import * as T from 'three'
import { clamp } from '../../timeline.js'

export type CameraPose = [number, number, number, number, number, number, number]

export const showcasePoses: Record<string, [CameraPose, CameraPose]> = {
  stadium: [[42, 2.1, 17, -12, 4, -7, 54], [37, 1.82, 15, -19, 3, -7, 52]],
  training: [[3.68, 1.53, 4.02, -2, 1.67, -1.9, 60], [3.35, 1.49, 2.8, -2.65, 1.54, -2.8, 56]],
  'wash-cafe': [[9, 3.1, 14, -3, 2, -6, 52], [6, 2.49, 10, -2, 1.64, -7, 49]],
  intro: [[0, 0, 10, 0, 0, 0, 36], [1.6, 0.23, 7.8, 1.64, 0, 0, 34]],
  // Clean cinematic architectural camera sweeps (identical forward & reverse!)
  football: [[6.4, 2.05, 13.6, -1.0, 0.7, -5.8, 51], [3.6, 1.58, 10.4, -0.3, 1.15, -6.8, 49]],
  badminton: [[3.2, 1.65, 9.8, -1.0, 1.6, -2.0, 52], [0.2, 1.28, 6.8, -0.45, 1.48, -3.8, 49]],
  cricket: [[2.4, 1.75, 10.8, -1.1, 1.0, -4.8, 54], [0.5, 1.26, 6.8, -0.4, 0.88, -5.8, 50]],
  fitness: [[5.6, 1.62, 8.1, -3.0, 1.35, -1.8, 52], [4.5, 1.34, 5.36, -2.1, 1.31, -2.4, 49]],
  salon: [[0.9, 1.5, 5.8, -4.8, 1.42, -1.5, 48], [-0.02, 1.54, 3.98, -4.24, 1.47, -1.0, 46]],
  carwash: [[4.4, 1.3, 6.2, -1.4, 1.04, 0.2, 43], [2.7, 1.07, 5.54, -1.17, 1.0, 0.4, 41]],
  venues: [[6.1, 2.08, 13.8, -3.05, 2.8, -2.2, 53], [4, 1.66, 10.7, -1.9, 2.5, -1.8, 50]],
  booking: [[0, 0.05, 10, 0.34, 0, 0, 36], [0.55, 0.25, 9.45, 0.51, 0, 0, 36]],
  confirmation: [[0.55, 0.25, 9.45, 0.51, 0, 0, 36], [1, -0.22, 8.9, 0.9, 0, 0, 36]]
}

/**
 * The nearby/venue sweep uses a zero-velocity, zero-acceleration curve at
 * both ends.  Using that same smootherstep curve for every authored pose
 * keeps the camera pacing consistent across scene boundaries and makes
 * reverse scrolling exactly match the forward path.
 */
function easeInOutSmootherstep(t: number) {
  const x = clamp(t)
  return x * x * x * (x * (x * 6 - 15) + 10)
}

/**
 * Updates a PerspectiveCamera smoothly based on the section's normalized progress [0..1]
 * with responsive adjustments for desktop, tablet, and mobile viewports.
 */
export function applyCameraPose(
  cam: T.PerspectiveCamera,
  name: string,
  sectionProgress: number,
  width: number
) {
  const pair = showcasePoses[name]
  if (!pair) return
  const [a, b] = pair
  const t = clamp(sectionProgress, 0, 1)
  const k = t >= 1 ? 1 : easeInOutSmootherstep(t)

  const v = a.map((n, i) => n + (b[i] - n) * k)

  // Subtle cinematic orbital arc — identical forward (0→1) and reverse (1→0)
  if (t > 0 && t < 1 && (name === 'badminton' || name === 'football' || name === 'cricket')) {
    const arc = Math.sin(t * Math.PI)
    v[0] += arc * (name === 'badminton' ? -0.55 : -0.4)
    v[1] += arc * (name === 'badminton' ? 0.18 : 0.12)
  }

  const mobile = width < 760
  const tablet = width >= 760 && width < 1080

  if (mobile) {
    if (name === 'intro') {
      v[0] = 0; v[3] = 0; v[2] = 11.2 - k; v[6] = 43
    } else if (name === 'booking' || name === 'confirmation') {
      v[2] = 14; v[3] = 1.5; v[4] = -2.25; v[6] = 49
    } else {
      if (name === 'football') { v[3] = 1.4; v[4] = -0.6; v[2] += 3.2 }
      else if (name === 'badminton') { v[2] += 4.0; v[1] += 1.0; v[3] = 0; v[4] = 0.6 }
      else if (name === 'carwash') { v[0] = 2.4; v[3] = 0; v[2] = 8.4; v[4] = 0.2 }
      else if (name === 'salon') { v[3] = -3.8; v[4] = 0.3; v[2] += 1.8 }
      else { v[3] += 0.85; v[4] -= 0.7; v[2] += 2.2 }
      v[6] += 14
    }
  } else if (tablet) {
    v[6] += 6
  }

  cam.position.set(v[0], v[1], v[2])
  cam.lookAt(v[3], v[4], v[5])
  if (Math.abs(cam.fov - v[6]) > 0.05) {
    cam.fov = v[6]
    cam.updateProjectionMatrix()
  }
  cam.updateMatrixWorld()
}
