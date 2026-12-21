// Source register and authored model. Coordinates are relative drawing units, +x east and +z south.
const archive = 'https://lizzieandrewborden.com/wp-content/uploads/'
export const sources = {
  plan: {
    title: 'First-floor drawing',
    by: 'Barbara De Wyz · Plate 24',
    kind: 'Plan',
    url: 'https://www.stephenhicks.org/wp-content/uploads/2024/07/WigmoreJH_The-Borden-Case.pdf#page=17',
    note: 'Room adjacency, bay, openings and chimney follow the first-floor illustration accompanying The Borden Case. This cropped redraw simplifies the kitchen boundary, closets and trim. Room proportions are approximate.',
  },
  sofa: {
    title: 'Sofa measurements',
    by: 'Trial, vol. I · pp. 114–116',
    kind: 'Survey',
    url: archive + '2024/06/TrialBorden1.pdf#page=92',
    note: 'The survey records an 85 × 27 inch sofa, 59 inches between arms and an 18 inch seat. Its end nearly aligned with the dining doorway. We use these proportions locally. Upholstery, feet and colours are illustrative.',
  },
  open: {
    title: 'Bridget Sullivan',
    by: 'Trial testimony · PDF p. 72',
    kind: 'Testimony',
    url: archive + '2011/12/Bridget-TrialL.pdf#page=72',
    note: 'Sullivan recalled the connecting door as open when asked about going upstairs after work. A models the full aperture. Neither the exact angle nor a viewpoint was recorded here.',
  },
  closed: {
    title: 'Alice Russell',
    by: 'Trial testimony · p. 398',
    kind: 'Testimony',
    url: archive + '2011/12/Russell-TrialL.pdf#page=21',
    note: 'Russell described a shut door after arriving at the house. B models an opaque barrier. Her account concerns a later moment than Sullivan’s. Both recollections could be accurate.',
  },
  dining: {
    title: 'Dining room furnishings',
    by: 'Sullivan · PDF p. 64',
    kind: 'Testimony',
    url: archive + '2011/12/Bridget-TrialL.pdf#page=64',
    note: 'Sullivan describes seating at the dining table. Table shape, chair count and placement are proxies. The furniture layer is deliberately selective.',
  },
  table: {
    title: 'Sitting room furnishings',
    by: 'Dolan · trial p. 941, excerpt',
    kind: 'Transcript excerpt',
    url: 'https://lizzieandrewborden.com/lbforum/viewtopic.php?p=47316',
    note: 'A secondary transcription reports chairs, a central table near the sofa and a table between windows. Only selected forms are shown. Their precise positions are unknown.',
  },
  architecture: {
    title: 'Interior architecture',
    by: 'The Hatchet · House profile',
    kind: 'Commentary',
    url: 'https://lizzieandrewborden.com/hatchetonline/92-second-street-profile-of-the-house-of-murder/',
    note: 'The profile describes two windows, a fireplace, and six doors in the sitting room. Published plans disagree in detail. Trim, colour, flooring and vertical dimensions are artistic conventions.',
  },
  status: {
    title: 'Case history',
    by: 'A&E · 3 September 2026',
    kind: 'Overview',
    url: 'https://www.aetv.com/articles/lizzie-borden',
    note: 'Andrew and Abby Borden were killed on August 4, 1892. Lizzie Borden was acquitted. This retrospective describes the murders as unsolved. We make no claim about current police activity or responsibility.',
  },
}
export type Key = keyof typeof sources
export type Mode = 'orbit' | 'plan' | 'compare'
export type State = 'open' | 'closed'
export const rooms = {
  width: 4.95,
  depth: 3.85,
  north: -3.75,
  left: 0.68,
  right: 1.64,
  setback: 1.81,
  units: 'relative',
} as const
export const sofa = { length: 85, depth: 27, seat: 18, arm: 28, span: 59 }
export const states = {
  open: { name: 'Door open', id: 'A', color: '#00796f', source: 'open' },
  closed: { name: 'Door closed', id: 'B', color: '#ae4729', source: 'closed' },
} as const
export const initial = 0.73
export const minX = 0.18,
  maxX = 4.7
export const chapters = [
  {
    start: 0,
    label: 'Floor plan',
    title: 'Two rooms, one opening',
    text: 'The sitting room and dining room share a doorway. The plan preserves their relationship at relative scale.',
    source: 'plan',
  },
  {
    start: 12,
    label: 'Reconstruction',
    title: 'From drawing to room',
    text: 'The sofa meets the edge of the doorway. Its proportions come from trial measurements. Other furniture is schematic.',
    source: 'sofa',
  },
  {
    start: 26,
    label: 'Sightlines',
    title: 'A sample viewpoint',
    text: 'The shaded fan marks the portion of the sitting room reached through the open doorway. The point is hypothetical.',
    source: 'open',
  },
  {
    start: 41,
    label: 'Comparison',
    title: 'Change only the door',
    text: 'Sullivan recalled an open door. Russell described a closed door later. These observations concern different moments.',
    source: 'closed',
  },
  {
    start: 60,
    label: 'Sensitivity',
    title: 'Move the viewpoint',
    text: 'The point moves parallel to the wall. The curve tracks the share of sitting room area inside the fan, ignoring furniture.',
    source: 'plan',
  },
  {
    start: 77,
    label: 'Findings',
    title: 'What the model can tell us',
    text: 'The door controls the direct view. Without a recorded position and time, this model cannot establish what anyone saw.',
    source: 'status',
  },
] as const
export function validate() {
  const r = rooms
  if (
    r.units !== 'relative' ||
    !(
      0 < r.left &&
      r.left < r.right &&
      r.right < r.width &&
      r.depth > 0 &&
      r.setback > 0 &&
      r.setback < -r.north
    )
  )
    throw Error('Invalid drawing')
  for (const item of [...chapters, ...Object.values(states)])
    if (!Object.hasOwn(sources, item.source)) throw Error('Missing source')
}
