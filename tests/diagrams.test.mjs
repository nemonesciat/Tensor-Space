import test from 'node:test'
import assert from 'node:assert/strict'
import {
  buildDiagram,
  compareDiagrams,
  initialDiagram,
  demos,
  comparisonCSV,
} from '../src/geometry/diagram-environment.ts'
import { drawDiagram, projectNode, unprojectNode } from '../src/views/diagram-plot.ts'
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
test('every node of five diagrams agrees with Workbench on the plane, including expanded functions', () => {
  for (const demo of demos) {
    const s = buildDiagram(demo, 0.72)
    s.left = 0
    const c = compareDiagrams(s)
    c.nodes.forEach((n, i) => near(n.value, c.left.values[i].data))
    const graph = geometry(c.right.source)
    c.keys.forEach((k, i) =>
      near(c.right.values[i].data, graph.nodes.find((n) => n.name === k).data),
    )
    assert.ok(comparisonCSV(c).includes('difference'))
  }
})
test('analytic fork, coincident branches and explicit waypoint', () => {
  const s = initialDiagram(),
    c = compareDiagrams(s)
  near(c.left.values[3].data, [0, -0.6831240996, 0])
  near(c.right.values[3].data, [0, 0.7168931075, 0])
  const f = c.left.turns.get('0-1') + c.left.turns.get('1-3')
  near([2 * Math.sin(f)], [c.left.values[3].data[1]])
  s.points[1] = s.points[2].slice()
  const same = compareDiagrams(s)
  near(same.left.values[3].data, [0, 0, 0])
  near(same.right.values[3].data, [0, 0, 0])
  assert.ok(same.gaps[1] > 0.1)
  s.bends['0-1'] = [0, 0.65]
  const via = compareDiagrams(s)
  assert.ok(via.gaps[3] > 0.1)
  assert.match(via.left.source, /pass;/)
  near(
    [via.left.turns.get('0-1')],
    [
      geometry(via.left.source)
        .nodes.flatMap((n) => n.arrivals ?? [])
        .slice(0, 2)
        .reduce((t, a) => t + a.angle, 0),
    ],
  )
})
test('all five display charts round trip, render and restore', () => {
  const s = initialDiagram()
  for (let id = 0; id <= 4; id++) {
    s.left = id
    const c = compareDiagrams(JSON.parse(JSON.stringify(s)))
    for (const p of [
      [1, -1],
      [-0.2, 0.63],
      [0, 0],
      [-1, 1],
    ])
      near(unprojectNode(id, projectNode(id, p)), p)
    drawDiagram({ getContext: () => ctx }, s, c, 'left', '0-1')
  }
})
test('reject unsupported sheet ports, invalid bends and nonpositive metrics', () => {
  assert.throws(() => compareDiagrams(buildDiagram('x = sheet(i:3,j:3; 0)', 0)), /port rule/)
  assert.throws(() => compareDiagrams({ ...initialDiagram(), bends: { '2-0': [0, 0] } }))
  assert.throws(() => compareDiagrams({ ...initialDiagram(), right: 4, custom: '1,0,0,-1' }))
})
test('map arithmetic, iteration and scalar dependencies re-evaluate on the plane', () => {
  const source = [
    'A = matrix(2,1,0,0,1,1,0,0,1)',
    'B = inverse(A)',
    'C = transpose(B)',
    'D = iterate(C,1.3,2)',
    'x = vector(1,2,3)',
    'a = asRow(x)',
    'y = asColumn(a)',
    'M = outer(y,a)',
    'z = trace(M)',
    'u = scalarMinus(z,1)',
    'R = scale(u,y)',
  ].join('\n')
  const c = compareDiagrams({ ...buildDiagram(source, 0.5), left: 0 })
  c.nodes.forEach((n, i) => near(c.left.values[i].data, n.value))
})
