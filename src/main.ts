import '@fontsource/ibm-plex-mono/latin-400.css'
import './style.css'
import { mount, $, icon, sourcePaper, about, help } from './ui'
import {
  sources,
  rooms,
  sofa,
  states,
  chapters,
  type Key,
  type State,
  type Mode,
  initial,
  minX,
  maxX,
  validate,
} from './record.ts'
import { home, top, clamp, coverage, sweep, shot, mix } from './analysis.ts'
import { createViewer, type Frame } from './viewer'
import { planViewer } from './plan'

validate()
mount()
const film = new URLSearchParams(location.search).get('capture') === 'film'
if (film) {
  document.body.classList.add('film')
  $('stage').insertAdjacentHTML(
    'beforeend',
    '<div id="plate"><h2>Birds <span>Borden House · Fall River, 1892</span></h2><em>Relative scale / Spatial study</em><span class="chapter"></span><strong></strong><canvas width="280" height="100" id="filmPlot" class="chart"></canvas><small></small></div>',
  )
}
const canvas = $<HTMLCanvasElement>('world'),
  drawer = $('sidebar'),
  dialog = $<HTMLDialogElement>('dialog')
const point = $<HTMLInputElement>('point'),
  seek = $<HTMLInputElement>('seek')
const motion = matchMedia('(prefers-reduced-motion: reduce)'),
  small = matchMedia('(max-width:830px)')
const all = (q: string) => Array.from(document.querySelectorAll<HTMLElement>(q))
const set = (node: HTMLElement, value: boolean) => node.setAttribute('aria-pressed', String(value))
const click = (id: string, fn: () => void) => ($(id).onclick = fn)
const fallback = !canvas.getContext('webgl2', {
  alpha: true,
  antialias: true,
  preserveDrawingBuffer: true,
})
const viewer = fallback ? planViewer(canvas, $('annotations')) : createViewer(canvas, $('annotations'))
$('fallback').hidden = !fallback
const v: Frame = {
  ...home,
  state: 'open',
  panX: 0,
  panY: 0,
  compare: false,
  x: initial,
  layers: { furniture: true, fan: true, labels: true, grid: true },
}
let mode: Mode = fallback ? 'plan' : 'orbit',
  tab = 'scene',
  time = 0,
  playing = false,
  captions = true,
  touring = false,
  speed = 1,
  last = 0,
  raf = 0,
  tween = 0
let toastTimer = 0
let previousFrame = ''
function notice(message: string) {
  $('toast').textContent = message
  $('toast').hidden = false
  clearTimeout(toastTimer)
  toastTimer = window.setTimeout(() => ($('toast').hidden = true), 2800)
}
function paper(html: string) {
  pause()
  $('paper').innerHTML = html
  if (!dialog.open) dialog.showModal()
}
click('help', () => paper(help))
click('explain', () => paper(about))
click('close', () => dialog.close())
dialog.onclick = (e) => {
  if (e.target === dialog) dialog.close()
}
document.addEventListener('click', (e) => {
  const btn = (e.target as HTMLElement).closest<HTMLElement>('button')
  if (btn?.dataset.source) paper(sourcePaper(btn.dataset.source as Key))
  if (btn?.id !== 'export') menu(false)
})
function sidebar(show: boolean, id = tab) {
  tab = id
  drawer.hidden = !show
  $('show').hidden = show
  for (const k of ['scene', 'evidence', 'analysis']) set($(k), k === id && show)
  $('scenario').hidden = $('coverage').hidden = id === 'evidence'
  $('layers').hidden = id !== 'scene'
  $('method').hidden = id !== 'analysis'
  $('records').hidden = id !== 'evidence'
  $('scroll').scrollTop = 0
  render()
}
for (const id of ['scene', 'evidence', 'analysis'])
  click(id, () => sidebar(drawer.hidden || tab !== id, id))
click('collapse', () => sidebar(false))
click('show', () => sidebar(true))
click('details', () => sidebar(true, 'analysis'))
small.onchange = () => sidebar(!small.matches)
function plot(id: string, detail: boolean) {
  const el = $<HTMLCanvasElement>(id),
    c = el.getContext('2d')!,
    w = el.width,
    h = el.height
  const start = detail ? 70 : 6,
    end = w - 9,
    base = h - (detail ? 14 : 7),
    span = base - 12
  c.clearRect(0, 0, w, h)
  const px = (x: number) => start + ((end - start) * (x - minX)) / (maxX - minX),
    py = (val: number) => base - (span * val) / 60
  if (detail) {
    c.font = '20px Inter'
    c.fillStyle = '#6c7674'
    for (let j = 0; j <= 60; j += 20) {
      c.fillText(j + '%', 1, py(j) + 7)
      c.fillStyle = '#e2e5df'
      c.fillRect(start, py(j), end - start, 2)
      c.fillStyle = '#6c7674'
    }
  }
  for (const s of detail ? (['open', 'closed'] as const) : [v.state]) {
    const color = states[s].color
    c.beginPath()
    c.lineWidth = detail ? 4 : 3.4
    c.strokeStyle = color
    c.setLineDash(s === 'closed' ? [9, 5] : [])
    for (const row of sweep) c.lineTo(px(row.x), py(row[s]))
    c.stroke()
    c.lineTo(end, base)
    c.lineTo(start, base)
    const grad = c.createLinearGradient(0, 0, 0, base)
    grad.addColorStop(0, color + '44')
    grad.addColorStop(1, color + '04')
    c.fillStyle = grad
    c.fill()
    c.setLineDash([])
    const x = px(v.x),
      y = py(coverage(v.x, s))
    c.beginPath()
    c.moveTo(x, base)
    c.lineTo(x, y)
    c.lineWidth = 2
    c.stroke()
    c.beginPath()
    c.arc(x, y, detail ? 7 : 6, 0, Math.PI * 2)
    c.fillStyle = color
    c.fill()
  }
}
function render() {
  const narrow = $('stage').clientWidth < 700
  v.compare = mode === 'compare' && !narrow
  $('mobileCase').hidden = !small.matches || touring || mode === 'compare'
  $('mobileValue').textContent =
    states[v.state].name + '  ·  ' + coverage(v.x, v.state).toFixed(1) + '% coverage'
  $('split').children[0].textContent = 'A · Door open  /  ' + coverage(v.x, 'open').toFixed(1) + '%'
  $('split').children[1].textContent = 'B · Door closed  /  0.0%'
  $('split').hidden = !v.compare
  $('choose').hidden = mode !== 'compare' || !narrow
  $('grid').hidden = !v.layers.grid
  $('north').style.transform =
    'rotate(' +
    (fallback
      ? -90
      : (Math.atan2(Math.sin(v.yaw), Math.cos(v.yaw) * Math.sin(v.tilt)) * 180) / Math.PI) +
    'deg)'
  $('north').hidden = fallback
  const active = states[v.state]
  document.documentElement.style.setProperty('--active', active.color)
  for (const el of all('[data-state]')) set(el, el.dataset.state === v.state)
  for (const el of all('[data-mode]')) set(el, el.dataset.mode === mode)
  for (const el of all('[data-layer]')) {
    const on = v.layers[el.dataset.layer as keyof Frame['layers']]
    if (el.getAttribute('aria-pressed') !== String(on)) {
      set(el, on)
      el.querySelector('span')!.innerHTML = icon(on ? 'Eye' : 'EyeOff', 16)
    }
  }
  $('legend').hidden = !v.layers.fan || !$('caption').hidden
  $('scale').hidden = !$('caption').hidden
  $('legendText').textContent = v.compare
    ? 'Doorway test'
    : v.state === 'open'
      ? 'Open sightline'
      : 'Blocked sightline'
  point.value = String(Math.round(((v.x - minX) / (maxX - minX)) * 1000))
  const value = Math.round(+point.value / 10) + '%'
  point.style.setProperty('--progress', value)
  $('position').textContent = value + ' of sweep'
  $('percent').textContent = coverage(v.x, v.state).toFixed(1) + '%'
  $('pctA').textContent = coverage(v.x, 'open').toFixed(1) + '%'
  plot('spark', false)
  if (tab === 'analysis') plot('plot', true)
  const frameKey = JSON.stringify([v, canvas.clientWidth, canvas.clientHeight, $('caption').hidden])
  if (frameKey !== previousFrame) {
    viewer.draw(v)
    previousFrame = frameKey
  }
}
function manual() {
  pause()
  touring = false
  cancelAnimationFrame(tween)
  updateTrack()
}
function camera(to: typeof home, center = true) {
  const from = { ...v },
    start = performance.now()
  function frame(now: number) {
    const k = motion.matches ? 1 : clamp((now - start) / 620, 0, 1)
    for (const key of ['yaw', 'tilt', 'zoom'] as const) v[key] = mix(from[key], to[key], k)
    if (center) {
      v.panX = mix(from.panX, 0, k)
      v.panY = mix(from.panY, 0, k)
    }
    render()
    if (k < 1) tween = requestAnimationFrame(frame)
  }
  frame(start)
}
function view(next: Mode) {
  manual()
  if (fallback && next === 'orbit') {
    notice('WebGL 2 unavailable. Showing plan.')
    next = 'plan'
  }
  mode = next
  if (small.matches) sidebar(false)
  camera(mode === 'plan' ? top : home)
}
for (const el of all('[data-mode]')) el.onclick = () => view(el.dataset.mode as Mode)
function select(s: State) {
  manual()
  v.state = s
  if (small.matches && !drawer.hidden) sidebar(false)
  render()
}
for (const el of all('[data-state]')) el.onclick = () => select(el.dataset.state as State)
for (const el of all('[data-layer]'))
  el.onclick = () => {
    manual()
    const k = el.dataset.layer as keyof Frame['layers']
    v.layers[k] = !v.layers[k]
    render()
  }
click('allLayers', () => {
  manual()
  const on = !Object.values(v.layers).every(Boolean)
  for (const key in v.layers) v.layers[key as keyof Frame['layers']] = on
  render()
})
function adjust(x: number) {
  manual()
  v.x = clamp(x, minX, maxX)
  v.layers.fan = true
  render()
}
point.oninput = () => adjust(minX + ((maxX - minX) * +point.value) / 1000)
function zoom(factor: number) {
  manual()
  v.zoom = clamp(v.zoom * factor, 0.52, 3.3)
  render()
}
click('plus', () => zoom(1.18))
click('minus', () => zoom(1 / 1.18))
click('fit', () => {
  manual()
  camera({ ...v, zoom: 1 })
})
click('north', () => {
  manual()
  camera({ ...v, yaw: 0 }, false)
})
click('reset', () => {
  manual()
  v.x = initial
  v.state = 'open'
  v.layers = { fan: true, grid: true, furniture: true, labels: true }
  time = 0
  updateTrack()
  view(fallback ? 'plan' : 'orbit')
})
// One camera and one pointer state serve both panes.
const stage = $('stage')
const touches = new Map<number, [number, number]>()
let drag = '',
  previous = [0, 0],
  distance = 0,
  travel = 0
const pinch = () => {
  const [a, b] = Array.from(touches.values())
  return Math.hypot(a[0] - b[0], a[1] - b[1])
}
canvas.oncontextmenu = (e) => e.preventDefault()
stage.onpointerdown = (e) => {
  const target = e.target as HTMLElement
  if (target !== canvas && !target.matches('.point')) return
  manual()
  touches.set(e.pointerId, [e.clientX, e.clientY])
  stage.setPointerCapture(e.pointerId)
  if (touches.size > 1) {
    distance = pinch()
    drag = 'pinch'
    return
  }
  previous = [e.clientX, e.clientY]
  travel = 0
  drag =
    target === canvas
      ? e.button === 2 || e.shiftKey || mode === 'plan' || fallback
        ? 'pan'
        : 'orbit'
      : 'point'
}
stage.onpointermove = (e) => {
  if (!touches.has(e.pointerId) || !drag) return
  touches.set(e.pointerId, [e.clientX, e.clientY])
  if (drag === 'pinch') {
    if (touches.size > 1) {
      const d = pinch()
      zoom(d / Math.max(1, distance))
      distance = d
    }
    return
  }
  const dx = e.clientX - previous[0],
    dy = e.clientY - previous[1]
  travel += Math.abs(dx) + Math.abs(dy)
  previous = [e.clientX, e.clientY]
  if (drag === 'point') {
    const a = viewer.project(0, 0, -rooms.setback),
      b = viewer.project(1, 0, -rooms.setback)
    const u = b[0] - a[0],
      z = b[1] - a[1]
    adjust(v.x + (dx * u + dy * z) / (u * u + z * z))
    return
  }
  if (drag === 'orbit') {
    v.yaw -= dx * 0.007
    v.tilt = clamp(v.tilt + dy * 0.006, 0.18, 1.52)
  } else {
    v.panX += dx
    v.panY += dy
  }
  render()
}
stage.onpointerup = stage.onpointercancel = (e) => {
  if (!touches.has(e.pointerId)) return
  touches.delete(e.pointerId)
  if (e.type === 'pointerup' && travel < 4 && ['pan', 'orbit'].includes(drag)) {
    const rect = canvas.getBoundingClientRect()
    const key = viewer.pick(e.clientX - rect.left, e.clientY - rect.top)
    if (key) paper(sourcePaper(key))
  }
  drag = ''
}
canvas.addEventListener(
  'wheel',
  (e) => {
    e.preventDefault()
    zoom(Math.exp(-e.deltaY * 0.00125))
  },
  { passive: false },
)
const track = all('[data-index]')
function updateTrack() {
  const index = shot(time).chapter
  seek.value = String(time)
  $('time').textContent = Math.floor(time / 60) + ':' + String(Math.floor(time % 60)).padStart(2, '0')
  const c = chapters[index]
  if (film) {
    const plate = $('plate')
    plate.querySelector('.chapter')!.textContent = index + 1 + ' / 6   ' + c.label
    plate.querySelector('small')!.textContent =
      index === 3
        ? 'Sullivan, PDF p. 72   ·   Russell, p. 398'
        : index === 4
          ? 'Horizontal section   ·   Furniture excluded'
          : sources[c.source].title + '   ·   ' + sources[c.source].by
    plate.querySelector('strong')!.textContent =
      index === 4 ? coverage(v.x, v.state).toFixed(1) + '%' : ''
    $('filmPlot').hidden = index !== 4
    if (index === 4) plot('filmPlot', false)
  }
  track.forEach((el, i) => {
    const start = chapters[i].start,
      length = (chapters[i + 1]?.start ?? 90) - start
    el.style.flex = String(length)
    el.setAttribute('aria-current', String(i === index))
    el.style.setProperty('--pct', clamp((time - start) / length, 0, 1) * 100 + '%')
  })
  const box = $('caption')
  box.hidden = !touring || !captions
  stage.classList.toggle('captioned', !box.hidden)
  box.children[0].textContent = c.title
  box.children[1].textContent = c.text
  set($('cc'), captions)
  const play = $('play'),
    label = playing ? 'Pause guided tour' : 'Play guided tour'
  if (play.title !== label) {
    play.title = label
    play.setAttribute('aria-label', label)
    play.innerHTML = icon(playing ? 'Pause' : 'Play', 18)
  }
}
function seekTo(t: number, reduce = motion.matches) {
  cancelAnimationFrame(tween)
  touring = true
  const a = shot(t, reduce)
  time = a.time
  mode = fallback && a.mode === 'orbit' ? 'plan' : a.mode
  Object.assign(v, { x: a.x, yaw: a.yaw, tilt: a.tilt, zoom: a.zoom, state: 'open', panX: 0, panY: 0 })
  v.layers.fan = a.fan
  v.layers.furniture = a.chapter !== 4
  updateTrack()
  render()
}
function pause() {
  if (playing) {
    cancelAnimationFrame(raf)
    playing = false
    updateTrack()
  }
}
function tick(now: number) {
  const next = time + ((now - last) * speed) / 1000
  last = now
  seekTo(next)
  if (time >= 90) pause()
  else raf = requestAnimationFrame(tick)
}
function toggle() {
  if (playing) return pause()
  if (small.matches) sidebar(false)
  playing = true
  seekTo(time === 90 ? 0 : time)
  last = performance.now()
  raf = requestAnimationFrame(tick)
}
click('play', toggle)
seek.oninput = () => {
  pause()
  seekTo(+seek.value)
}
track.forEach(
  (el, i) =>
    (el.onclick = () => {
      pause()
      seekTo(chapters[i].start)
    }),
)
click('cc', () => {
  captions = !captions
  updateTrack()
  render()
})
click('speed', () => {
  speed = speed === 1 ? 1.5 : speed === 1.5 ? 2 : speed === 2 ? 0.5 : 1
  $('speed').textContent = speed + '×'
})
click('full', async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen()
    else await document.documentElement.requestFullscreen()
  } catch {
    notice('Full screen unavailable. Use browser zoom instead.')
  }
})
document.onfullscreenchange = () =>
  ($('full').innerHTML = icon(document.fullscreenElement ? 'Minimize' : 'Maximize', 18))
document.addEventListener('visibilitychange', () => {
  if (document.hidden) pause()
})
document.addEventListener('keydown', (e) => {
  if (dialog.open || e.ctrlKey || e.metaKey || e.altKey) return
  if (e.key === 'Escape') {
    menu(false)
    if (small.matches) sidebar(false)
    return
  }
  if (e.target instanceof HTMLInputElement || (e.target instanceof HTMLButtonElement && e.key === ' '))
    return
  const jump = (d: number) => {
    pause()
    seekTo(chapters[clamp(shot(time).chapter + d, 0, chapters.length - 1)].start)
  }
  const actions: Record<string, () => void> = {
    ' ': toggle,
    arrowright: () => jump(1),
    arrowleft: () => jump(-1),
    a: () => select('open'),
    b: () => select('closed'),
    1: () => view('orbit'),
    2: () => view('plan'),
    3: () => view('compare'),
    r: () => $('reset').click(),
    c: () => $('cc').click(),
    '+': () => zoom(1.2),
    '=': () => zoom(1.2),
    '-': () => zoom(1 / 1.2),
  }
  const fn = actions[e.key.toLowerCase()]
  if (fn) {
    e.preventDefault()
    fn()
  }
})
function menu(show: boolean) {
  $('menu').hidden = !show
  $('export').setAttribute('aria-expanded', String(show))
}
click('export', () => {
  pause()
  menu($('menu').hidden)
})
function save(name: string, blob: Blob) {
  const el = document.createElement('a')
  el.download = 'birds-' + name
  el.href = URL.createObjectURL(blob)
  el.click()
  setTimeout(() => URL.revokeObjectURL(el.href), 30000)
}
click('csv', () =>
  save(
    'coverage.csv',
    new Blob(
      [
        ['x_relative,open_pct,closed_pct', ...sweep.map((p) => [p.x, p.open, p.closed].join(','))].join(
          '\n',
        ),
      ],
      { type: 'text/csv' },
    ),
  ),
)
click('json', () =>
  save(
    'study.json',
    new Blob(
      [
        JSON.stringify(
          {
            case: 'Borden House',
            mode,
            frame: v,
            rooms,
            sofaInches: sofa,
            states,
            sources,
            coveragePct: coverage(v.x, v.state),
            method: 'Horizontal aperture only. Position assumed. Relative room scale.',
          },
          null,
          2,
        ),
      ],
      { type: 'application/json' },
    ),
  ),
)
click('png', () => {
  render()
  viewer.draw(v, true)
  const c = document.createElement('canvas')
  c.width = canvas.width
  c.height = canvas.height + 66
  const ctx = c.getContext('2d')!
  ctx.fillStyle = '#f6f6f1'
  ctx.fillRect(0, 0, c.width, c.height)
  ctx.drawImage(canvas, 0, 0)
  if (v.layers.fan) {
    const bounds = canvas.getBoundingClientRect(),
      scale = canvas.width / bounds.width
    for (const dot of all('.point')) {
      const box = dot.getBoundingClientRect()
      if (!box.width) continue
      ctx.beginPath()
      ctx.arc(
        (box.left + box.width / 2 - bounds.left) * scale,
        (box.top + box.height / 2 - bounds.top) * scale,
        7 * scale,
        0,
        Math.PI * 2,
      )
      ctx.fillStyle = getComputedStyle(dot).color
      ctx.fill()
      ctx.strokeStyle = 'white'
      ctx.lineWidth = 2 * scale
      ctx.stroke()
    }
  }
  ctx.font = 'bold 15px Inter'
  ctx.fillStyle = '#25302e'
  ctx.fillText(
    'Birds   /   Borden House   ·   ' + (v.compare ? 'A open   |   B closed' : states[v.state].name),
    15,
    c.height - 38,
    c.width - 30,
  )
  ctx.font = '12px Inter'
  ctx.fillText(
    'Schematic · Relative scale · Assumed viewpoint · Horizontal aperture only',
    15,
    c.height - 16,
    c.width - 30,
  )
  c.toBlob((b) => {
    if (b) save('scene.png', b)
  })
})
for (const el of all('.point'))
  el.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      e.preventDefault()
      e.stopPropagation()
      adjust(v.x + (e.key === 'ArrowRight' ? 1 : -1) * 0.1)
    }
  })
if (film) {
  const stage = $('stage')
  const group = document.createElement('div')
  group.style.cssText = 'position:absolute;inset:0 2% 0 27%;overflow:hidden'
  stage.append(group)
  group.append(canvas, $('annotations'), $('split'))
}
new ResizeObserver(render).observe(stage)
updateTrack()
sidebar(!small.matches)
if (new URLSearchParams(location.search).has('capture')) {
  Object.assign(window, {
    birds: {
      seek: (t: number) => {
        pause()
        seekTo(t, false)
      },
      frame: () => ({ ...v }),
      roundTrip: () => {
        if (!('unproject' in viewer)) return null
        const [x, y] = viewer.project(2.1, 0, 0.58)
        const p = viewer.unproject(x, y)
        return p ? Math.hypot(p.x - 2.1, p.z - 0.58) : null
      },
      orbit: (yaw: number) => {
        v.yaw = yaw
        render()
      },
    },
  })
}
