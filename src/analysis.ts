import { rooms as r, chapters, initial, minX, maxX, type Mode, type State } from './record.ts'
export type Pt = [number, number]
export const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v))
// Intersect the aperture cone with the floor rectangle using two linear half-planes.
export function footprint(x: number, state: State, gap = [r.left, r.right] as number[]): Pt[] {
  if (state === 'closed' || gap[0] >= gap[1]) return []
  let poly: Pt[] = [
    [0, 0],
    [r.width, 0],
    [r.width, r.depth],
    [0, r.depth],
  ]
  for (const [i, edge] of gap.entries()) {
    const side = ([u, z]: Pt) => (i === 0 ? 1 : -1) * (u - edge - ((edge - x) * z) / r.setback)
    const out: Pt[] = []
    poly.forEach((a, j) => {
      const b = poly[(j + 1) % poly.length],
        fa = side(a),
        fb = side(b)
      if (fa >= 0) out.push(a)
      if (fa < 0 !== fb < 0) {
        const t = fa / (fa - fb)
        out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t])
      }
    })
    poly = out
  }
  return poly
}
export function coverage(x: number, state: State) {
  const p = footprint(x, state)
  return (
    (Math.abs(
      p.reduce((sum, [a, b], i) => {
        const [c, d] = p[(i + 1) % p.length]
        return sum + a * d - b * c
      }, 0),
    ) *
      50) /
    (r.width * r.depth)
  )
}
export const sweep = Array.from({ length: 121 }, (_, i) => {
  const x = minX + ((maxX - minX) * i) / 120
  return { x, open: coverage(x, 'open'), closed: coverage(x, 'closed') }
})
export const home = { yaw: -1.027, tilt: 0.705, zoom: 1 }
export const top = { yaw: -Math.PI / 2, tilt: Math.PI / 2, zoom: 1 }
export function mix(a: number, b: number, t: number) {
  const k = clamp(t, 0, 1)
  return a + (b - a) * k * k * (3 - 2 * k)
}
export function shot(time: number, reduce = false) {
  const t = clamp(time, 0, 90),
    chapter = chapters.filter((s) => s.start <= t).length - 1
  const mode: Mode = chapter === 0 ? 'plan' : chapter === 3 ? 'compare' : 'orbit'
  const progress = reduce ? Number(t >= 12) : (t - 9) / 7
  const yaw =
    mix(top.yaw, home.yaw, progress) +
    (reduce ? 0 : mix(0, 0.28, (t - 16) / 20) - mix(0, 0.28, (t - 43) / 16))
  const tilt =
    mix(top.tilt, home.tilt, progress) +
    (reduce ? 0 : mix(0, 0.52, (t - 54) / 7) - mix(0, 0.52, (t - 75) / 6))
  const x =
    chapter === 4 && !reduce
      ? mix(initial, 3.85, (t - 60) / 9) - mix(0, 3.85 - initial, (t - 69) / 8)
      : initial
  return { time: t, chapter, mode, x, yaw, tilt, zoom: 1, fan: chapter >= 2 }
}
