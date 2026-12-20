import assert from 'node:assert/strict'
import { experiments } from '../src/tensorscript/experiments.ts'
import { replay } from '../src/tensorscript/recurrent.ts'
import { lessons } from '../src/library/lessons.ts'
import { compile, evaluate } from '../src/tensorscript/core.ts'
import { step, slice, compare, fiber, tau } from '../src/tensorscript/fields/feedback.ts'
import { plate } from '../src/views/feedback-plate.ts'
const source = experiments['memory-angle']
assert.deepEqual(evaluate(compile(source)).checks, [true, true, true])
let cases = 0
for (let a = -2; a <= 2; a++)
  for (let b = -2; b <= 2; b++)
    for (let c = -1; c <= 1; c++)
      for (let d = -1; d <= 1; d++) {
        const r = Math.hypot(a, b)
        if (!r) continue
        const matrix = (x, y) => 'matrix(' + [x, -y, y, x] + ')'
        const code = source
          .split('# These two')[0]
          .replace('Z : V -> V = matrix(1,0,0,1)', 'Z : V -> V = ' + matrix(a, b))
          .replace('Y : V -> V = matrix(1,0,0,1)', 'Y : V -> V = ' + matrix(c, d))
        const { values: v, checks } = evaluate(compile(code))
        assert.ok(checks[0])
        const m = Math.hypot(+v.nextZ[0], +v.nextZ[2])
        const s = step({ t: Math.atan2(b, a), x: c / r, y: d / r })
        const error = Math.hypot(
          Math.cos(s.t) - v.nextZ[0] / m,
          Math.sin(s.t) - v.nextZ[2] / m,
          s.x - v.nextY[0] / m,
          s.y - v.nextY[2] / m,
        )
        assert.ok(error < 1e-12)
        cases++
      }
for (const b of [0, 4, 8, 16]) {
  const points = slice(0.2, b, 5)
  for (const p of points) {
    const q = fiber(0.2, p.word, b, 34, 55)
    assert.ok(Math.hypot(p.x - q.x, p.y - q.y) < 1e-7)
    assert.ok(Math.hypot(p.x, p.y) <= 4 / 3)
  }
  const frame = plate({ b, zoom: 3 })
  assert.equal(frame.visible.length, 9)
  assert.ok(!/undefined|NaN/.test(frame.svg))
  if (!b) assert.equal(compare(points[0], points[1], 8, b).gap, 0)
}
const { future } = plate()
console.log(
  cases,
  'exact samples, next angles',
  ...[future.a.t, future.b.t, future.gap].map((x) => (x * 360) / tau),
)
assert.equal(cases, 216)
assert.ok(Math.abs((future.gap * 360) / tau - 12.64990793) < 1e-7)
assert.equal(plate({ step: 0 }).future.gap, 0)
assert.equal(plate({ depth: 6, first: '000000', second: '000001', zoom: 5 }).visible.length, 3)
assert.equal(lessons.filter((x) => x.kind === 'feedback').length, 4)
const frames = replay(experiments.recurrent, { X: 'nextX', Y: 'nextY' }, 2)
assert.deepEqual(evaluate(compile(frames[2])).values.X, ['2', '0'])
