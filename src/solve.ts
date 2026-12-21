import data from '../case/house.json' with { type: 'json' }
import { Box3, Ray, Vector3 } from 'three'
export const rooms = data.rooms as [number, string, string, number, number, number, number][]
export const solids = data.solids as [
  number,
  string,
  number,
  number,
  number,
  number,
  number,
  number,
  string,
][]
export const ports = data.portals as [
  number,
  string,
  string,
  string,
  string,
  number,
  number,
  number,
  number,
  number,
][]
export const name = (k: string) => rooms.find((r) => r[1] === k)?.[2] ?? k
export const roomAt = (l: number, x: number, y: number) =>
  rooms.find(([f, , , a, b, c, d]) => f === l && a <= x && x < c && b <= y && y < d)?.[1]
export const defaults = {
  door: 1,
  wind: 2,
  bearing: 0,
  temp: 18,
  window: 0.15,
  level: 70,
  loss: 12,
  bg: 42,
  ear: 1.5,
  tread: 8,
  eye: 1.62,
  gap: 0.25,
  speed: 1.1,
  span: 14,
  phase: 50,
  seed: 1892,
  imp: 1,
  duration: 20,
}
export type Input = typeof defaults
export function boxes(s: Input) {
  return solids
    .map((b) => {
      let [l, n, x, y, z, w, d, h] = b
      if (n === 'Guest bed' && z === 0.25) {
        h = 0.4 - s.gap
        z = s.gap
      }
      return { l, n, x, y, z, w, d, h, mat: b[8] }
    })
    .concat(
      s.door
        ? []
        : [{ l: 0, n: 'Dining door', x: 3.62, y: 5.15, z: 0, w: 0.06, d: 0.96, h: 2.1, mat: 'wood' }],
    )
}
export function sight(s: Input, ground = false, position = 5.6) {
  const targets = boxes(s)
    .filter((b) => b.l === (ground ? 0 : 1) && b.n !== 'Floor')
    .map(({ x, y, z, w, d, h, n }) => ({
      n,
      b: new Box3(new Vector3(x, y, z), new Vector3(x + w, y + d, z + h)),
    }))
  const rays = []
  let hits = 0
  const origin = ground
    ? new Vector3(1.9, position, s.eye)
    : new Vector3(7.75, 1.14 + s.tread * 0.205, s.eye + ((s.tread - 16) * 2.9) / 16)
  for (let i = 0; i < 11; i++)
    for (let j = 0; j < 5; j++) {
      const goal = ground
        ? new Vector3(4.8 + j * 0.7, 4.95 + i * 0.35, 0.95)
        : new Vector3(0.91 + j * 0.09, 2.55 + i * 0.116, 0.09)
      const ray = new Ray(origin, goal.clone().sub(origin).normalize())
      let first = '',
        end = goal,
        dist = origin.distanceTo(goal)
      if (origin.z <= 0) {
        first = 'Floor edge'
        end = origin
        dist = 0
      } else
        for (const { n, b } of targets) {
          let hit = ray.intersectBox(b, new Vector3())
          if (hit && origin.distanceTo(hit) < dist) {
            dist = origin.distanceTo(hit)
            end = hit
            first = n
          }
        }
      if (!first) hits++
      rays.push({ goal, first, end, dist })
    }
  return { origin, rays, hits, percent: (hits * 100) / rays.length }
}
function linear(m: number[][], b: number[]) {
  const n = b.length
  for (let k = 0; k < n; k++) {
    const v = m[k][k]
    if (Math.abs(v) < 1e-14) throw Error('Unconnected pressure zone')
    for (let j = k; j < n; j++) m[k][j] /= v
    b[k] /= v
    for (let i = 0; i < n; i++)
      if (i !== k) {
        const f = m[i][k]
        for (let j = k; j < n; j++) m[i][j] -= f * m[k][j]
        b[i] -= f * b[k]
      }
  }
  return b
}
export function air(s: Input, strips = 12) {
  const ids = rooms.map((r) => r[1]),
    n = ids.length,
    p = ids.map(() => 0)
  // Uniform indoor density. The exterior hydrostatic pressure uses the density difference.
  const rho = 1.19,
    outside = (rho * 297.15) / (273.15 + s.temp)
  const paths = ports.map(([l, k, u, v, axis, c, a, b, h, H]) => {
    const facing =
      (s.bearing * Math.PI) / 180 -
      ((axis === 'x' ? (c === 0 ? 0 : 180) : c === 0 ? 90 : 270) * Math.PI) / 180
    const cp = 0.9 * Math.max(0, Math.cos(facing)) ** 2 - 0.3
    const area = h
      ? 0.002 + (b - a) * (H - h) * s.window
      : v === 'out' || k.startsWith('Locked') || (k === 'Dining' && !s.door)
        ? 0.004
        : (b - a) * (H - h)
    return { k, u, v, z: data.base[l] + h, height: H - h, area, ext: (cp * outside * s.wind ** 2) / 2 }
  })
  for (const [k, u, v] of [
    ['Front stairs', 'hall', 'landing'],
    ['Rear stairs', 'rear', 'back'],
  ])
    paths.push({ k, u, v, z: 2.9, height: 0, area: 1, ext: 0 })
  let residual = Infinity,
    iter = 0
  const result = paths.map((a) => ({ ...a, dp: 0, forward: 0, reverse: 0 }))
  for (; iter < 100; iter++) {
    const J = ids.map(() => ids.map(() => 0)),
      r = ids.map(() => 0)
    for (const f of result) {
      const i = ids.indexOf(f.u),
        j = ids.indexOf(f.v)
      f.forward = f.reverse = f.dp = 0
      for (let a = 0; a < strips; a++) {
        const z = f.z + (f.height * (a + 0.5)) / strips
        const d = p[i] - (j < 0 ? f.ext + (rho - outside) * 9.81 * z : p[j])
        const C = ((0.62 * f.area) / strips) * Math.sqrt(2 * rho)
        const q = C * Math.sign(d) * Math.sqrt(Math.abs(d)),
          g = (0.5 * C) / Math.sqrt(Math.max(Math.abs(d), 1e-10))
        f.dp += d / strips
        f.forward += Math.max(q, 0) / rho
        f.reverse += Math.max(-q, 0) / rho
        r[i] += q
        J[i][i] += g
        if (j >= 0) {
          r[j] -= q
          J[j][j] += g
          J[i][j] -= g
          J[j][i] -= g
        }
      }
    }
    residual = Math.max(...r.map(Math.abs))
    if (residual < 1e-6 || iter === 99) break
    const step = linear(J, r)
    for (let i = 0; i < n; i++) p[i] -= 0.65 * step[i]
  }
  const ach = Object.fromEntries(
    rooms.map(([l, k, , x, y, X, Y]) => [
      k,
      (3600 * result.filter((f) => f.u === k && f.v === 'out').reduce((a, f) => a + f.reverse, 0)) /
        ((X - x) * (Y - y) * data.heights[l]),
    ]),
  )
  return { ach, result, residual, iter, pressures: p, valid: residual < 1e-6 }
}
export const sound = (level: number, d: number, loss: number) =>
  level - 20 * Math.log10(Math.max(1, d)) - loss
export const sumDb = (a: number, b: number) => 10 * Math.log10(10 ** (a / 10) + 10 ** (b / 10))
export type Point = [number, number]
export function noise(s: Input, l: number, source: Point, x: number, y: number) {
  const [u, v] = source
  let barriers = 0
  for (const [f, k, , , axis, c, a, b, h] of ports) {
    if (f || h || k !== 'Dining' || s.door) continue
    const t = (c - u) / (x - u)
    if (t > 0 && t < 1 && v + t * (y - v) >= a && v + t * (y - v) <= b) barriers++
  }
  const d = Math.hypot(x - u, y - v, s.ear + 2.9 * l - 1.5)
  for (const [f, n, X, Y, , w, h] of solids) {
    if (f || n !== 'Plaster') continue
    const t = w > h ? (Y + h / 2 - v) / (y - v) : (X + w / 2 - u) / (x - u)
    if (
      t > 0 &&
      t < 1 &&
      (w > h
        ? u + t * (x - u) >= X && u + t * (x - u) <= X + w
        : v + t * (y - v) >= Y && v + t * (y - v) <= Y + h)
    )
      barriers++
  }
  return { d, barriers, margin: sound(s.level, d, barriers * s.loss + l * 20) - s.bg }
}
// Orthogonal shortest paths on a ground floor grid. Proxy endpoints inside the selected rooms.
export function movement(s: Input, A: Point, B: Point, dx = 0.1) {
  const W = Math.round(8.4 / dx),
    H = Math.round(14.4 / dx),
    N = W * H
  const pt = (i: number): Point => [((i % W) + 0.5) * dx, (Math.floor(i / W) + 0.5) * dx]
  const mask = new Uint8Array(N).fill(1)
  for (const { l, x, y, z, w, d, h } of boxes(s)) {
    if (l || z >= 1.8 || z + h <= 0) continue
    for (
      let j = Math.max(0, Math.floor((y - 0.17) / dx));
      j < Math.min(H, Math.ceil((y + d + 0.17) / dx));
      j++
    )
      for (
        let i = Math.max(0, Math.floor((x - 0.17) / dx));
        i < Math.min(W, Math.ceil((x + w + 0.17) / dx));
        i++
      )
        mask[j * W + i] = 0
  }
  function flood(o: Point) {
    let start = -1,
      min = Infinity
    mask.forEach((ok, i) => {
      if (ok) {
        const [x, y] = pt(i),
          d = Math.hypot(x - o[0], y - o[1])
        if (d < min) {
          min = d
          start = i
        }
      }
    })
    const dist = new Float64Array(N).fill(Infinity),
      prev = new Int32Array(N).fill(-1),
      queue = [start]
    dist[start] = 0
    for (let k = 0; k < queue.length; k++) {
      const i = queue[k]
      for (const j of [i - 1, i + 1, i - W, i + W])
        if (mask[j] && dist[j] === Infinity) {
          dist[j] = dist[i] + dx
          prev[j] = i
          queue.push(j)
        }
    }
    return { dist, prev, start }
  }
  const a = flood(A),
    b = flood(B),
    t = s.phase / 100
  const possible = (i: number, r: number) =>
    a.dist[i] <= s.speed * s.span * r + 1e-7 && b.dist[i] <= s.speed * s.span * (1 - r) + 1e-7
  const cells = Array.from(mask, (_, i) => i).filter((i) => mask[i])
  const field = cells.filter((i) => possible(i, t))
  const curve = Array.from(
    { length: 21 },
    (_, j) => cells.filter((i) => possible(i, j / 20)).length * dx * dx,
  )
  const route: Point[] = []
  if (Number.isFinite(a.dist[b.start])) for (let i = b.start; i !== -1; i = a.prev[i]) route.push(pt(i))
  let seed = s.seed
  const rand = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
  const count = new Float64Array(N),
    dwell = new Float64Array(N)
  let accepted = 0
  for (let k = 0; k < 512; k++) {
    const mid = cells[Math.floor(rand() * cells.length)],
      len = a.dist[mid] + b.dist[mid]
    if (len > s.span * s.speed) continue
    const track = [mid]
    for (let i = a.prev[mid]; i !== -1; i = a.prev[i]) track.unshift(i)
    for (let i = b.prev[mid]; i !== -1; i = b.prev[i]) track.push(i)
    const delay = rand() * (s.span - len / s.speed)
    const index = (time: number) =>
      track[Math.max(0, Math.min(track.length - 1, Math.round(((time - delay) * s.speed) / dx)))]
    count[index(s.span * t)]++
    accepted++
    for (let j = 0; j < 100; j++) dwell[index((s.span * (j + 0.5)) / 100)] += s.span / 100
  }
  return {
    field,
    pt,
    curve,
    route: route.reverse(),
    accepted,
    count,
    dwell,
    dx,
    length: a.dist[b.start],
    start: pt(a.start),
    end: pt(b.start),
  }
}

// Test instrument data only. Time in ms, force in N, negative times define the baseline.
export function traceCSV(csv: string, limit: number) {
  const rows = csv
    .trim()
    .split(/\r?\n/)
    .map((r) => r.split(',').map((x) => x.trim()))
  if (rows.shift()?.join(',') !== 'ms,N' || !(limit > 0) || !Number.isFinite(limit))
    throw Error('Use ms,N and a positive sensor range.')
  const samples = rows.map((row) => {
    const [t, f] = row.map(Number)
    if (
      row.length !== 2 ||
      row.some((x) => !x) ||
      !Number.isFinite(t) ||
      !Number.isFinite(f) ||
      Math.abs(f) >= limit
    )
      throw Error('Missing or clipped sample.')
    return { t, f }
  })
  const pre = samples.filter((p) => p.t < 0),
    contact = samples.filter((p) => p.t >= 0)
  if (
    pre.length < 2 ||
    contact.length < 2 ||
    contact[0].t !== 0 ||
    samples.some((p, i) => i && p.t <= samples[i - 1].t)
  )
    throw Error('Include two pre-contact samples, time zero, then increasing times.')
  const base = pre.reduce((sum, p) => sum + p.f, 0) / pre.length
  let impulse = 0
  for (let i = 1; i < contact.length; i++) {
    const a = contact[i - 1],
      b = contact[i]
    impulse += (((a.f + b.f) / 2 - base) * (b.t - a.t)) / 1000
  }
  return { impulse, base, duration: contact.at(-1)!.t, series: contact.map((p) => p.f - base) }
}
