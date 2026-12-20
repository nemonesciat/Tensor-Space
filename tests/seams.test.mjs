import test from 'node:test'
import assert from 'node:assert/strict'
import katex from 'katex'
import { startSeams, stripPoint, stitch, notation } from '../src/geometry/seams.ts'
import { drawSeams } from '../src/views/seams-plot.ts'
import { runProgram } from '../src/schematic/schematic.ts'
import { insertPhysics } from '../src/library/physics.ts'
const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-10, a + ' ≠ ' + b)
const ctx = new Proxy(
  {},
  {
    get:
      () =>
      (...args) =>
        args.filter((x) => typeof x === 'number').forEach((x) => assert.ok(Number.isFinite(x))),
  },
)
test('both schematic exports replay the frame program on two to five strips', () => {
  const s = startSeams()
  s.patches.length = 2
  for (let n = 2; n <= 5; n++) {
    const r = stitch(s)
    const mixed = runProgram(r.mixed, 0),
      pair = runProgram(r.pair, 0)
    const data = (nodes, name) => nodes.find((x) => x.name === name).value
    for (const p of r.stages) {
      assert.deepEqual(data(mixed, 'T' + p.n), p.T)
      for (const key of ['v', 'a']) p[key].forEach((x, i) => near(data(pair, key + p.n)[i], x))
      near(data(pair, 'read' + p.n)[0], r.stages[0].read)
      near(p.size, r.stages[0].size)
      near(p.trace, r.stages[0].trace)
      near(p.error, 0)
      near(p.gap, 0)
    }
    assert.deepEqual(runProgram(insertPhysics(r.pair, r.mixed), 0).at(-1).value, r.stages.at(-1).T)
    for (const part of notation(r).split('\\]\n\\['))
      katex.renderToString(part.replace('\\[', '').replace('\\]', ''), { throwOnError: true })
    s.patches.push({ k: 0.65, b: 1.85, o: n % 2 ? 1 : -1, bend: -0.75 })
  }
})
test('join position and unit tangent agree from either side, chart signs can flip independently', () => {
  const s = startSeams(),
    r = stitch(s)
  for (const t of [-0.62, 0, 0.62]) {
    const a = stripPoint(s.patches, 1 - 1e-7, t),
      b = stripPoint(s.patches, 1 + 1e-7, t)
    assert.ok(Math.abs(a.angle - b.angle) < 1e-6)
    assert.ok(Math.hypot(...a.p.map((x, i) => b.p[i] - x)) < 3e-7)
  }
  for (const position of [0, 0.999, 1, 2.5, 3])
    drawSeams({ getContext: () => ctx }, { ...s, position }, r, 1)
  s.patches[1].bend = 0
  assert.deepEqual(stitch(s).stages, r.stages)
  s.patches[1].o = 1
  const reverse = stitch(s)
  assert.notDeepEqual(reverse.stages[1].v, r.stages[1].v)
  near(reverse.stages[1].read, r.stages[1].read)
})
test('reject corrupted assemblies and incompatible schematic frames', () => {
  const s = startSeams(),
    r = stitch(s)
  assert.throws(() => stitch({ ...s, patches: [] }))
  assert.throws(() => stitch({ ...s, T: [NaN, 0, 0, 1] }))
  assert.throws(() => runProgram(r.mixed.replace('reframe(TB,JC)', 'reframe(TA,JC)'), 0), /slots/)
  assert.throws(() => runProgram(r.mixed.replace('reframe(TA,JB)', 'unframe(TA,JB)'), 0), /slots/)
  const back = runProgram(r.mixed + '\nback = unframe(TB,JB)', 0).at(-1).value
  back.forEach((v, i) => near(v, s.T[i]))
})
