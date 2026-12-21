import './style.css'
import {
  createIcons,
  Route,
  ScanEye,
  Wind,
  AudioLines,
  Activity,
  BookOpen,
  Layers,
  Plus,
  Minus,
  Maximize,
  Download,
  ChevronDown,
  Ruler,
  RotateCcw,
  Columns2,
  Tags,
  Play,
  Pause,
  FileText,
  Archive,
} from 'lucide'
import {
  initial,
  study,
  modes,
  levelNames,
  routes,
  fields,
  dimension,
  type State,
  type Result,
} from './study'
import { traceCSV, roomAt, name, sight, noise, rooms } from './solve'
import { people, claims, refs, clock, type Ref } from './evidence'
import { scene } from './scene'
import data from '../case/house.json' with { type: 'json' }
const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T
const icon = (k: string) => '<i data-lucide="' + k + '"></i>'
const icons = () =>
  createIcons({
    icons: {
      Route,
      ScanEye,
      Wind,
      AudioLines,
      Activity,
      BookOpen,
      Layers,
      Plus,
      Minus,
      Maximize,
      Download,
      ChevronDown,
      Ruler,
      RotateCcw,
      Columns2,
      Tags,
      Play,
      Pause,
      FileText,
      Archive,
    },
  })
const names = ['route', 'scan-eye', 'wind', 'audio-lines', 'activity', 'book-open']
const button = (action: string, title: string, symbol = '', active = false) =>
  '<button data-act="' +
  action +
  '" title="' +
  title +
  '" aria-label="' +
  title +
  '" class="' +
  (active ? 'on' : '') +
  '">' +
  (symbol ? icon(symbol) : '') +
  (!symbol || action.startsWith('mode') || ['compare', 'export', 'reset'].includes(action)
    ? title
    : '') +
  '</button>'
let s = initial(),
  runs: [State, Result][] = [],
  selected = '',
  tick = 0
const link = (k: Ref) =>
  '<a target="_blank" rel="noreferrer" href="' + refs[k][1] + '">' + refs[k][0] + ' ↗</a>'
const options = (id: keyof State, items: string[], idx = Number(s[id])) =>
  '<select aria-label="' +
  id +
  '" data-key="' +
  id +
  '">' +
  items
    .map((n, i) => '<option value="' + i + '" ' + (i === idx ? 'selected' : '') + '>' + n + '</option>')
    .join('') +
  '</select>'
const row = (label: string, value: string) =>
  '<div class="row"><span>' + label + '</span><b>' + value + '</b></div>'
const note = (v: string) => '<p>' + v + '</p>'
const h = (v: string) => '<h3>' + v + '</h3>'
const radio = (id: keyof State, items: string[]) =>
  '<div class="group">' +
  items.map((v, i) => button(id + '=' + i, v, '', Number(s[id]) === i)).join('') +
  '</div>'
const slider = (
  id: keyof State,
  label: string,
  min: number,
  max: number,
  step: number,
  suffix = '',
  factor = 1,
) =>
  '<label>' +
  row(label, +(Number(s[id]) * factor).toFixed(3) + suffix) +
  '<input aria-label="' +
  label +
  '" type="range" min="' +
  min +
  '" max="' +
  max +
  '" step="' +
  step +
  '" value="' +
  s[id] +
  '" data-key="' +
  id +
  '"></label>'
const metric = (label: string, value: string, unit: string) =>
  '<small>' + label + '</small><div class="metric">' + value + ' <em>' + unit + '</em></div>'
const active = (i: number) => claims.find(([j, a, b]) => i === j && a <= s.time && s.time < b)
$('app').innerHTML =
  `<header><strong>Birds</strong><span class="case">Borden House</span><span class="meta">Fall River, MA &nbsp; / &nbsp; 4 August 1892</span><span class="space"></span>${button('reset', 'Reset', 'rotate-ccw')}${button('export', 'Export', 'download')}</header>
<main><aside id="left"></aside><article><div id="tools"></div><div id="stage"><canvas id="world" aria-label="Three dimensional schematic. Drag to orbit, shift drag to pan and scroll to zoom."></canvas><div id="labels"></div><div id="badges"></div><div id="legend"></div><div class="zoom">${button('in', 'Zoom in', 'plus')}${button('out', 'Zoom out', 'minus')}${button('home', 'Fit model', 'maximize')}</div><div id="failure" hidden>WebGL unavailable. Use the plan below.</div></div><div id="caption"></div></article>
<aside id="right"></aside></main><footer id="timeline"></footer><dialog id="dialog"></dialog>`
let viewer: ReturnType<typeof scene> | undefined
try {
  viewer = scene($('world'), $('labels'), (p, obj) => {
    s.probe = p
    s.focus = roomAt(s.levelId, ...p)!
    selected = obj
    s.detail = true
    refresh()
  })
} catch {
  $('failure').hidden = false
}
function chart(series: number[], pos: number, label: string, other?: number[]) {
  const max = Math.max(...series, ...(other || []), 0.01)
  const path = (v: number[]) =>
    v.map((y, i) => [(i * 240) / (v.length - 1), 62 - (58 * y) / max].join(',')).join(' ')
  return (
    '<svg class="plot" viewBox="0 0 240 68" role="img" aria-label="' +
    label +
    '"><path fill="#ededeb" d="M0 62 L' +
    path(series) +
    ' L240 62Z"/><polyline points="' +
    path(series) +
    '" fill="none" stroke="#222" stroke-width="1.6"/>' +
    (other
      ? '<polyline points="' + path(other) + '" fill="none" stroke="#555" stroke-dasharray="4 2"/>'
      : '') +
    '<path stroke="#777" d="M' +
    240 * pos +
    ' 0v65"/></svg>' +
    row(label, 'Peak ' + max.toFixed(1))
  )
}
const flowSummary = (r: Result) =>
  r.flow.valid ? ((r.channel.forward - r.channel.reverse) * 1000).toFixed(2) + ' L/s' : 'Unresolved'
const summary = (r: Result) =>
  [
    r.path.length.toFixed(1) + ' m',
    r.rays.percent.toFixed(1) + '%',
    flowSummary(r),
    r.acoustic.margin.toFixed(1) + ' dB',
  ][s.mode]
function panel(r: Result) {
  const m = r.path,
    f = r.flow,
    a = r.acoustic,
    t = r.rays,
    p = r.channel,
    other = runs[1]?.[1]
  let out = h(
    [
      'Route experiment',
      s.levelId ? 'Stair experiment' : 'Doorway experiment',
      'Pressure network',
      'Receiver model',
      'Medical record',
      'Source register',
    ][s.mode],
  )
  if (other) {
    const values = (v: Result) =>
      [v.path.length, v.rays.percent, (v.channel.forward - v.channel.reverse) * 1000, v.acoustic.margin][
        s.mode
      ]
    out +=
      row('Open', summary(r)) +
      row('Closed', summary(other)) +
      row(
        'Closed − open',
        (values(other) - values(r)).toFixed(2) + ' ' + ['m', '%', 'L/s', 'dB'][s.mode],
      ) +
      note('Identical assumptions apart from the dining door.')
  }
  if (s.levelId >= 2)
    return (
      h('Context only') +
      note(
        'Envelope dimensions are assumed. Interior partitions and outdoor boundaries require survey sheets. No analysis on these shells.',
      ) +
      link('plan') +
      link('survey')
    )
  if (s.detail)
    out +=
      row('Selected', selected) +
      row('Room', name(s.focus)) +
      row('Model x, y', s.probe.map((x) => x.toFixed(2)).join(', ') + ' m') +
      link(selected === 'Sofa' ? 'sofa' : 'plan')
  if (s.mode === 0) {
    const ar = m.curve[Math.round(s.phase / 5)]
    out +=
      metric('Reachable floor at ' + ((s.span * s.phase) / 100).toFixed(1) + ' s', ar.toFixed(2), 'm²') +
      options(
        'route',
        routes.map((a) => a[0]),
      ) +
      (s.route >= 3
        ? note('Room sequence drawn from the account. Endpoints and duration are hypothetical.') +
          link('timeline')
        : '') +
      row('Shortest path', m.length.toFixed(2) + ' m') +
      row('Minimum time', (m.length / s.speed).toFixed(2) + ' s') +
      row('Accepted routes', m.accepted + ' / 512') +
      chart(m.curve, s.phase / 100, 'Area over time · m²', other?.path.curve) +
      slider('phase', 'Elapsed', 0, 100, 5, '%') +
      slider('span', 'Time budget', 3, 40, 1, ' s') +
      slider('speed', 'Speed limit', 0.5, 2, 0.1, ' m/s') +
      h('Map layer') +
      options('field', fields) +
      note(
        'A and B are test points. The line follows one shortest route. Grid spacing 0.10 m, four directions, 0.17 m clearance. Samples use a uniform waypoint and a random start delay. Rejected routes exceed the budget or have no connection.',
      ) +
      (!m.accepted ? note('No feasible samples.') : '') +
      link('plan')
  }
  if (s.mode === 1 && !s.levelId) {
    out +=
      metric('Visible samples', t.hits + ' / 55', '') +
      row('Centre ray', t.rays[27].first || 'Clear') +
      row('Ray length', t.rays[27].dist.toFixed(2) + ' m') +
      slider('position', 'Observer y', 5, 6.7, 0.05, ' m') +
      slider('eye', 'Eye height', 1.2, 1.9, 0.01, ' m') +
      note(
        'Test rays from the dining room to a 5 × 11 grid at 0.95 m above the sitting-room floor. Furniture and the entire wall height block rays even in cutaway. Select the upper floor for the stair experiment.',
      ) +
      link('open') +
      link('closed')
  }
  if (s.mode === 1 && s.levelId === 1) {
    const results = Array.from({ length: 16 }, (_, i) => sight({ ...s, tread: i + 1 }).percent)
    out +=
      metric('Visible target samples', t.hits + ' / 55', '') +
      row('Centre ray', t.rays[27].first || 'Clear') +
      row('Ray length', t.rays[27].dist.toFixed(2) + ' m') +
      row('Eye above upper floor', t.origin.z.toFixed(2) + ' m') +
      chart(results, (s.tread - 1) / 15, 'Visible by tread · %') +
      slider('tread', 'Stair tread', 1, 16, 1) +
      slider('eye', 'Eye height', 1.2, 1.9, 0.01, ' m') +
      slider('gap', 'Bed clearance', 0.08, 0.38, 0.01, ' m') +
      h('Longitudinal section') +
      section(r) +
      note(
        'Profile of the centre ray to a 9 cm target. Stair rise, eye and frame are assumptions. The surveyor reported a brief view beneath the bed. He could not verify original placement.',
      ) +
      note('Select Ground floor for a second sightline study through the dining door.') +
      row('Bed length', '2.0066 m') +
      row('Bureau gap', '0.8636 m') +
      link('experiment')
  }
  if (s.mode === 2) {
    if (!f.valid) return out + note('Flow failed to converge. Reset conditions.')
    out +=
      metric('Net flow · signed', f.valid ? flowSummary(r) : 'Unresolved', '') +
      '<select aria-label="Portal" id="portal">' +
      f.result
        .map((v) => '<option ' + (v.k === s.portal ? 'selected' : '') + '>' + v.k + '</option>')
        .join('') +
      '</select>' +
      row(name(p.u) + ' → ' + name(p.v), (p.forward * 1000).toFixed(2) + ' L/s') +
      row('Reverse', (p.reverse * 1000).toFixed(2) + ' L/s') +
      row('Mean Δp', p.dp.toFixed(4) + ' Pa') +
      row('Net normal speed', ((p.forward - p.reverse) / p.area).toFixed(3) + ' m/s') +
      row('Max mass residual', f.residual.toExponential(1) + ' kg/s') +
      h('Synthetic weather') +
      slider('temp', 'Outside', 10, 35, 1, ' °C') +
      slider('wind', 'Wind speed', 0, 6, 0.5, ' m/s') +
      slider('bearing', 'From front, toward left', 0, 360, 15, '°') +
      slider('window', 'Window opening', 0, 0.8, 0.05, '%', 100) +
      note(
        'Indoors 24 °C. Pressure network with 12 strips per opening. Room colour shows outdoor supply per hour. Flow signs follow the zone order in the probe register. These are hypothetical conditions. Weather reports lack verified wind at this site.',
      ) +
      link('weather') +
      h('Outdoor supply') +
      rooms
        .filter((b) => b[0] === s.levelId)
        .map((b) => row(b[2], f.ach[b[1]].toFixed(2) + ' ACH'))
        .join('')
  }
  if (s.mode === 3) {
    out +=
      metric('Level above background', a.margin.toFixed(1), 'dB') +
      row('Direct path', a.d.toFixed(2) + ' m') +
      row('Arrival at 343 m/s', ((1000 * a.d) / 343).toFixed(1) + ' ms') +
      row('Ground partitions', String(a.barriers)) +
      note('Click the plan to move receiver R. Source S is downstairs.') +
      options('masker', ['Dining test', 'Rear call test', 'Front entrance test']) +
      options('band', ['125 Hz', '250 Hz', '500 Hz', '1 kHz', '2 kHz', '4 kHz']) +
      note('Band selection loads an illustrative wall loss. Set levels within that same band.') +
      slider('level', 'Source at 1 m', 35, 100, 1, ' dB') +
      slider('bg', 'Background', 20, 85, 1, ' dB') +
      slider('loss', 'Loss per wall', 0, 35, 1, ' dB') +
      slider('ear', 'Receiver height', 0.5, 1.9, 0.1, ' m') +
      h('Reported disruptions') +
      note(
        'Front lock, window work, the 11 o’clock strike and a later call belong to different intervals. No recording establishes their levels. Traffic is hypothetical.',
      ) +
      note(
        'Single-band direct spreading, fixed 20 dB upper floor penalty. Ground partitions projected in plan. Reflections, flanking and structure-borne sound unresolved. Margin cannot establish perception.',
      ) +
      link('timeline')
  }
  if (s.mode === 4)
    out +=
      options('levelId', ['Andrew · sitting room', 'Abby · guest room']) +
      note(
        s.levelId
          ? 'Reported discovery on the guest-room floor.'
          : 'Reported discovery on the sitting-room sofa.',
      ) +
      row('Classification', 'Homicide') +
      row('Region', 'Head') +
      row('Reported mechanism', 'Sharp force') +
      row('Proposed class', 'Axe or hatchet') +
      row('Specific implement', 'Unestablished') +
      row('Historical force', 'Unknown') +
      note(
        'The account lists two axes and two hatchets. Recovery does not establish use. No defensible swing, peak load or impulse follows from the discovery pose.',
      ) +
      link('medical') +
      link('tools') +
      h('Isolated test surrogate') +
      metric('Synthetic mean net force', dimension(s).toFixed(1), 'N') +
      slider('imp', 'Momentum change', 0, 2, 0.1, ' N s') +
      slider('duration', 'Contact time', 1, 100, 1, ' ms') +
      note('Impulse divided by duration. No connection to either injury.') +
      h('Instrument CSV') +
      note(
        'Use calibrated ms,N columns with pre-contact baseline and contact starting at zero. The last row ends contact. Re-import after changing settings.',
      ) +
      '<label>Sensor limit ± N<input id="limit" type="number" min="1" value="500"></label><input id="trace" type="file" accept=".csv"><div id="traceout"></div>'
  if (s.mode === 5)
    out +=
      h(people[s.person] + ' · ' + clock(s.time)) +
      note(active(s.person)?.[4] || 'No location supported for this interval.') +
      claims
        .filter((c) => c[0] === s.person)
        .map(
          (c) =>
            '<button data-act="time=' + c[1] + '">' + clock(c[1]) + ' · ' + name(c[3]) + '</button>',
        )
        .join('') +
      note(
        'Select a window to locate the reported room. Times are navigation bins, not precise sightings.',
      ) +
      note(
        'Lizzie Borden was acquitted. Neither presence nor responsibility is inferred here. Select a person and move the historical clock to inspect their accounts.',
      ) +
      ([0, 1, 3].includes(s.person)
        ? button('personRoute', 'Test a route for ' + people[s.person])
        : '') +
      h('Survey controls') +
      row('Ground clear height', '2.6924 m') +
      row('Upper height', '2.5400 m') +
      row('Sofa', '2.159 × 0.6858 m') +
      note(
        'Horizontal dimensions approximate the illustrated plans. Insufficient independent control points for registration. The attic, cellar and site are assumed shells.',
      ) +
      h('Documents') +
      (Object.keys(refs) as Ref[]).map(link).join('')
  return out
}
function section(r: Result) {
  const t = r.rays.rays[27],
    o = r.rays.origin
  return (
    '<svg class="plot" viewBox="0 0 250 92"><path d="M5 71H218 M20 71V40H5 M46 71V' +
    (71 - s.gap * 58) +
    'h46V71 M46 ' +
    (71 - s.gap * 58) +
    'V35H92V' +
    (71 - s.gap * 58) +
    ' M146 71V9" fill="none" stroke="#777"/><path stroke="#111" stroke-width="2" d="M' +
    o.x * 30 +
    ' ' +
    (71 - o.z * 58) +
    'L' +
    t.end.x * 30 +
    ' ' +
    (71 - t.end.z * 58) +
    '"/><text x="5" y="88">Target</text><text x="49" y="30">Bed</text><text x="193" y="88">Stair</text></svg>'
  )
}
function history() {
  const cl = active(s.person)
  $('people').innerHTML = people
    .map(
      (n, i) =>
        '<button class="person ' +
        (s.person === i ? 'on' : '') +
        '" data-act="person=' +
        i +
        '"><span>' +
        n +
        '</span><i>' +
        name(active(i)?.[3] || '—') +
        '</i></button>',
    )
    .join('')
  $('account').innerHTML =
    h(people[s.person]) +
    note(cl ? cl[4] : 'No location assigned in this interval.') +
    (cl ? link(cl[5]) : '')
  $('timeline').innerHTML =
    '<div class="clock">' +
    button('play', tick ? 'Pause' : 'Play', tick ? 'pause' : 'play') +
    '<b>' +
    clock(s.time) +
    '</b><span>Local time</span></div><div class="track"><div class="bands">' +
    claims
      .filter((c) => c[0] === s.person)
      .map((c) => '<i style="left:' + c[1] / 2.85 + '%;width:' + (c[2] - c[1]) / 2.85 + '%"></i>')
      .join('') +
    '</div><input aria-label="Historical clock" id="time" type="range" min="0" max="284" value="' +
    s.time +
    '"><div class="ticks">' +
    [0, 60, 120, 180, 240, 285]
      .map((m) => '<span style="left:' + m / 2.85 + '%">' + clock(m) + '</span>')
      .join('') +
    '</div></div><div class="timecopy">Account windows<br>Approximate, independent of tests</div>'
  icons()
}
function refresh(keep = '') {
  const right = $('right'),
    scroll = right.scrollTop
  if (s.levelId > 1) s.compare = false
  if ((s.mode === 1 && s.levelId !== 0) || s.mode > 3) s.compare = false
  if (s.compare) s.door = 1
  const items = [s, ...(s.compare ? [{ ...s, door: 0 }] : [])]
  runs = items.map((v) => [v, study(v)])
  $('left').innerHTML =
    h('Studies') +
    '<nav>' +
    modes.map((v, i) => button('mode=' + i, v, names[i], i === s.mode)).join('') +
    '</nav>' +
    h('People') +
    '<div id="people"></div><div id="account"></div>'
  $('tools').innerHTML =
    options('levelId', levelNames) +
    radio('view', s.levelId === 3 ? ['3D', 'Plan', 'Explode'] : ['3D', 'Plan']) +
    '<div class="space"></div>' +
    button('measure', 'Measure model', 'ruler', s.measure) +
    button('labels', 'Room labels', 'tags', s.labels) +
    (([0, 2, 3].includes(s.mode) || (s.mode === 1 && !s.levelId)) && s.levelId < 2
      ? button('compare', 'Compare', 'columns-2', s.compare)
      : '')
  $('badges').innerHTML = s.compare
    ? '<span>A &nbsp; / &nbsp; Open</span><span>B &nbsp; / &nbsp; Closed</span>'
    : '<span>Fig. 0' + (s.mode + 1) + ' &nbsp; / &nbsp; ' + modes[s.mode] + '</span>'
  $('badges').className = s.compare ? 'split' : ''
  $('legend').innerHTML =
    s.levelId > 1
      ? 'Assumed envelope'
      : s.measure
        ? 'Pick two floor points · model metres'
        : s.mode === 0 && !s.field
          ? '<i class="swatch"></i> Reachable &nbsp; ━ Shortest path'
          : s.mode === 1
            ? '<i class="swatch"></i> Clear &nbsp; <i class="swatch red"></i> Blocked'
            : s.mode < 4
              ? '<i class="gradient"></i>' +
                [
                  s.field === 1 ? '0 – 15%+ per cell' : '0 – 1+ s per cell',
                  '',
                  '0 – 10+ ACH',
                  '−30 to +30 dB',
                ][s.mode]
              : 'Schematic geometry'
  $('caption').innerHTML =
    '<span>Model scale only &nbsp; · &nbsp; ' +
    (s.view === 1 ? 'Drag to pan' : 'Drag to orbit') +
    '</span>' +
    (s.view === 0 && s.levelId < 2 ? slider('cut', 'Cut', 0.35, 2.7, 0.05, ' m') : '')
  right.innerHTML =
    (([0, 2, 3].includes(s.mode) || (s.mode === 1 && !s.levelId)) && s.levelId < 2 && !s.compare
      ? h('Dining door') + radio('door', ['Closed', 'Open'])
      : '') + panel(runs[0][1])
  right.scrollTop = scroll
  history()
  if (viewer) viewer.render(runs)
  else fallback()
  if (keep)
    document.querySelector<HTMLElement>('[data-key="' + keep + '"]')?.focus({ preventScroll: true })
}
function fallback() {
  const paths = data.solids
    .filter((b) => b[0] === s.levelId && Number(b[4]) < 1 && b[1] !== 'Floor')
    .map((b) => '<rect x="' + b[2] + '" y="' + b[3] + '" width="' + b[5] + '" height="' + b[6] + '"/>')
  $('labels').innerHTML =
    '<svg width="100%" height="100%" viewBox="-1 -1 10.4 16.4"><g transform="translate(0 14.4) scale(1 -1)" fill="#888">' +
    paths.join('') +
    '</g></svg>'
}
function set(key: keyof State, val: number) {
  if (key === 'levelId' && val !== s.levelId) {
    s.detail = false
    s.view = 0
    if (s.mode === 0 || val > 1) s.mode = 5
  }
  if (key === 'mode') {
    s.levelId = val === 1 ? 1 : 0
    s.view = 0
    s.detail = false
    $('right').scrollTop = 0
    s.measure = false
    viewer?.home()
  }
  Object.assign(s, { [key]: val })
  if (key === 'route' && val >= 3) s.person = [0, 1, 3][val - 3]
  if (key === 'band') s.loss = [6, 9, 12, 15, 18, 21][val]
  if (key === 'masker')
    s.source = (
      [
        [1.5, 5.6],
        [2.4, 12],
        [6, 1],
      ] as [number, number][]
    )[val]
  if (key === 'person' || key === 'time') {
    s.mode = 5
    s.detail = false
    s.view = 0
    const l = rooms.find((b) => b[1] === active(s.person)?.[3])
    s.levelId = l?.[0] ?? 0
  }
  refresh(key)
}
function stop() {
  clearInterval(tick)
  tick = 0
}
document.addEventListener('change', (e) => {
  const a = e.target as HTMLInputElement
  if (a.id === 'restore') return
  if (a.id === 'trace') {
    const f = a.files?.[0]
    if (!f) return
    const out = $('traceout'),
      limit = +$<HTMLInputElement>('limit').value,
      reference = s.imp
    f.text()
      .then((csv) => {
        const result = traceCSV(csv, limit)
        out.innerHTML =
          row('Impulse', result.impulse.toFixed(4) + ' N s') +
          row('Difference vs Δp', (result.impulse - reference).toFixed(4) + ' N s') +
          row('Duration', result.duration + ' ms') +
          row('Baseline', result.base.toFixed(2) + ' N') +
          chart(result.series.map(Math.abs), 0, 'Magnitude by sample · N')
      })
      .catch((err) => (out.textContent = String(err)))
    return
  }
  if (a.id === 'portal') {
    s.portal = a.value
    refresh()
    return
  }
  if (a.id === 'time') {
    s.time = +a.value
    if (s.mode === 5) set('person', s.person)
    else refresh()
    return
  }
  if (a.dataset.key) set(a.dataset.key as keyof State, +a.value)
})
document.addEventListener('input', (e) => {
  const a = e.target as HTMLInputElement
  if (a.id === 'time') document.querySelector('.clock b')!.textContent = clock(+a.value)
  else if (a.type === 'range') a.parentElement!.querySelector('b')!.textContent = a.value
})
document.addEventListener('click', (e) => {
  const act = (e.target as HTMLElement).closest('button')?.dataset.act
  if (!act) return
  if (act.includes('=')) {
    const [k, v] = act.split('=')
    set(k as keyof State, +v)
    return
  }
  if (act === 'play') {
    if (tick) stop()
    else
      tick = window.setInterval(() => {
        s.time = (s.time + 1) % 285
        if (s.mode === 5) set('person', s.person)
        else history()
      }, 500)
    history()
    return
  }
  if (act === 'personRoute') {
    s.route = 3 + [0, 1, 3].indexOf(s.person)
    s.field = 1
    set('mode', 0)
    return
  }
  if (act === 'export') {
    exportMenu()
    return
  }
  if (act === 'reset') {
    stop()
    s = initial()
    viewer?.home()
  }
  if (act === 'home') {
    viewer?.home()
    return
  }
  if (act === 'in' || act === 'out') {
    viewer?.scale(act === 'in' ? 1.2 : 1 / 1.2)
    return
  }
  if (act === 'measure' && s.measure) viewer?.home()
  if (act === 'measure' || act === 'labels' || act === 'compare') s[act] = !s[act]
  refresh()
})
function save(name: string, body: string, type = 'text/plain') {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([body], { type }))
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 2000)
}
function exportMenu() {
  stop()
  history()
  const d = $<HTMLDialogElement>('dialog')
  d.innerHTML =
    '<form method="dialog"><button>Close</button></form><h2>Run ledger</h2>' +
    note('Birds 2.0 · Schematic study · Seed ' + s.seed) +
    note('Test inputs and synthetic fields only. Historical positions and force remain unknown.') +
    '<button id="json">Save run JSON</button><button id="csv">Probe CSV</button><button id="image">Scene PNG</button><label>Restore saved run<input type="file" id="restore" accept=".json"></label><p id="message"></p>'
  d.showModal()
  $('json').onclick = () =>
    save(
      'Birds-run.json',
      JSON.stringify(
        {
          revision: 2,
          inputs: s,
          refs,
          claims,
          geometry: data,
          caseForce: null,
          scenarios: runs.map(([v, r]) => ({
            door: v.door,
            flow: r.flow,
            route: r.path.route,
            area: r.path.curve,
            accepted: r.path.accepted,
            rays: r.rays,
            acoustic: r.acoustic,
          })),
        },
        null,
        2,
      ),
      'application/json',
    )
  $('csv').onclick = () =>
    save(
      'Birds-probes.csv',
      'synthetic,door,probe,pressure_Pa,forward_L_s,reverse_L_s,residual_kg_s,margin_dB,visible_percent,route_m\n' +
        runs
          .flatMap(([v, r]) =>
            r.flow.result.map((f) =>
              [
                true,
                v.door,
                f.k,
                f.dp,
                f.forward * 1000,
                f.reverse * 1000,
                r.flow.residual,
                r.acoustic.margin,
                r.rays.percent,
                r.path.length,
              ].join(','),
            ),
          )
          .join('\n'),
      'text/csv',
    )
  $('image').onclick = async () => {
    try {
      await new FontFace('Verify', 'local("Times New Roman")').load()
    } catch {
      $('message').textContent = 'Image export needs Times New Roman installed locally.'
      return
    }
    const src = $<HTMLCanvasElement>('world'),
      c = document.createElement('canvas')
    c.width = src.width
    c.height = src.height + 80
    const ctx = c.getContext('2d')!
    ctx.fillStyle = '#fafafa'
    ctx.fillRect(0, 0, c.width, c.height)
    ctx.drawImage(src, 0, 0)
    ctx.fillStyle = '#111'
    ctx.font = '20px "Times New Roman"'
    ctx.fillText(
      'Birds · ' + modes[s.mode] + ' · ' + levelNames[s.levelId] + ' · Schematic / synthetic',
      12,
      c.height - 48,
      c.width - 24,
    )
    ctx.fillText(
      $('legend').innerText + '   ' + (s.compare ? 'Open / Closed' : s.door ? 'Open' : 'Closed'),
      12,
      c.height - 19,
      c.width - 24,
    )
    const a = document.createElement('a')
    a.href = c.toDataURL()
    a.download = 'Birds.png'
    a.click()
  }
  $<HTMLInputElement>('restore').onchange = async (e) => {
    try {
      const file = (e.target as HTMLInputElement).files![0],
        v = JSON.parse(await file.text())
      if (v.revision !== 2) throw Error()
      const z = initial()
      for (const [k, base] of Object.entries(z)) {
        const x = v.inputs[k]
        if (
          Array.isArray(base)
            ? !Array.isArray(x) || x.length !== 2 || !x.every(Number.isFinite)
            : typeof x !== typeof base ||
              (typeof x === 'number' && (!Number.isFinite(x) || Math.abs(x) > 1e5)) ||
              (typeof x === 'string' && !/^[a-zA-Z0-9 .’]+$/.test(x))
        )
          throw Error()
        Object.assign(z, { [k]: x })
      }
      for (const [k, min, max] of [
        ['wind', 0, 6],
        ['bearing', 0, 360],
        ['temp', 10, 35],
        ['window', 0, 0.8],
        ['door', 0, 1],
        ['eye', 1.2, 1.9],
        ['span', 3, 40],
        ['tread', 1, 16],
        ['gap', 0.08, 0.38],
        ['time', 0, 284],
        ['phase', 0, 100],
        ['speed', 0.5, 2],
        ['cut', 0.35, 2.7],
      ] as const) {
        if (z[k] < min || z[k] > max) throw Error()
      }
      if (
        !modes[z.mode] ||
        !levelNames[z.levelId] ||
        !routes[z.route] ||
        !people[z.person] ||
        !study(z).channel ||
        z.duration <= 0 ||
        z.speed <= 0
      )
        throw Error()
      s = z
      selected = 'Restored probe'
      refresh()
      d.close()
    } catch {
      $('message').textContent = 'Invalid or incompatible run.'
    }
  }
}
refresh()
Object.assign(window, {
  birds: {
    get state() {
      return s
    },
    get results() {
      return runs
    },
    set,
    rotate: viewer?.rotate,
  },
})
