import test from 'node:test'
import assert from 'node:assert/strict'
import { rooms as r, validate, sources, initial, chapters, sofa } from '../src/record.ts'
import { footprint, coverage, shot, sweep, home } from '../src/analysis.ts'

test('closed state blocks every sample and an empty aperture has no area', () => {
  assert.equal(sweep.length, 121)
  for (const row of sweep) {
    assert.equal(row.closed, 0)
    assert.ok(row.open > 0 && row.open < 100)
    assert.deepEqual(footprint(row.x, 'open', [1, 1]), [])
    for (const [x, z] of footprint(row.x, 'open'))
      assert.ok(x >= 0 && z >= 0 && x <= r.width && z <= r.depth)
  }
})
test('independent raster intersection at the common wall', () => {
  const n = 800
  for (const x of [0.18, initial, 1.1, 1.64, 2.5, 3.85, 4.7]) {
    let hit = 0
    for (let i = 0; i < n; i++) {
      const z = (r.depth * (i + 0.5)) / n
      for (let j = 0; j < n; j++) {
        const target = (r.width * (j + 0.5)) / n
        const intercept = x + ((target - x) * r.setback) / (r.setback + z)
        if (intercept >= r.left && intercept <= r.right) hit++
      }
    }
    assert.ok(Math.abs((hit * 100) / (n * n) - coverage(x, 'open')) < 0.01)
  }
})
test('unclipped trapezoid area matches sweep at default viewpoint', () => {
  const expected = (100 * (r.right - r.left) * (1 + r.depth / (2 * r.setback))) / r.width
  assert.ok(Math.abs(expected - coverage(initial, 'open')) < 1e-10)
  assert.equal(coverage(initial, 'open').toFixed(1), '40.0')
})
test('seek is deterministic on both sides of chapter boundaries', () => {
  for (const [i, c] of chapters.entries()) {
    assert.equal(shot(c.start).chapter, i)
    if (i) assert.equal(shot(c.start - 0.001).chapter, i - 1)
    const a = shot(c.start)
    shot(83)
    assert.deepEqual(a, shot(c.start))
  }
  assert.equal(shot(-40).time, 0)
  assert.equal(shot(105).time, 90)
  assert.equal(shot(56).mode, 'compare')
  assert.equal(shot(65, true).x, initial)
  assert.equal(shot(48, true).yaw, home.yaw)
})
test('release rejects dangling source IDs and misleading scale', () => {
  validate()
  for (const src of Object.values(sources)) assert.equal(new URL(src.url).protocol, 'https:')
  const src = sources.open
  try {
    delete sources.open
    assert.throws(validate, /Missing source/)
    sources.open = src
    r.units = 'meters'
    assert.throws(validate, /Invalid drawing/)
  } finally {
    r.units = 'relative'
    sources.open = src
  }
})
test('sofa model preserves the reported 85:27 proportions', () => {
  assert.equal(sofa.length, 85)
  assert.equal(sofa.depth, 27)
  assert.equal(sofa.span, 59)
})
