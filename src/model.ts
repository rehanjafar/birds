import * as T from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { rooms as r, sofa, type Key } from './record.ts'

const H = 2.35,
  W = r.width,
  N = r.north,
  S = r.depth,
  ivory = 0xe3dfd5,
  trim = 0xf7f4ec,
  edge = 0xb6a791,
  oak = 0x9b7555,
  walnut = 0x704e37
const matte = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.88 })
type Layer = 'structure' | 'furniture' | 'fixture' | 'door' | 'floor'
type Part = { key: Key; layer: Layer; side?: number; low?: boolean }
function batch(root: T.Group, part: Part) {
  const data: T.BufferGeometry[] = []
  root.updateMatrixWorld()
  root.traverse((obj) => {
    if (!(obj instanceof T.Mesh)) return
    const g: T.BufferGeometry = obj.geometry.index ? obj.geometry.toNonIndexed() : obj.geometry
    g.applyMatrix4(obj.matrixWorld)
    const attr = new T.BufferAttribute(new Float32Array(g.attributes.position.count * 3), 3)
    const c = new T.Color(obj.userData.tint)
    for (let i = 0; i < attr.count; i++) {
      const y = g.attributes.position.getY(i)
      const shade =
        part.layer === 'structure'
          ? 0.82 + 0.18 * Math.min(1, y / H)
          : 0.84 + 0.16 * Math.min(1, y / 0.6)
      attr.setXYZ(i, c.r * shade, c.g * shade, c.b * shade)
    }
    g.setAttribute('color', attr)
    data.push(g)
  })
  const m = new T.Mesh(mergeGeometries(data), matte)
  m.castShadow = m.receiveShadow = true
  m.userData = part
  return m
}
function group(parent: T.Group, x = 0, y = 0, z = 0, yaw = 0) {
  const g = new T.Group()
  g.position.set(x, y, z)
  g.rotation.y = yaw
  parent.add(g)
  return g
}
function obj(g: T.Group, geo: T.BufferGeometry, c: number, x: number, y: number, z: number) {
  const m = new T.Mesh(geo, matte)
  m.userData.tint = c
  m.position.set(x, y, z)
  g.add(m)
  return m
}
function box(
  g: T.Group,
  c: number,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  b = 0,
) {
  const geo = b ? new RoundedBoxGeometry(w, h, d, 2, b) : new T.BoxGeometry(w, h, d)
  return obj(g, geo, c, x, y, z)
}
function rod(
  g: T.Group,
  c: number,
  x: number,
  y: number,
  z: number,
  rt: number,
  rb: number,
  h: number,
  n = 12,
) {
  return obj(g, new T.CylinderGeometry(rt, rb, h, n), c, x, y, z)
}
const signs = [-1, 1]
function panel(g: T.Group, x: number, z: number, w: number, h: number, c: number) {
  box(g, c, x, h / 2, z, w, h, 0.055)
  for (const side of signs) {
    for (const i of signs)
      for (const row of [0, 1]) {
        const cx = x + i * w * 0.22,
          cy = row ? h * 0.723 : h * 0.236,
          ww = w * 0.34,
          hh = row ? h * 0.438 : h * 0.325
        box(g, 0xc2b69f, cx, cy, z + side * 0.03, ww, hh, 0.012)
        box(g, c, cx, cy, z + side * 0.038, ww - 0.028, hh - 0.028, 0.019)
      }
    rod(g, 0x92662f, x + w * 0.39, h * 0.46, z + side * 0.073, 0.038, 0.038, 0.069).rotation.x =
      Math.PI / 2
  }
}
type Hole = [number, number, 'glass' | 'panel' | 'gap']
function wall(g: T.Group, length: number, holes: Hole[], low: boolean, h = H) {
  function span(a: number, b: number) {
    if (b - a < 0.001) return
    const mid = (a + b) / 2,
      len = b - a
    box(g, ivory, mid, h / 2, 0, len, h, 0.145)
    for (const i of signs) {
      box(g, trim, mid, 0.09, 0.081 * i, len, 0.18, 0.046)
      if (!low) {
        box(g, trim, mid, 0.192, 0.08 * i, len, 0.028, 0.056)
        box(g, 0xd0c5b2, mid, 0.806, 0.081 * i, len, 0.022, 0.04)
        box(g, trim, mid, 0.83, 0.081 * i, len, 0.036, 0.054)
        const count = Math.max(1, Math.round(len / 0.54))
        for (let k = 0; k <= count; k++)
          box(
            g,
            0xece4d4,
            a + 0.012 + (k * (len - 0.024)) / count,
            0.503,
            0.076 * i,
            0.026,
            0.605,
            0.022,
          )
        box(g, trim, mid, h - 0.08, 0.074 * i, len, 0.075, 0.052)
      }
    }
    box(g, low ? edge : trim, mid, h + 0.009, 0, len, 0.018, 0.177)
  }
  let pos = 0
  for (const [a, b, type] of holes) {
    const cx = (a + b) / 2,
      w = b - a
    if (type === 'glass' && low) {
      span(pos, b)
      pos = b
      continue
    }
    span(pos, a)
    pos = b
    if (low) continue
    const sill = type === 'glass' ? 0.72 : 0,
      top = 2.04
    if (sill) box(g, ivory, cx, sill / 2, 0, w, sill, 0.145)
    if (h > top + 0.02) box(g, ivory, cx, (h + top) / 2, 0, w, h - top, 0.145)
    box(g, trim, cx, h + 0.009, 0, w, 0.018, 0.177)
    for (const side of signs) {
      box(g, trim, cx, top + 0.036, side * 0.082, w + 0.19, 0.082, 0.06)
      box(g, trim, cx, top + 0.079, side * 0.083, w + 0.24, 0.023, 0.088)
      for (const u of [a - 0.031, b + 0.031])
        box(g, trim, u, (top + sill) / 2, side * 0.084, 0.077, top - sill, 0.061)
    }
    if (type === 'panel') panel(g, cx, 0, w - 0.01, top - 0.01, 0xd5cebe)
    if (type === 'glass') {
      box(g, 0x9aadaf, cx, (sill + top) / 2, 0, w, top - sill, 0.028)
      for (let k = 0; k <= 2; k++)
        box(g, trim, a + (w * k) / 2, (sill + top) / 2, 0, 0.035, top - sill, 0.085)
      for (let k = 1; k < 4; k++)
        box(g, trim, cx, sill + ((top - sill) * k) / 4, 0, w, k === 2 ? 0.047 : 0.022, 0.09)
      box(g, trim, cx, sill, 0, w + 0.22, 0.071, 0.29)
    }
  }
  span(pos, length)
}
function fireplace(g: T.Group) {
  box(g, 0xb9ae9d, 0, 1.16, -0.1, 1.41, 2.32, 0.23)
  box(g, 0x59514a, 0, 0.03, 0.2, 1.56, 0.06, 0.58)
  box(g, 0x342e28, 0, 0.45, 0.022, 1.02, 0.82, 0.04)
  box(g, ivory, 0, 1.045, 0.103, 1.4, 0.29, 0.22)
  box(g, trim, 0, 1.055, 0.22, 1.1, 0.16, 0.027)
  for (const k of signs) {
    box(g, trim, k * 0.598, 0.515, 0.13, 0.243, 0.945, 0.25)
    box(g, ivory, k * 0.598, 0.514, 0.265, 0.163, 0.688, 0.034)
    for (const y of [0.115, 0.898]) box(g, trim, k * 0.598, y, 0.138, 0.29, 0.12, 0.29)
  }
  box(g, trim, 0, 1.205, 0.11, 1.52, 0.058, 0.36)
  box(g, oak, 0, 1.27, 0.11, 1.63, 0.075, 0.425, 0.015)
  for (let i = -4; i <= 4; i++) box(g, 0x716254, i * 0.085, 0.156, 0.166, 0.016, 0.22, 0.021)
  for (const y of [0.077, 0.234]) box(g, 0x655849, 0, y, 0.166, 0.77, 0.026, 0.027)
}
function couch(g: T.Group) {
  const u = 0.0254,
    w = sofa.length * u,
    d = sofa.depth * u,
    arm = (w - sofa.span * u) / 2,
    cloth = 0x537471
  for (const i of signs)
    for (const j of signs) {
      const x = i * (w / 2 - 0.155),
        z = j * (d / 2 - 0.085)
      rod(g, walnut, x, 0.106, z, 0.054, 0.036, 0.21)
      rod(g, walnut, x, 0.068, z, 0.05, 0.05, 0.046)
    }
  box(g, walnut, 0, 0.212, 0, w - 0.14, 0.113, d - 0.025, 0.03)
  box(g, 0x3e615e, 0, 0.289, 0, w - 0.125, 0.115, d, 0.039)
  box(g, cloth, 0, sofa.seat * u - 0.07, 0.043, sofa.span * u + 0.1, 0.14, d - 0.082, 0.054)
  box(g, 0x39544d, 0, 0.625, -d / 2 + 0.069, w - 0.176, 0.778, 0.13, 0.06)
  box(g, cloth, 0, 0.69, -d / 2 + 0.126, w - 0.215, 0.594, 0.17, 0.08)
  box(g, walnut, 0, 1.004, -d / 2 + 0.076, w - 0.18, 0.048, 0.095, 0.022)
  for (let k = 0; k < 3; k++)
    for (let i = -4; i <= 4; i++) {
      rod(
        g,
        0x385452,
        0.18 * i + (k % 2) * 0.078,
        0.572 + k * 0.158,
        -d / 2 + 0.212,
        0.014,
        0.014,
        0.015,
      ).rotation.x = Math.PI / 2
    }
  for (const i of signs) {
    const x = (i * (w - arm)) / 2
    box(g, 0x446563, x, 0.405, 0, arm - 0.07, 0.27, d - 0.01, 0.065)
    rod(g, cloth, x, sofa.arm * u - arm / 2, 0, arm / 2, arm / 2, d, 36).rotation.x = Math.PI / 2
    rod(g, 0x426462, x, sofa.arm * u - arm / 2, d / 2, 0.128, 0.128, 0.017, 36).rotation.x = Math.PI / 2
    rod(g, 0x2a4745, x, sofa.arm * u - arm / 2, d / 2 + 0.012, 0.017, 0.017, 0.018).rotation.x =
      Math.PI / 2
  }
}
function chair(g: T.Group) {
  for (const i of signs)
    for (const j of signs) {
      rod(g, walnut, 0.189 * i, 0.225, 0.18 * j, 0.024, 0.014, 0.45).rotation.z = i * 0.07
    }
  box(g, oak, 0, 0.46, 0, 0.463, 0.067, 0.45, 0.03)
  box(g, 0xccaf89, 0, 0.5, 0, 0.423, 0.05, 0.418, 0.024)
  for (let k = -2; k <= 2; k++)
    rod(g, walnut, k * 0.092, 0.734, -0.204, Math.abs(k) === 2 ? 0.024 : 0.013, 0.015, 0.54).rotation.x =
      -0.095
  box(g, oak, 0, 0.95, -0.223, 0.468, 0.117, 0.055, 0.023)
}
function table(g: T.Group, radius: number, height: number, ratio = 1) {
  const h = height
  for (const [y, rt, rb, len] of [
    [0.06, 0.15, 0.185, 0.09],
    [0.128, 0.082, 0.13, 0.08],
    [0.228, 0.07, 0.076, 0.16],
    [0.34, 0.109, 0.063, 0.1],
    [0.43, 0.056, 0.11, 0.09],
    [(h + 0.42) / 2, 0.076, 0.05, h - 0.48],
    [h - 0.112, 0.204, 0.081, 0.114],
  ]) {
    rod(g, walnut, 0, y, 0, rt, rb, len, 24)
  }
  for (const i of signs)
    for (const j of signs)
      box(g, walnut, i * 0.15, 0.068, j * 0.15, 0.084, 0.09, 0.42, 0.026).rotation.y =
        (i * j * Math.PI) / 4
  rod(g, walnut, 0, h - 0.065, 0, radius - 0.066, radius - 0.074, 0.095, 48).scale.z = ratio
  rod(g, oak, 0, h, 0, radius - 0.01, radius, 0.058, 60).scale.z = ratio
}
function plasterFloor() {
  const cv = document.createElement('canvas')
  cv.width = 1536
  cv.height = 2048
  const c = cv.getContext('2d')!
  let seed = 781
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  c.fillStyle = '#ad9479'
  c.fillRect(0, 0, 1536, 2048)
  for (let x = 0; x < 1536; x += 48)
    for (let y = -Math.floor(rand() * 550); y < 2048;) {
      const len = Math.floor(470 + rand() * 300)
      c.fillStyle = 'hsl(33,24%,' + (71 + rand() * 9) + '%)'
      c.fillRect(x + 1, y + 1, 47, len - 1)
      for (let i = 0; i < 120; i++) {
        c.fillStyle = i % 2 ? 'rgba(117,81,27,0.05)' : 'rgba(255,250,212,.12)'
        c.fillRect(x + rand() * 48, y + rand() * len, rand() * 1.65, rand() * 185)
      }
      y += len
    }
  const map = new T.CanvasTexture(cv)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 8
  return map
}
function softMap() {
  const c = document.createElement('canvas')
  c.width = c.height = 256
  const ctx = c.getContext('2d')!,
    gr = ctx.createRadialGradient(128, 128, 0, 128, 128, 128)
  gr.addColorStop(0, '#312212')
  gr.addColorStop(0.52, '#31221280')
  gr.addColorStop(1, '#31221200')
  ctx.fillStyle = gr
  ctx.fillRect(0, 0, 256, 256)
  return new T.CanvasTexture(c)
}
export function build() {
  const scene = new T.Group(),
    soft = softMap()
  function shade(
    x: number,
    z: number,
    w: number,
    d: number,
    opacity: number,
    y = 0.004,
    layer = 'floor',
  ) {
    const m = new T.Mesh(
      new T.PlaneGeometry(w, d),
      new T.MeshBasicMaterial({ map: soft, transparent: true, depthWrite: false, opacity }),
    )
    m.position.set(x, y, z)
    m.rotation.x = -Math.PI / 2
    m.userData = { layer, key: 'plan', passthrough: true }
    scene.add(m)
  }
  function add(key: Key, layer: Layer, fn: (g: T.Group) => void, extra: Partial<Part> = {}) {
    const root = new T.Group()
    fn(root)
    const m = batch(root, { key, layer, ...extra })
    scene.add(m)
    return m
  }
  const map = plasterFloor()
  const floor = new T.Mesh(new T.PlaneGeometry(W, S - N), new T.MeshStandardMaterial({ map }))
  floor.rotation.x = -Math.PI / 2
  floor.position.set(W / 2, 0, (S + N) / 2)
  floor.receiveShadow = true
  floor.userData = { key: 'plan', layer: 'floor' }
  scene.add(floor)
  add('plan', 'floor', (g) => {
    box(g, 0xb5a895, W / 2, -0.132, (S + N) / 2, W + 0.18, 0.256, S - N + 0.18)
    box(g, 0x776f60, W / 2, -0.267, (S + N) / 2, W + 0.12, 0.033, S - N + 0.12)
    box(g, 0xc9b79c, W / 2, -0.147, N - 0.204, 2.73, 0.29, 0.5)
    box(g, 0xb49b76, (r.left + r.right) / 2, 0.011, 0, r.right - r.left, 0.02, 0.14)
  })
  const surface = document.createElement('canvas')
  surface.width = 512
  surface.height = 768
  const ink = surface.getContext('2d')!
  ink.filter = 'blur(22px)'
  ink.fillStyle = '#412b15aa'
  ink.fillRect(68, 62, 388, 651)
  const shadow = new T.Mesh(
    new T.PlaneGeometry(6.74, 9.33),
    new T.MeshBasicMaterial({ map: new T.CanvasTexture(surface), transparent: true, depthWrite: false }),
  )
  shadow.rotation.x = -Math.PI / 2
  shadow.position.set(W / 2, -0.31, 0.05)
  shadow.userData = { passthrough: true }
  scene.add(shadow)
  for (const i of signs) {
    for (let k = 0; k < 6; k++) shade(i < 0 ? 0 : W, N + 0.62 + k * 1.26, 0.83, 3.5, 0.27)
    for (let k = 0; k < 4; k++) shade(0.6 + k * 1.25, i < 0 ? N : S, 3.5, 0.87, 0.29)
  }
  for (let k = 0; k < 4; k++) shade(2 + k * 0.84, 0, 2.2, 1, 0.29)
  function side(id: number, x: number, z: number, rot: number, len: number, holes: Hole[]) {
    for (const low of [false, true]) {
      add('plan', 'structure', (g) => wall(group(g, x, 0, z, rot), len, holes, low, low ? 0.19 : H), {
        side: id,
        low,
      })
    }
  }
  side(0, 0, N, 0, W, [[1.08, 3.87, 'gap']])
  for (const low of [false, true]) {
    add(
      'plan',
      'structure',
      (g) => {
        for (let i = 0; i < 3; i++)
          wall(
            group(g, 1.08 + i * 0.93, 0, N - 0.45),
            0.93,
            [[0.041, 0.89, 'glass']],
            low,
            low ? 0.19 : H,
          )
        for (const x of [1.08, 3.87])
          wall(group(g, x, 0, N - 0.45, -Math.PI / 2), 0.45, [], low, low ? 0.19 : H)
      },
      { side: 0, low },
    )
  }
  side(1, W, N, -Math.PI / 2, S - N, [
    [1.89, 2.78, 'panel'],
    [5.78, 6.66, 'panel'],
    [6.8, 7.49, 'panel'],
  ])
  side(2, 0, S, 0, W, [
    [0.63, 1.68, 'glass'],
    [3.22, 4.27, 'glass'],
  ])
  side(3, 0, N, -Math.PI / 2, S - N, [
    [0.5, 1.38, 'panel'],
    [4.04, 4.91, 'panel'],
    [6.5, 7.37, 'panel'],
  ])
  add('plan', 'structure', (g) => wall(g, W, [[r.left, r.right, 'gap']], false, 2.17), { side: 4 })
  add('plan', 'structure', (g) => wall(g, W, [[r.left, r.right, 'gap']], true, 0.17), {
    side: 4,
    low: true,
  })
  for (const a of [true, false]) {
    const width = r.right - r.left
    const m = add(a ? 'open' : 'closed', 'door', (g) => {
      const leaf = group(g, r.left, 0, 0, a ? Math.PI / 2 : 0)
      panel(leaf, width / 2, 0, width - 0.02, 2.02, a ? 0x78a39a : 0xc6815e)
    })
    m.userData.state = a ? 'open' : 'closed'
  }
  add('architecture', 'fixture', (g) => fireplace(group(g, W - 0.263, 0, 0.78, -Math.PI / 2)), {
    side: 1,
    low: false,
  })
  shade(W, 0.86, 1.95, 2.84, 0.34, 0.005, 'fixture')
  add('sofa', 'furniture', (g) =>
    couch(group(g, r.right - 0.5 * 0.0254 + (sofa.length * 0.0254) / 2, 0, 0.482)),
  )
  shade(2.7, 0.5, 3.61, 1.53, 0.66, 0.006, 'furniture')
  add('dining', 'furniture', (g) => {
    table(group(g, 2.84, 0, -2.02), 1.05, 0.78, 0.64)
    for (const i of signs)
      for (const j of signs) chair(group(g, 2.84 + i * 0.48, 0, -2.02 + j * 0.78, j < 0 ? 0 : Math.PI))
    for (const i of signs) chair(group(g, 2.84 + i * 1.19, 0, -2.02, (-i * Math.PI) / 2))
  })
  shade(2.84, -2, 3.99, 3.11, 0.46, 0.007, 'furniture')
  add('table', 'furniture', (g) => {
    table(group(g, 2.7, 0, 1.92), 0.494, 0.644)
    chair(group(g, 3.94, 0, 2.36, -2))
    chair(group(g, 1.53, 0, 2.59, 2.44))
    box(g, oak, 2.45, 0.73, 3.563, 1.09, 0.056, 0.439, 0.01)
    for (const i of signs)
      for (const j of signs) rod(g, walnut, 2.45 + i * 0.47, 0.36, 3.563 + j * 0.16, 0.034, 0.018, 0.72)
  })
  for (const [x, z] of [
    [2.7, 1.92],
    [3.94, 2.36],
    [1.53, 2.59],
    [2.45, 3.56],
  ])
    shade(x, z, 1.48, 1.3, 0.38, 0.008, 'furniture')
  return scene
}
