import * as T from 'three'
import data from '../case/house.json' with { type: 'json' }
import { boxes, noise, ports, roomAt, type Point } from './solve'
import { roomsOf, type State, type Result } from './study'
import { claims, people } from './evidence'

export function scene(
  canvas: HTMLCanvasElement,
  labels: HTMLElement,
  select: (p: Point, object: string) => void,
) {
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: true,
    preserveDrawingBuffer: true,
    alpha: true,
  })
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75))
  const cam = new T.OrthographicCamera(-1, 1, 1, -1, 0.01, 140)
  cam.up.set(0, 0, 1)
  const world = new T.Scene()
  const sun = new T.DirectionalLight(0xfff6eb, 2.1)
  sun.position.set(-6, -4, 12)
  world.add(sun, new T.HemisphereLight(0xf9fbff, 0xdad4c9, 1.83))
  const cube = new T.BoxGeometry(),
    edge = new T.EdgesGeometry(cube)
  const point = (x: number, y: number, z: number) => new T.Vector3(x, y, z)
  let yaw = 0.56,
    tilt = 0.92,
    zoom = 1,
    offset = new T.Vector3(),
    state: State,
    sets: [State, Result][] = [],
    models: T.Group[] = [],
    ruler: Point[] = []
  let dr = false,
    last = [0, 0],
    travel = 0,
    pan = false
  const hit = new T.Raycaster()
  function addLine(g: T.Group, points: T.Vector3[], color: string, opacity = 1) {
    const mat = new T.LineBasicMaterial({ color, transparent: true, opacity })
    g.add(new T.Line(new T.BufferGeometry().setFromPoints(points), mat))
  }
  function model(s: State, r: Result) {
    const g = new T.Group(),
      l = s.levelId,
      site = l === 3
    const tags: { x: number; y: number; z: number; t: string; c: string }[] = []
    g.userData.tags = tags
    function tag(x: number, y: number, z: number, t: string, c = '') {
      tags.push({ x, y, z, t, c })
    }
    const arr = boxes(s).filter((b) => site || b.l === (l === 4 ? -1 : l))
    const cut = s.view === 1 ? 0.72 : s.cut
    const lines: number[] = []
    const mesh = new T.InstancedMesh(cube, new T.MeshStandardMaterial({ roughness: 0.92 }), arr.length)
    mesh.userData.names = []
    let idx = 0
    const edgeArray = edge.getAttribute('position')
    for (const b of arr) {
      const height = site ? b.h : Math.min(cut - b.z, b.h)
      if (height <= 0) continue
      let z =
        b.z +
        (site ? data.base[b.l === -1 ? 4 : b.l] + (s.view === 2 ? (b.l === 3 ? 0 : b.l * 4) : 0) : 0)
      const m = new T.Matrix4()
        .makeScale(b.w, b.d, height)
        .setPosition(b.x + b.w / 2, b.y + b.d / 2, z + height / 2)
      const wireOnly = site && ((b.mat === 'shell' && b.l !== 3) || (s.view === 2 && b.n === 'Lot'))
      if (!wireOnly) {
        mesh.setMatrixAt(idx, m)
        const col = new T.Color('#' + data.palette[b.mat as keyof typeof data.palette])
        if (['plaster', 'trim', 'brick'].includes(b.mat) && b.z + height >= cut - 0.0001 && !site)
          col.set('#77736b')
        mesh.setColorAt(idx++, col)
        mesh.userData.names.push(b.n)
      }
      for (let i = 0; i < edgeArray.count; i++) {
        const p = new T.Vector3().fromBufferAttribute(edgeArray, i).applyMatrix4(m)
        lines.push(p.x, p.y, p.z)
      }
    }
    mesh.count = idx
    g.add(mesh)
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(lines, 3))
    g.add(
      new T.LineSegments(
        geo,
        new T.LineBasicMaterial({ color: 0x362e24, transparent: true, opacity: 0.38 }),
      ),
    )
    const grid = new T.GridHelper(44, 44, 0x969696, 0xb5b5b5)
    grid.rotation.x = Math.PI / 2
    grid.position.set(4, 7, site ? -5.5 : -0.23)
    grid.material.transparent = true
    grid.material.opacity = 0.26
    g.add(grid)
    if (site && s.view === 2 && s.labels) {
      for (const [j, n] of ['Ground', 'Upper', 'Attic proxy', 'Cellar proxy'].entries())
        tag(8.65, 1, [0, 6.9, 13.7, -6.36][j], n)
    }
    if (l >= 2) return g
    const surface = document.createElement('canvas')
    const k = 80
    surface.width = 8.4 * k
    surface.height = 14.4 * k
    const c = surface.getContext('2d')!
    c.translate(0, surface.height)
    c.scale(k, -k)
    c.fillStyle = '#dfcdb3'
    c.fillRect(0, 0, 8.4, 14.4)
    for (let i = 0; i < 72; i++) {
      c.fillStyle = i % 3 === 1 ? '#6146240a' : '#ffffff0b'
      c.fillRect(0, i * 0.2, 8.4, 0.2)
      c.fillStyle = '#6c482d39'
      c.fillRect(0, i * 0.2, 8.4, 0.009)
      for (let x = (i % 4) * 0.77; x < 8.4; x += 3.08) c.fillRect(x, i * 0.2, 0.01, 0.2)
    }
    const palette = [
      '#314e76',
      '#386f91',
      '#429b9a',
      '#80bd99',
      '#d2d48d',
      '#f6c469',
      '#e58445',
      '#b83c2d',
    ]
    function fill(t: number) {
      c.fillStyle = palette[Math.min(7, Math.max(0, Math.floor(t * 8)))]
    }
    c.globalAlpha = 0.82
    const m = r.path
    if (s.mode === 0 && !l) {
      if (!s.field) {
        for (const i of m.field) {
          const [x, y] = m.pt(i)
          c.fillStyle = '#3f9995'
          c.fillRect(x - m.dx / 2, y - m.dx / 2, m.dx + 0.005, m.dx + 0.005)
        }
      } else if (m.accepted) {
        const a = s.field === 1 ? m.count : m.dwell
        a.forEach((v, i) => {
          if (v) {
            const [x, y] = m.pt(i)
            fill(Math.sqrt(v / m.accepted / (s.field === 1 ? 0.15 : 1)))
            c.fillRect(x - 0.05, y - 0.05, 0.105, 0.105)
          }
        })
      }
      if (m.route.length) {
        c.lineJoin = 'round'
        c.lineCap = 'round'
        c.beginPath()
        m.route.forEach(([x, y]) => c.lineTo(x, y))
        c.strokeStyle = '#fff'
        c.lineWidth = 0.115
        c.stroke()
        c.strokeStyle = '#232832'
        c.lineWidth = 0.056
        c.stroke()
      }
      tag(...m.start, 0.12, 'A', 'pin')
      tag(...m.end, 0.12, 'B', 'pin')
    }
    if (s.mode === 2 && r.flow.valid) {
      for (const [, id, , x, y, X, Y] of roomsOf(l)) {
        fill(r.flow.ach[id] / 10)
        c.fillRect(x, y, X - x, Y - y)
      }
      for (const [f, id, , , axis, u, a, b] of ports) {
        if (f !== l) continue
        const flow = r.flow.result.find((e) => e.k === id)!
        const q = flow.forward - flow.reverse
        if (Math.abs(q) < 0.001) continue
        const v = (a + b) / 2
        tag(
          axis === 'x' ? v : u,
          axis === 'x' ? u : v,
          0.95,
          (q > 0 ? '+' : '−') + Math.round(Math.abs(q) * 1000) + ' L/s',
          'tiny',
        )
      }
    }
    if (s.mode === 3) {
      for (let i = 0; i < 42; i++)
        for (let j = 0; j < 72; j++) {
          fill((noise(s, l, s.source, 0.1 + i * 0.2, 0.1 + j * 0.2).margin + 30) / 60)
          c.fillRect(i * 0.2, j * 0.2, 0.205, 0.205)
        }
      if (!l) tag(...s.source, 0.15, 'S', 'pin')
      tag(...s.probe, 0.15, 'R', 'pin')
    }
    c.globalAlpha = 1
    for (const b of arr)
      if (b.z >= 0 && b.z < 0.7) {
        c.shadowColor = '#34231369'
        c.shadowBlur = 13
        c.shadowOffsetX = 4
        c.shadowOffsetY = -4
        c.fillStyle = '#654a3320'
        c.fillRect(b.x, b.y, b.w, b.d)
      }
    c.shadowBlur = 0
    c.shadowColor = 'transparent'
    if (s.mode === 5) {
      const account = claims.find(([i, a, b]) => i === s.person && s.time >= a && s.time < b)
      const region = roomsOf(l).find((r) => r[1] === account?.[3])
      if (region) {
        const [, , , x, y, X, Y] = region
        c.fillStyle = '#32888499'
        c.fillRect(x, y, X - x, Y - y)
      }
    }
    if (l) {
      c.clearRect(7.14, 2.07, 1.26, 2.53)
      c.clearRect(0, 10.5, 3.65, 1)
    }
    const tex = new T.CanvasTexture(surface)
    tex.colorSpace = T.SRGBColorSpace
    tex.anisotropy = 4
    const floor = new T.Mesh(
      new T.PlaneGeometry(8.4, 14.4),
      new T.MeshBasicMaterial({ map: tex, transparent: true, alphaTest: 0.2 }),
    )
    floor.position.set(4.2, 7.2, 0.005)
    g.add(floor)
    if (s.mode === 1) {
      const { origin, rays } = r.rays
      tag(origin.x, origin.y, origin.z, 'Eye', 'pin')
      for (const { end, first } of rays) addLine(g, [origin, end], first ? '#be3923' : '#00806a', 0.52)
      if (l) tag(1.08, 3, 0.19, 'Target', 'pin')
    }
    const claim = claims.find(([i, a, b]) => i === s.person && s.time >= a && s.time < b)
    for (const [, id, n, x, y, X, Y] of roomsOf(l)) {
      const active = claim?.[3] === id
      if ((active && s.mode === 5) || (s.focus === id && s.detail)) {
        addLine(
          g,
          [
            [x, y],
            [X, y],
            [X, Y],
            [x, Y],
            [x, y],
          ].map(([a, b]) => point(a, b, 0.04)),
          '#111',
        )
      }
      if (s.labels && ((X - x > 2.2 && Y - y > 1.9) || (active && s.mode === 5)))
        tag(
          (X + x) / 2,
          (Y + y) / 2,
          0.76,
          active && s.mode === 5
            ? people[s.person]
            : n + (s.mode === 2 && r.flow.valid ? ' · ' + r.flow.ach[id].toFixed(1) : ''),
          active && s.mode === 5 ? 'highlight' : '',
        )
    }
    if (s.measure && ruler.length) {
      for (const p of ruler) tag(...p, 0.15, '+', 'pin')
      if (ruler.length === 2) {
        const [[x, y], [a, b]] = ruler
        addLine(g, [point(x, y, 0.1), point(a, b, 0.1)], '#111')
        tag((x + a) / 2, (y + b) / 2, 0.45, Math.hypot(a - x, b - y).toFixed(2) + ' m*', 'highlight')
      }
    }
    return g
  }
  function clear() {
    for (const g of models) {
      g.traverse((obj: any) => {
        if (obj.isInstancedMesh) obj.dispose()
        if (obj.geometry !== cube) obj.geometry?.dispose()
        obj.material?.map?.dispose()
        obj.material?.dispose()
      })
      world.remove(g)
    }
  }
  function rebuild() {
    clear()
    models = sets.map(([s, r]) => model(s, r))
    draw()
  }
  function resize() {
    const w = canvas.clientWidth,
      h = canvas.clientHeight
    if (!w || !h) return
    renderer.setSize(w, h, false)
    draw()
  }
  function draw() {
    if (!state) return
    const W = canvas.clientWidth / models.length,
      H = canvas.clientHeight
    if (!W || !H) return
    const site = state.levelId === 3,
      plan = state.view === 1,
      angle = plan ? 0.00001 : yaw,
      t = plan ? Math.PI / 2 - 0.0001 : tilt
    const center = point(4.2, site ? 8.75 : 7.2, site ? (state.view === 2 ? 4 : 2) : 0.65).add(offset)
    const span =
      Math.max(site ? 39 : plan ? 16.8 : 17.8, ((site ? 33 : plan ? 11 : 15.7) * H) / W) / zoom
    cam.top = span / 2
    cam.bottom = -cam.top
    cam.right = (span * W) / H / 2
    cam.left = -cam.right
    cam.position
      .copy(center)
      .add(
        point(Math.sin(angle) * Math.cos(t), -Math.cos(angle) * Math.cos(t), Math.sin(t)).multiplyScalar(
          65,
        ),
      )
    cam.lookAt(center)
    cam.updateProjectionMatrix()
    labels.replaceChildren()
    renderer.setScissorTest(true)
    models.forEach((g, i) => {
      renderer.setViewport(i * W, 0, W, H)
      renderer.setScissor(i * W, 0, W, H)
      world.add(g)
      renderer.render(world, cam)
      world.remove(g)
      for (const a of g.userData.tags) {
        if (models.length > 1 && (!a.c || a.c === 'tiny')) continue
        const p = point(a.x, a.y, a.z).project(cam)
        if (Math.abs(p.x) > 0.98 || Math.abs(p.y) > 0.98) continue
        const el = document.createElement('span')
        el.textContent = a.t
        el.className = a.c
        el.style.left = (i + (p.x + 1) / 2) * W + 'px'
        el.style.top = ((1 - p.y) * H) / 2 + 'px'
        labels.append(el)
      }
    })
  }
  let restore = 0
  function orbit() {
    if (!restore) renderer.setPixelRatio(0.65)
    clearTimeout(restore)
    restore = window.setTimeout(() => {
      restore = 0
      renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75))
      draw()
    }, 320)
    draw()
  }
  function home() {
    yaw = 0.56
    tilt = 0.92
    zoom = 1
    offset.set(0, 0, 0)
    ruler = []
    if (state) rebuild()
  }
  canvas.onpointerdown = (e) => {
    dr = true
    last = [e.clientX, e.clientY]
    travel = 0
    pan = e.shiftKey || e.button === 2 || state.view === 1
    canvas.setPointerCapture(e.pointerId)
  }
  canvas.oncontextmenu = (e) => e.preventDefault()
  canvas.onpointermove = (e) => {
    if (!dr) return
    const dx = e.clientX - last[0],
      dy = e.clientY - last[1]
    travel += Math.abs(dx) + Math.abs(dy)
    last = [e.clientX, e.clientY]
    if (pan) {
      const u = (2 * cam.top) / canvas.clientHeight
      offset.add(point(-dx * u, dy * u, 0).applyQuaternion(cam.quaternion))
    } else {
      yaw -= dx * 0.009
      tilt = Math.max(0.12, Math.min(1.56, tilt + dy * 0.008))
    }
    orbit()
  }
  canvas.onpointercancel = () => (dr = false)
  canvas.onpointerup = (e) => {
    dr = false
    if (travel > 5) return
    const rect = canvas.getBoundingClientRect(),
      w = rect.width / models.length,
      i = Math.min(models.length - 1, Math.floor((e.clientX - rect.left) / w))
    hit.setFromCamera(
      new T.Vector2(
        2 * ((e.clientX - rect.left) / w - i) - 1,
        1 - (2 * (e.clientY - rect.top)) / rect.height,
      ),
      cam,
    )
    const p = hit.ray.intersectPlane(new T.Plane(point(0, 0, 1), 0), point(0, 0, 0))
    const obj = hit.intersectObjects(models[i].children).find((h) => h.instanceId !== undefined)
    if (!p) return
    const pos: Point = [p.x, p.y]
    if (state.measure) {
      if (ruler.length === 2) ruler = []
      ruler.push(pos)
      rebuild()
      return
    }
    if (obj && state.mode !== 3) {
      pos[0] = obj.point.x
      pos[1] = obj.point.y
    }
    if (roomAt(state.levelId, ...pos))
      select(pos, obj?.object.userData.names[obj.instanceId!] || 'Floor')
  }
  function scale(k: number) {
    zoom = Math.max(0.6, Math.min(5, zoom * k))
    draw()
  }
  canvas.onwheel = (e) => {
    e.preventDefault()
    scale(Math.exp(-e.deltaY * 0.001))
  }
  new ResizeObserver(resize).observe(canvas)
  return {
    home,
    scale,
    rotate: (a: number) => {
      yaw += a
      orbit()
    },
    render: (a: [State, Result][]) => {
      sets = a
      state = a[0][0]
      rebuild()
    },
    dispose: clear,
  }
}
