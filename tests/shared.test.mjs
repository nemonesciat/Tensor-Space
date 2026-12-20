import test from 'node:test'
import assert from 'node:assert/strict'
import { experiment, initial } from '../src/geometry/shared.ts'
test('the encounter separates after transport and persists under refinement', () => {
  const a = experiment(initial()),
    fine = experiment({ ...initial(), steps: 96 })
  assert.equal(a.rows[2][0].gap, 0)
  assert.ok(a.rows[3][0].gap > 0.03)
  assert.ok(a.rows[12][0].gap > 1.2)
  assert.ok(Math.abs(a.rows[12][0].gap - fine.rows[12][0].gap) < 1e-7)
  assert.equal(a.csv.split('\n').length, 27)
  assert.equal(a.live.read(2.5).length, 2)
})
test('muting an already silent neighbour reproduces the entire experiment', () => {
  const a = experiment({ ...initial(), count: 3, weights: [1, 0, -1] })
  assert.equal(a.live.source, a.ref.source)
  assert.ok(a.rows.flat().every((x) => x.gap === 0))
  assert.ok(a.live.frames.every((f) => f.metric.stamps.length <= 5))
  assert.throws(() => experiment({ ...initial(), count: 6 }))
})
