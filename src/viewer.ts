import * as T from 'three'
import { build } from './model.ts'
import { footprint, type Pt } from './analysis.ts'
import { rooms as r, states, type State, type Key } from './record.ts'

export type Frame = {
  yaw: number
  tilt: number
  zoom: number
  x: number
  state: State
  compare: boolean
  panX: number
  panY: number
  layers: { furniture: boolean; fan: boolean; labels: boolean; grid: boolean }
}
const pos = (p: Pt) => new T.Vector3(p[0], 0.028, p[1])
const north = new T.Color('#00796f')
function overlay() {
  const g = new T.Group()
  const fill = new T.Mesh(
    new T.BufferGeometry(),
    new T.MeshBasicMaterial({
      color: north,
      transparent: true,
      opacity: 0.37,
      side: T.DoubleSide,
      depthWrite: false,
    }),
  )
  const border = new T.Line(new T.BufferGeometry(), new T.LineBasicMaterial({ color: 0x007466 }))
  const dashed = new T.Line(
    new T.BufferGeometry(),
    new T.LineDashedMaterial({ color: 0xa5411f, dashSize: 0.087, gapSize: 0.057 }),
  )
  g.add(fill, border, dashed)
  let last = ''
  return {
    g,
    set(x: number, state: State) {
      const k = state + x
      if (last === k) return
      last = k
      const p: Pt[] = [
        [x, -r.setback],
        [r.left, 0],
        [r.right, 0],
      ]
      const f = footprint(x, state)
      const vertices = [...p]
      for (let i = 1; i < f.length - 1; i++) vertices.push(f[0], f[i], f[i + 1])
      fill.geometry.dispose()
      fill.geometry = new T.BufferGeometry().setFromPoints(vertices.map(pos))
      fill.material.color.set(states[state].color)
      const line = state === 'open' ? border : dashed
      border.visible = line === border
      dashed.visible = !border.visible
      line.geometry.dispose()
      line.geometry = new T.BufferGeometry().setFromPoints(
        [p[1], p[0], p[2], ...f.filter((point) => point[1] > 0.001), p[1]].map(pos),
      )
      if (line === dashed) line.computeLineDistances()
    },
  }
}
export function createViewer(canvas: HTMLCanvasElement, labels: HTMLElement) {
  const renderer = new T.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
    preserveDrawingBuffer: true,
  })
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFSoftShadowMap
  renderer.shadowMap.autoUpdate = false
  const scene = new T.Scene(),
    model = build(),
    fans = [overlay(), overlay()]
  const light = new T.DirectionalLight(0xfff9f0, 1.77)
  light.position.set(-1, 9, 3)
  light.target.position.set(2, 0, 0)
  light.castShadow = true
  Object.assign(light.shadow.camera, { left: -6, right: 6, bottom: -6, top: 6, near: 0.1, far: 24 })
  light.shadow.mapSize.set(1536, 1536)
  light.shadow.bias = -0.00035
  light.shadow.normalBias = 0.017
  scene.add(
    model,
    ...fans.map((f) => f.g),
    light,
    light.target,
    new T.HemisphereLight(0xfffcf6, 0xede6d7, 2.08),
  )
  const rim = new T.DirectionalLight(0xd6edff, 0.58)
  rim.position.set(3, 5, -7)
  scene.add(rim)
  const cam = new T.OrthographicCamera(-5, 5, 5, -5, 0.1, 80),
    ray = new T.Raycaster()
  const floor = new T.Plane(new T.Vector3(0, 1, 0), 0)
  let w = 0,
    h = 0,
    n = 1,
    cache = ''
  const nodes = Array.from({ length: 2 }, () => {
    const el = document.createElement('div')
    el.className = 'annotations'
    el.innerHTML =
      '<button data-source="dining" class="pin">Dining room</button><button data-source="sofa" class="pin">Sitting room</button><button class="point" aria-label="Drag viewpoint horizontally" title="Drag viewpoint along the dining room"></button>'
    labels.append(el)
    return el
  })
  function project(x: number, y: number, z: number) {
    const v = new T.Vector3(x, y, z).project(cam)
    return [((v.x + 1) * w) / (2 * n), ((1 - v.y) * h) / 2]
  }
  function unproject(px: number, py: number) {
    ray.setFromCamera(new T.Vector2(((px % (w / n)) * 2 * n) / w - 1, 1 - (2 * py) / h), cam)
    return ray.ray.intersectPlane(floor, new T.Vector3())
  }
  let lastOrbit = 0,
    lastYaw = NaN,
    restore = 0,
    slowFrames = 0,
    ratio = 0
  const fixed = new URLSearchParams(location.search).get('capture') === 'film'
  // Keep projected coordinates in CSS pixels. Only lower raster resolution for sustained slow orbits.
  function draw(v: Frame, full = false) {
    clearTimeout(restore)
    const now = performance.now(),
      delta = now - lastOrbit
    if (full || v.yaw === lastYaw || delta > 280) slowFrames = 0
    else if (delta > 34) slowFrames++
    lastOrbit = now
    lastYaw = v.yaw
    const fast = !fixed && slowFrames >= 3
    const density = fast ? 0.56 : Math.min(window.devicePixelRatio, 1.65)
    if (fast) restore = window.setTimeout(() => draw(v, true), 240)

    const width = canvas.clientWidth,
      height = canvas.clientHeight
    if (!width || !height) return
    if (width !== w || height !== h || density !== ratio) {
      w = width
      h = height
      ratio = density
      renderer.setPixelRatio(density)
      renderer.setSize(w, h, false)
    }
    n = v.compare ? 2 : 1
    const lift = T.MathUtils.smoothstep(Math.PI / 2 - v.tilt, 0, 0.68)
    const plan = lift < 0.01,
      si = Math.sin(v.yaw),
      co = Math.cos(v.yaw)
    const extent = Math.abs(co) * 5.25 + Math.abs(si) * 8.36
    const tall =
      (Math.abs(si) * 5.25 + Math.abs(co) * 8.36) * Math.sin(v.tilt) +
      (plan ? 0.55 : 2.63) * Math.cos(v.tilt)
    const sub = labels.parentElement!.classList.contains('captioned')
    const pad = (h < 500 ? 99 : 143) + (sub ? 68 : 0)
    const span =
      Math.max(
        (extent + 0.36) / (((n === 2 ? 0.88 : 0.92) * w) / n),
        tall / Math.max(h * 0.48, h - pad),
      ) / v.zoom
    const a = ((w / n) * span) / 2,
      b = (h * span) / 2
    const dx = v.panX * span,
      dy = (v.panY + (v.compare ? 18 : 9) - (sub ? 27 : 0)) * span
    Object.assign(cam, { left: -a - dx, right: a - dx, top: b + dy, bottom: -b + dy })
    cam.updateProjectionMatrix()
    const look = new T.Vector3(r.width / 2, lift * 0.83, -0.19)
    cam.position
      .set(si * Math.cos(v.tilt), Math.sin(v.tilt), co * Math.cos(v.tilt))
      .multiplyScalar(18)
      .add(look)
    cam.up.set(-si * Math.sin(v.tilt), Math.cos(v.tilt), -co * Math.sin(v.tilt))
    cam.lookAt(look)
    cam.updateMatrixWorld()
    const cut = [co < -0.06, si > 0.06, co > 0.06, si < -0.06, false]
    const key = cut.join() + v.layers.furniture + lift.toFixed(3)
    renderer.setScissorTest(true)

    for (let i = 0; i < n; i++) {
      const state = n === 2 ? (i === 0 ? 'open' : 'closed') : v.state
      const cell = nodes[i]
      cell.style.display = ''
      cell.style.left = i * 50 + '%'
      cell.style.width = 100 / n + '%'
      cell.style.color = states[state].color
      for (const part of model.children) {
        const { side, layer, low, state: s } = part.userData
        if ((layer === 'structure' && !low) || layer === 'door' || (layer === 'fixture' && side != null))
          part.scale.y = 0.082 + 0.918 * lift
        if (layer === 'door') part.castShadow = false
        part.visible =
          layer === 'door'
            ? s === state
            : layer === 'furniture'
              ? v.layers.furniture
              : side != null
                ? (plan || cut[side]) === !!low
                : true
      }
      fans.forEach((fan, index) => {
        fan.g.visible = v.layers.fan && index === i
      })
      fans[i].set(v.x, state)
      if (cache !== key) {
        renderer.shadowMap.needsUpdate = true
        cache = key
      }
      renderer.setViewport((i * w) / n, 0, w / n, h)
      renderer.setScissor((i * w) / n, 0, w / n, h)
      renderer.render(scene, cam)
      const coords = [
        project(2.72, 0.82, -2.1),
        project(2.7, 0.69, 1.9),
        project(v.x, 0.028, -r.setback),
      ]
      for (let k = 0; k < 3; k++) {
        const el = cell.children[k] as HTMLElement
        const [x, y] = coords[k]
        el.hidden =
          k === 2
            ? !v.layers.fan
            : !v.layers.labels || w / n < 350 || y < 132 || x < 68 || x > w / n - 68
        el.style.left = x + 'px'
        el.style.top = y + 'px'
      }
    }
    if (n === 1) nodes[1].style.display = 'none'
    renderer.setScissorTest(false)
  }
  return {
    draw,
    project,
    unproject,
    pick(px: number, py: number): Key | undefined {
      unproject(px, py)
      return ray.intersectObjects(
        model.children.filter((m) => {
          if (n === 2 && m.userData.layer === 'door')
            return m.userData.state === (px < w / 2 ? 'open' : 'closed')
          return m.visible && !m.userData.passthrough
        }),
        false,
      )[0]?.object.userData.key
    },
  }
}
