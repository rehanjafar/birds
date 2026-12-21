import { rooms as r, states, type Key } from './record.ts'
import type { Frame } from './viewer'
import { footprint, type Pt } from './analysis.ts'

// A readable orthographic drawing for browsers without a WebGL2 context.
export function planViewer(canvas: HTMLCanvasElement, labels: HTMLElement) {
  const c = canvas.getContext('2d')!
  let w = 1,
    h = 1,
    k = 1,
    cx = 0,
    cy = 0
  const project = (x: number, _y: number, z: number) => [cx + k * z, cy - k * x]
  const nodes = [0, 1].map(() => {
    const e = document.createElement('button')
    e.className = 'point'
    e.setAttribute('aria-label', 'Move viewpoint')
    labels.append(e)
    return e
  })
  function draw(v: Frame) {
    canvas.width = canvas.clientWidth
    canvas.height = canvas.clientHeight
    w = canvas.width / (v.compare ? 2 : 1)
    h = canvas.height
    k = Math.min(w / 9.8, h / 8) * v.zoom
    cx = w / 2 + v.panX
    cy = h / 2 + (r.width * k) / 2 + v.panY
    nodes[1].hidden = !v.compare
    for (let i = 0; i < (v.compare ? 2 : 1); i++) {
      const state = v.compare ? (i ? 'closed' : 'open') : v.state,
        color = states[state].color
      c.save()
      c.beginPath()
      c.rect(w * i, 0, w, h)
      c.clip()
      c.translate(cx + w * i, cy)
      c.scale(k, k)
      c.fillStyle = '#e5dcca'
      c.fillRect(r.north, -r.width, r.depth - r.north, r.width)
      c.strokeStyle = '#4e554d'
      c.lineWidth = 0.09
      c.strokeRect(r.north, -r.width, r.depth - r.north, r.width)
      c.beginPath()
      c.moveTo(0, 0)
      c.lineTo(0, -r.left)
      c.moveTo(0, -r.width)
      c.lineTo(0, -r.right)
      c.stroke()
      c.strokeStyle = color
      c.beginPath()
      c.moveTo(0, -r.left)
      c.lineTo(state === 'open' ? r.left - r.right : 0, state === 'open' ? -r.left : -r.right)
      c.stroke()
      if (v.layers.furniture) {
        c.fillStyle = '#537471'
        c.fillRect(0.12, -3.79, 0.68, 2.16)
        c.fillStyle = '#92694d'
        c.beginPath()
        c.ellipse(-2.02, -2.84, 0.67, 1.05, 0, 0, Math.PI * 2)
        c.fill()
        c.beginPath()
        c.arc(1.92, -2.7, 0.49, 0, Math.PI * 2)
        c.fill()
      }
      if (v.layers.fan) {
        const polygon: Pt[] = [
          [v.x, -r.setback],
          [r.right, 0],
          ...footprint(v.x, state).filter((p) => p[1] > 0),
          [r.left, 0],
        ]
        c.fillStyle = color + '66'
        c.lineWidth = 0.016
        c.beginPath()
        polygon.forEach(([x, z]) => c.lineTo(z, -x))
        c.closePath()
        c.fill()
        c.stroke()
      }
      c.restore()
      if (v.layers.labels) {
        c.font = '12px Inter'
        c.textAlign = 'center'
        c.fillStyle = '#232a29'
        c.fillText('Dining room', cx + i * w - 1.98 * k, cy - 1.2 * k)
        c.fillText('Sitting room', cx + i * w + 2.15 * k, cy - 1.2 * k)
      }
      const [x, y] = project(v.x, 0, -r.setback)
      nodes[i].style.cssText = 'left:' + (x + i * w) + 'px;top:' + y + 'px;color:' + color
      nodes[i].hidden = !v.layers.fan
    }
  }
  return { project, draw, pick: (): Key => 'plan' }
}
