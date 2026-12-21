import { air, defaults, movement, noise, rooms, sight, type Input, type Point } from './solve.ts'
export const modes = ['Movement', 'Sightlines', 'Airflow', 'Acoustics', 'Mechanics', 'Evidence']
export const initial = () => ({
  ...defaults,
  mode: 0,
  levelId: 0,
  view: 0,
  compare: false,
  labels: true,
  cut: 1.18,
  person: 0,
  time: 232,
  field: 0,
  route: 0,
  probe: [6, 6] as Point,
  source: [1.5, 5.6] as Point,
  portal: 'Dining',
  band: 2,
  position: 5.6,
  masker: 0,
  measure: false,
  focus: 'din',
  detail: false,
})
export type State = ReturnType<typeof initial>
export const routes: [string, Point, Point][] = [
  ['Dining to sitting', [1, 6], [6, 6]],
  ['Entry to kitchen', [6.2, 1], [6, 11]],
  ['Parlour to dining', [2, 1.6], [1, 6]],
  ['Sullivan · sitting to dining', [6, 6], [1, 6]],
  ['Andrew · entrance to dining', [6.2, 1], [1, 6]],
  ['Lizzie · dining to kitchen', [1, 6], [6, 11]],
]
export const levelNames = ['Ground floor', 'Upper floor', 'Attic shell', 'House & site', 'Cellar shell']
const cache = new Map<string, ReturnType<typeof movement>>()
export function study(s: State) {
  const [, a, b] = routes[s.route]
  const key = [s.route, s.phase, s.span, s.speed, s.seed, s.door].join('/')
  if (!cache.has(key)) {
    if (cache.size >= 8) cache.clear()
    cache.set(key, movement(s, a, b))
  }
  const path = cache.get(key)!
  const flow = air(s)
  const rays = sight(s, s.levelId === 0, s.position)
  const channel = flow.result.find((p) => p.k === s.portal)!
  const acoustic = noise(s, s.levelId, s.source, ...s.probe)
  return { path, flow, rays, channel, acoustic }
}
export type Result = ReturnType<typeof study>
export const fields = ['Reachable area', 'Sample density', 'Mean dwell']
export const dimension = (s: Input) => (s.imp * 1000) / s.duration
export const roomsOf = (l: number) => rooms.filter((r) => r[0] === l)
