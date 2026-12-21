import test from 'node:test'
import assert from 'node:assert/strict'
import { air, defaults as s, sight, ports, rooms, movement, sound, sumDb, solids } from '../src/solve.ts'
const close = (x, y, t = 1e-6) => assert.ok(Math.abs(x - y) < t, x + ' vs ' + y)
test('room IDs, portal references, openings and solid dimensions', () => {
  const ids = new Set(rooms.map((r) => r[1]))
  assert.equal(ids.size, 18)
  assert.equal(new Set(ports.map((p) => p[1])).size, ports.length)
  for (const [, key, u, v, , , l, r, z, h] of ports) {
    assert.ok(ids.has(u) && (ids.has(v) || v === 'out'), key)
    assert.ok(l < r && z < h)
  }
  for (const [, , , , , w, d, h] of solids) assert.ok(Math.min(w, d, h) > 0)
  assert.ok(ports.filter((p) => p[1].startsWith('Locked')).length === 2)
})
test('pressure balance, calm equilibrium, two-way exchange and strip refinement', () => {
  const calm = air({ ...s, wind: 0, temp: 24 })
  assert.equal(calm.residual, 0)
  assert.ok(calm.result.every((p) => p.forward === 0 && p.reverse === 0))
  for (const temp of [18, 24, 30])
    for (const wind of [0, 2, 5])
      for (const bearing of [0, 90, 180, 270]) {
        const r = air({ ...s, temp, wind, bearing })
        assert.ok(r.valid, r.residual)
        close(
          r.result.filter((p) => p.v === 'out').reduce((a, p) => a + p.forward - p.reverse, 0),
          0,
          2e-5,
        )
      }
  const fine = air(s, 48)
  assert.ok(fine.result.some((p) => p.forward && p.reverse))
  close(air(s).ach.sit, fine.ach.sit, 0.05)
})
test('dining closure detours through kitchen and retains a feasible route', () => {
  const run = (door, dx = 0.1) => movement({ ...s, door }, [1, 6], [6, 6], dx)
  const a = run(1),
    b = run(0)
  close(a.length, 5.2)
  close(b.length, 12.6)
  assert.ok(b.route.some((p) => p[1] > 9.1))
  assert.ok(a.accepted > b.accepted && b.accepted > 0)
  close(
    a.count.reduce((a, b) => a + b),
    a.accepted,
  )
  close(b.dwell.reduce((a, b) => a + b) / b.accepted, s.span)
  assert.deepEqual(run(0).count, b.count)
  close(run(0, 0.05).length, b.length, 0.35)
  assert.equal(movement({ ...s, span: 2 }, [1, 6], [6, 6]).accepted, 0)
})
test('stair experiment has a bounded sight window and a variable obstruction', () => {
  assert.equal(sight({ ...s, tread: 6 }).hits, 0)
  assert.ok(sight(s).hits > 0)
  assert.equal(sight({ ...s, tread: 14 }).hits, 0)
  assert.ok(sight({ ...s, gap: 0.08 }).hits < sight(s).hits)
})
test('free field doubling and independent sources', () => {
  close(sound(72, 2, 0) - sound(72, 1, 0), -6.0206, 0.0001)
  close(sumDb(60, 60), 63.0103, 0.0001)
})
import { traceCSV } from '../src/solve.ts'
test('baseline removal and trapezoidal instrument integration, clipping refusal', () => {
  const fixture = 'ms,N\n-2,1\n-1,1\n0,1\n10,101\n20,1'
  close(traceCSV(fixture, 120).impulse, 1)
  assert.throws(() => traceCSV(fixture, 101))
  assert.throws(() => traceCSV('ms,N\n0,0\n1,2', 10))
})
test('dining door blocks ground samples while the stair study is unchanged', () => {
  assert.ok(sight(s, true).hits > 0)
  assert.equal(sight({ ...s, door: 0 }, true).hits, 0)
  assert.equal(sight({ ...s, door: 0 }).hits, sight(s).hits)
})
