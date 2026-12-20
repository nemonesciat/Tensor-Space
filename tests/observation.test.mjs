import assert from 'node:assert/strict'
import { observe, script, points, witness } from '../src/proofs/observation.ts'
import fixture from '../examples/adaptive-17.json' with { type: 'json' }
import { biquad, capped } from '../src/proofs/memory.ts'
const expected = '010100111111020200222222102012201031'
for (const [mode, size] of [
  ['hard', 17],
  ['known', 14],
  ['short', 9],
]) {
  const history = script(mode)
  assert.equal(history.length, size)
  for (let i = 0; i <= size; i++) {
    const r = observe(mode, history.slice(0, i))
    assert.equal(r.next, history[i])
    if (mode === 'hard')
      assert.deepEqual(
        r.answers,
        fixture.steps.slice(0, i).map((s) => s.answer),
      )
    if (r.ready) assert.equal(r.keys.length, 2 ** (size - i))
    r.cells.forEach((c, j) => assert(c.options.includes(mode === 'short' ? 0 : +expected[j])))
    if (i === size) assert.deepEqual(r.keys, [mode === 'short' ? '0'.repeat(36) : expected])
  }
}
const h = script('hard').slice(0, 9)
const k = observe('hard', h).keys
for (const key of k) {
  const c = witness(key)
  assert.equal(points.map(({ x, y }) => capped(biquad(c, x, y), 2, 3)).join(''), key)
}
h.push(30)
assert.equal(observe('hard', h).keys.length, 128)
assert.deepEqual(observe('hard', h.slice(0, 9)).keys, k)
