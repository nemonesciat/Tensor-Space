import test from 'node:test'
import assert from 'node:assert/strict'
import {
  initialAtlas,
  studyAtlas,
  carried,
  extend,
  reversed,
  visit,
  plan,
} from '../src/geometry/atlas.ts'
import { unfold, backdrop, overlay, hit, center } from '../src/views/atlas-plot.ts'
import { geometry } from '../src/tensorscript/fields/geometry.ts'
import { runProgram } from '../src/schematic/schematic.ts'
import { literalEdits } from '../src/views/inline-code.ts'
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
const canvas = { getContext: () => ctx }
test('turning and reversing a painted route preserves tensor observables and exports', () => {
  const s = initialAtlas(),
    study = studyAtlas(s),
    start = carried(s, study)
  const graph = runProgram(study.schematic, 0)
  const nodes = geometry(study.source).nodes
  for (const phase of [0, 0.2, 1 / 3, 0.5, 2 / 3, 0.9, 1]) {
    s.phase = phase
    const { length, x, a, T } = carried(s, study)
    near([length, x[0] * a[0] + x[1] * a[1], T[0] + T[3]], [start.length, 0.55, 1.7], 1e-5)
  }
  const m = carried(s, study)
  near(m.T, graph.find((n) => n.name === 'U').value)
  near(m.T, nodes.find((n) => n.name === 'U').data)
  const back = { ...s, route: reversed(s), x: m.x, a: m.a, T: m.T }
  const end = carried(back, studyAtlas(back))
  near(end.x, s.x, 1e-5)
  near(end.T, s.T, 1e-5)
  assert.deepEqual(reversed(back), s.route)
  const edited = study.source.replace('1,0.25)', '2,0.25)')
  near(literalEdits(edited, study.source, ['x', 'a', 'T'])[0], [2, 0.25])
})
test('an unpainted twisted band reverses transverse components each lap', () => {
  const s = {
    ...initialAtlas(),
    tiles: [[]],
    joins: [{ a: 'AE', b: 'AW', sign: -1 }],
    route: [visit(0)],
    phase: 1,
  }
  for (const sign of [-1, 1]) {
    s.route = extend(s, 'AE', 0)
    const m = carried(s, studyAtlas(s))
    near(m.x, [1, 0.25 * sign])
    near(m.a, [0.3, sign])
    near(m.T, [1, 0.5 * sign, -0.25 * sign, 0.7])
  }
})
test('the two charts meet in the development for every edge and sign', () => {
  const s = { ...initialAtlas(), tiles: [[], []], route: [visit(0)], steps: 12 }
  for (const a of 'EWNS')
    for (const b of 'EWNS')
      for (const sign of [1, -1]) {
        s.joins = [{ a: 'A' + a, b: 'B' + b, sign }]
        const r = studyAtlas({ ...s, route: extend(s, 'A' + a, 0.32) }),
          views = unfold(r)
        near(views[0].xy(r.runs[0].points.at(-1)), views[1].xy(r.runs[1].points[0]))
      }
})
test('board hit regions, project serialization and drawing', () => {
  const s = JSON.parse(JSON.stringify(initialAtlas())),
    study = studyAtlas(s)
  for (const flat of [true, false]) {
    const views = backdrop(canvas, s, study, flat, 'AE')
    overlay(canvas, canvas, views, flat, carried(s, study))
  }
  for (let n = 1; n <= 6; n++)
    for (let i = 0; i < n; i++) {
      const [x, y] = center(i, n)
      assert.equal(hit(n, x, y).tile, i)
      assert.equal(hit(n, x + 106, y).key, 'ABCDEF'[i] + 'E')
    }
})
test('validate tile bounds, visits, edge reuse and full crossing budget', () => {
  const s = initialAtlas()
  assert.throws(() => plan({ ...s, joins: s.joins.concat(s.joins) }))
  assert.throws(() => plan({ ...s, tiles: [[]] }))
  assert.throws(() => plan({ ...s, route: [{ ...visit(0), t: 1 }] }))
  const ring = {
    ...s,
    tiles: [[]],
    joins: [{ a: 'AE', b: 'AW', sign: 1 }],
    route: [visit(0)],
    steps: 96,
  }
  for (let i = 0; i < 8; i++) ring.route = extend(ring, 'AE', 0.2)
  assert.equal(studyAtlas(ring).runs.length, 9)
  assert.throws(() => plan({ ...ring, route: extend(ring, 'AE', 0) }))
})
