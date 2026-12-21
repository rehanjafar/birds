import {
  createElement,
  Layers,
  BookOpen,
  ChartNoAxesCombined,
  HelpCircle,
  Download,
  ChevronDown,
  ChevronRight,
  PanelLeft,
  Box,
  Scan,
  Columns2,
  Maximize,
  Minimize,
  Minus,
  Plus,
  RotateCcw,
  Focus,
  Eye,
  EyeOff,
  Sofa,
  ScanEye,
  Tags,
  Grid2X2,
  Play,
  Pause,
  Captions,
  X,
  ArrowUpRight,
  Camera,
  FileJson,
  Table2,
  Info,
  MapPin,
  MoveHorizontal,
  SlidersHorizontal,
  Mouse,
  Move,
  Expand,
  ExternalLink,
  Rotate3D,
  ChevronLeft,
} from 'lucide'
import { chapters, sources, states, type Key } from './record.ts'

const icons = {
  Layers,
  BookOpen,
  ChartNoAxesCombined,
  HelpCircle,
  Download,
  ChevronDown,
  ChevronRight,
  PanelLeft,
  Box,
  Scan,
  Columns2,
  Maximize,
  Minimize,
  Minus,
  Plus,
  RotateCcw,
  Focus,
  Eye,
  EyeOff,
  Sofa,
  ScanEye,
  Tags,
  Grid2X2,
  Play,
  Pause,
  Captions,
  X,
  ArrowUpRight,
  Camera,
  FileJson,
  Table2,
  Info,
  MapPin,
  MoveHorizontal,
  SlidersHorizontal,
  Mouse,
  Move,
  Expand,
  ExternalLink,
  Rotate3D,
  ChevronLeft,
}
export type Icon = keyof typeof icons
export const icon = (name: Icon, size = 17) =>
  createElement(icons[name], {
    width: String(size),
    height: String(size),
    'stroke-width': '1.7',
    'aria-hidden': 'true',
  }).outerHTML
function button(id: string, name: Icon, title: string, label = '', size = 17) {
  return (
    '<button id="' +
    id +
    '" title="' +
    title +
    '" aria-label="' +
    title +
    '">' +
    icon(name, size) +
    label +
    '</button>'
  )
}
const layers = {
  fan: ['ScanEye', 'Sightlines'],
  furniture: ['Sofa', 'Furniture'],
  labels: ['Tags', 'Room labels'],
  grid: ['Grid2X2', 'Grid'],
} as const
const logo =
  '<svg width="33" height="31" viewBox="0 0 40 36" aria-hidden="true"><path fill="#123633" d="M0 4 17 9 27 25 14 20Z M3 29 14 21 25 26Z"/><path fill="#158278" d="M17 7 23 0 28 23Z M26 8 35 7 40 11 34 10 29 23Z"/></svg>'
const door = (a: boolean) =>
  '<svg viewBox="0 0 36 36" width="32" height="32" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linejoin="round"><path d="M4 30h28M8 30V6h19v24"/><path fill="currentColor" fill-opacity=".13" d="' +
  (a ? 'M11 6 22 2v31l-11-3Z' : 'M11 9h13v21H11Z') +
  '"/><circle cx="' +
  (a ? 19 : 21) +
  '" cy="19" r="1.1" fill="currentColor" stroke="none"/></svg>'
const cards = Object.values(states)
  .map(
    (s) =>
      '<button class="card ' +
      s.source +
      '" data-state="' +
      s.source +
      '"><i>' +
      s.id +
      '</i><span><b>' +
      s.name +
      '</b><small>' +
      sources[s.source].title +
      '</small></span>' +
      door(s.id === 'A') +
      '</button>',
  )
  .join('')
const entries = Object.entries(sources)
  .map(
    ([k, s]) =>
      '<button class="source" data-source="' +
      k +
      '"><span><b>' +
      s.title +
      '</b><small>' +
      s.kind +
      '</small></span>' +
      icon('ChevronRight', 15) +
      '</button>',
  )
  .join('')
const layerRows = Object.entries(layers)
  .map(
    ([k, [i, name]]) =>
      '<button data-layer="' +
      k +
      '">' +
      icon(i, 17) +
      name +
      '<span>' +
      icon('Eye', 16) +
      '</span></button>',
  )
  .join('')
const chapterButtons = chapters
  .map((c, i) => '<button data-index="' + i + '"><i></i><span>' + c.label + '</span></button>')
  .join('')
const modeButtons = [
  ['orbit', 'Box', '3D view'],
  ['plan', 'Scan', 'Floor plan'],
  ['compare', 'Columns2', 'Compare'],
]
  .map(
    ([key, i, title]) => '<button data-mode="' + key + '">' + icon(i as Icon, 16) + title + '</button>',
  )
  .join('')
export const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T
export function mount() {
  $('app').innerHTML = `
 <header>
  <div class="brand">${logo}Birds</div>
  <nav aria-label="Workspace">
   ${button('scene', 'Box', 'Scene', '<span>Scene</span>')}
   ${button('evidence', 'BookOpen', 'Evidence', '<span>Evidence</span>')}
   ${button('analysis', 'ChartNoAxesCombined', 'Analysis', '<span>Analysis</span>')}
  </nav>
  <div class="tools">
   ${button('help', 'HelpCircle', 'Help and shortcuts', '', 19)}
   <button id="export" aria-expanded="false">${icon('Download', 16)}<span>Export</span>${icon('ChevronDown', 14)}</button>
   <div id="menu" hidden>
    ${button('png', 'Camera', 'Save scene as PNG', 'Scene image · PNG')}
    ${button('json', 'FileJson', 'Save model parameters and sources', 'Model & sources · JSON')}
    ${button('csv', 'Table2', 'Save sensitivity sweep', 'Sensitivity · CSV')}
   </div>
  </div>
 </header>
 <div id="workspace">
 <aside id="sidebar">
  <div class="case"><div class="eyebrow"><i></i>Unsolved case</div>
   <h1>Borden House</h1><div class="meta">Fall River, MA <span>·</span> August 4, 1892</div>
   ${button('collapse', 'PanelLeft', 'Hide sidebar')}
  </div>
  <div id="scroll">
   <section id="scenario">
    <div class="heading"><h2>Hypotheses</h2>${button('explain', 'Info', 'About these hypotheses', '', 16)}</div>
    ${cards}
   </section>
   <section id="layers"><div class="heading"><h2>Scene layers</h2>${button('allLayers', 'Layers', 'Toggle all layers', '', 16)}</div>${layerRows}</section>
   <section id="coverage">
    <div class="heading"><h2>Visual coverage</h2>${button('details', 'ArrowUpRight', 'Explore coverage analysis')}</div>
    <div class="readout"><strong id="percent"></strong><canvas id="spark" width="280" height="100" aria-label="Coverage across viewpoints"></canvas></div>
    <small>of sitting room footprint · model only</small>
    <label for="point">Viewpoint <span id="position"></span></label>
    <input type="range" id="point" min="0" max="1000" aria-label="Viewpoint along dining room">
   </section>
   <section id="records" hidden><h2>Evidence register</h2><p>Select an item to inspect its role in the model.</p>${entries}</section>
   <section id="method" hidden><h2>Doorway visibility</h2>
    <p>What fraction of the sitting room footprint falls inside the view through this door?</p>
    <div class="pair"><b>A · Open <span id="pctA"></span></b><b>B · Closed <span>0%</span></b></div>
    <canvas id="plot" width="540" height="280" aria-label="Sensitivity of coverage to horizontal viewpoint"></canvas>
    <small>West to east · Sample position</small>
    <h3>How to read the fan</h3><p>Drag the dot across the dining room. Two rays pass through the jambs. We clip the wedge to the rectangular sitting room and divide its area by the full footprint.</p>
    <p>Distance to the wall stays fixed at <b>1.81 drawing units</b>. Furniture, depth of trim and eye height are excluded. This measures a horizontal opening, not a person’s view or likelihood.</p>
    <button class="text" data-source="plan">Inspect the drawing ${icon('ArrowUpRight')}</button>
   </section>
  </div>
 </aside>
 <main id="stage" aria-label="Interactive reconstruction">
  <div id="mobileCase" hidden><b>Borden House</b><small id="mobileValue"></small></div><div id="grid"></div><canvas id="world" tabindex="0" aria-label="Room model. Drag to orbit, shift drag to pan, scroll to zoom."></canvas>
  <div id="annotations"></div>
  <div id="split" hidden><b>A · Door open</b><b>B · Door closed</b></div>
  <div id="modes">${modeButtons}</div>
  ${button('show', 'PanelLeft', 'Show sidebar')}
  <button id="north" title="Orient north up" aria-label="Orient north up"><b>N</b><i></i></button>
  <div id="rail">
   ${button('plus', 'Plus', 'Zoom in')}${button('minus', 'Minus', 'Zoom out')}${button('fit', 'Focus', 'Fit scene')}${button('reset', 'RotateCcw', 'Reset view')}
  </div>
  <div id="legend"><span id="swatch"></span><span id="legendText">Open sightline</span><i></i>Viewpoint</div>
  <div id="scale">Relative scale</div>
  <div id="caption" hidden><b></b><p></p></div>
  <div id="choose" hidden><button data-state="open">A · Open</button><button data-state="closed">B · Closed</button></div>
  <div id="fallback" hidden>3D unavailable · Schematic plan</div>
 </main>
 </div>
 <footer>
  <div class="player">${button('play', 'Play', 'Play guided tour', '', 18)}
   <div><b id="tourTitle">Guided tour</b><span><time id="time">0:00</time> / 1:30</span></div>
  </div>
  <div id="track"><div id="chapters">${chapterButtons}</div><input id="seek" type="range" max="90" value="0" step=".1" aria-label="Tour time in seconds"></div>
  <div class="transport"><button id="speed" title="Playback speed">1×</button>${button('cc', 'Captions', 'Toggle captions', '', 20)}${button('full', 'Maximize', 'Full screen', '', 18)}</div>
 </footer>
 <dialog id="dialog"><div id="paper"></div>${button('close', 'X', 'Close')}</dialog>
 <div id="toast" role="status" hidden></div>
 `
}
export function sourcePaper(k: Key) {
  const s = sources[k]
  return `<div class="eyebrow">${s.kind}</div><h2>${s.title}</h2><small>${s.by}</small><p>${s.note}</p>
 <a href="${s.url}" target="_blank" rel="noopener noreferrer">Open source ${icon('ExternalLink', 15)}</a>
 <small class="warning">External case records may contain disturbing material.</small>`
}
export const about = `<div class="eyebrow">Scope of study</div><h2>One door, two moments</h2><p>The August 1892 Borden murders remain historically unresolved. This study examines a doorway between two first-floor rooms. Sullivan remembered it open. Russell described it closed later. The two accounts can coexist.</p><p>The plan is an approximate redraw. Door angles, furnishings, wall heights and the sample point are modelling choices. The result cannot establish who was present.</p><button class="text" data-source="status">Read case history ${icon('ChevronRight')}</button>`
export const help = `<div class="eyebrow">Workspace controls</div><h2>Explore the scene</h2><p>Drag to orbit. Shift-drag or right-drag to pan. Scroll or pinch to zoom. Drag the teal point to test another viewpoint. Select a surface to see its source.</p><p>In Compare, both views share the same camera. On narrow screens, switch between A and B.</p><dl>${[
  ['Space', 'Play or pause tour'],
  ['← / →', 'Previous or next chapter'],
  ['1 / 2 / 3', '3D, plan or comparison'],
  ['A / B', 'Select door position'],
  ['+ / −', 'Zoom in or out'],
  ['R', 'Reset view'],
  ['C', 'Toggle captions'],
]
  .map(([k, v]) => '<div><dt>' + k + '</dt><dd>' + v + '</dd></div>')
  .join('')}</dl>`
