import { measurementCSV } from '../src/geometry/paths.ts'
import test from 'node:test'
import assert from 'node:assert/strict'
import { studyPath, initialPath, at, polyline } from '../src/geometry/paths.ts'
import { drawPath, pick, project } from '../src/views/paths-plot.ts'
import { runProgram } from '../src/schematic/schematic.ts'
import { geometry } from '../src/tensorscript/fields/geometry.ts'
const near = (a, b, tol = 1e-7) =>
  a.forEach((v, i) => assert.ok(Math.abs(v - b[i]) < tol, v + ' vs ' + b[i]))
const ctx = new Proxy(
  {},
  {
    get:
      () =>
      (...args) =>
        args.filter((a) => typeof a === 'number').forEach((a) => assert.ok(Number.isFinite(a))),
  },
)
for (const model of [0, 1, 2]) {
  test('parallel transport and schematic replay on patch ' + model, () => {
    const s = { ...initialPath(), model }
    s.pin = s.points.map(([u, v]) => [u, -v])
    const result = studyPath(s),
      graph = runProgram(result.schematic, 0)
    assert.ok(result.compare)
    for (const name of ['U', 'otherT'])
      near(graph.find((n) => n.name === name).value, result.get(name).data)
    const diff = Math.abs(result.get('y').data[1] - result.get('other').data[1])
    assert.ok(model === 2 ? diff < 1e-9 : diff > 0.1)
    for (const phase of [0, 0.25, 0.5, 1]) {
      const { a, x, T } = at(result, phase)
      near([a[0] * x[0] + a[1] * x[1], T[0] + T[3]], [0.6, 1.5], 1e-5)
      drawPath({ getContext: () => ctx }, { ...s, phase }, result)
    }
    for (const flat of [true, false])
      for (const u of [-1, -0.25, 0.5, 1])
        for (const v of [-1, 0, 0.75, 1]) {
          const state = { ...s, flat }
          near(pick(state, project(state, [u, v])), [u, v])
        }
  })
  test('curvature under shrinking and reversal ' + model, () => {
    const s = { ...initialPath(true), model }
    const r = studyPath(s),
      rev = studyPath({ ...s, points: s.points.slice().reverse() })
    assert.equal(r.rows.length, 5)
    assert.equal(measurementCSV(s, r).split('\n').length, 6)
    near([r.direct, r.rows.at(-1).estimate], Array(2).fill([1, -1, 0][model]), 0.004)
    near(
      [r.rows[0].angle, r.rows[0].tangentArea],
      [-rev.rows[0].angle, -rev.rows[0].tangentArea],
      1e-6,
    )
    const nodes = geometry(r.source).nodes
    near([nodes.find((n) => n.name === 'measured').data[0]], [r.rows[0].estimate])
    drawPath({ getContext: () => ctx }, s, r)
  })
}
test('retrace retains transport but has no curvature reading', () => {
  const s = {
    ...initialPath(),
    points: polyline([
      [0, 0],
      [0.8, 0.1],
      [0, 0],
    ]),
  }
  const r = studyPath(s)
  assert.match(r.warning, /area/)
  assert.equal(r.rows.length, 0)
  assert.throws(() => studyPath({ ...s, points: [[3, 0], ...s.points.slice(1)] }))
})
