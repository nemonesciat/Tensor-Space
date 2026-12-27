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
test('every node of six diagrams agrees with Workbench on the plane, including expanded functions', () => {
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
test('reject unsupported sheet operations, invalid bends and nonpositive metrics', () => {
  assert.throws(
    () => compareDiagrams(buildDiagram('x = sheet(i:3,j:3; 0)\ny = compress(x,1,1)', 0)),
    /port rule/,
  )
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

test('twisted and untwisted network, edit winding, bend, restore, export', () => {
  const s = buildDiagram(demos[5], 0)
  for (const w of [-2, -1, 0, 1, 2]) {
    s.winds['0-3'] = w
    s.bends['0-3'] = [0.65, 0.43]
    const c = compareDiagrams(JSON.parse(JSON.stringify(s)))
    near(c.left.values[5].data, [0])
    near(c.right.values[5].data, [w % 2 ? 4 : 0])
    near(c.right.values[6].data, [0])
    assert.equal(c.right.values[4].unit, 'Pa')
    assert.match(c.right.source, /seamAt/)
    for (const side of ['left', 'right']) {
      const nodes = geometry(c[side].source).nodes
      for (const [i, k] of c.keys.entries())
        near(nodes.find((n) => n.name === k).data, c[side].values[i].data)
      for (const flat of [true, false])
        drawDiagram({ getContext: () => ctx }, s, c, side, '0-3', 0.4, flat)
    }
  }
  s.winds['0-3'] = 3
  assert.throws(() => compareDiagrams(s))
})
test('rank eight and component traces on the plane', () => {
  const source =
    'T = sheet(i:2,j:2,k:2,l:2,m:2,n:2,p:2,q:2; 0; 1,1,1,1,1,1,1,2=5)\nR = traceAxes(T,1,2)\nz = entry(R,1,1,1,1,1,2)'
  const s = buildDiagram(source, 0.5)
  s.left = 0
  s.right = 6
  s.winds['0-1'] = 1
  const c = compareDiagrams(s)
  near(c.left.values[2].data, [5])
  near(c.right.values[2].data, [-5])
})

import { traceOffset } from '../src/geometry/ribbon.ts'
test('wire probe reports the odd and even transverse parity before and after each seam', () => {
  const sample = (f, k, w = -1) =>
    traceOffset([-0.68, 0], [0.14, -0.62], undefined, w, true, f, [2, 2, 2, 2], k)
  assert.deepEqual(sample(0, 1), { address: [1, 1, 1, 2], factor: 1, passed: 0 })
  assert.equal(sample(1, 1).factor, -1)
  assert.equal(sample(1, 12).factor, 1)
  assert.equal(sample(1, 1, -2).factor, 1)
})

import { balanceSheet } from '../src/views/feynman-sheet.ts'
import { atlas as qedAtlas } from '../src/tensorscript/feynman-atlas.ts'
import { runProgram as runQED } from '../src/schematic/schematic.ts'
test('QED port trace conserves every external and loop coefficient, and detects edits', () => {
  for (const { graph } of qedAtlas) {
    const source = balanceSheet(graph)
    const balance = runQED(source, 0).at(-1)
    assert.equal(balance.name, 'QEDBalance')
    assert.ok(balance.value.every((v) => v === 0))
    const changed = source.replace(/,1,1=-?1/, ',1,1=7')
    assert.ok(
      runQED(changed, 0)
        .at(-1)
        .value.some((v) => v !== 0),
    )
  }
})

import { graphComplex } from '../src/views/cohomology-bridge.ts'
import { cohomology } from '../src/tensorscript/c1/cohomology.ts'
import { analyze as qedReport } from '../src/tensorscript/feynman.ts'
test('the first Betti number agrees with independent loop counts throughout the QED atlas', () => {
  for (const { graph } of qedAtlas) {
    const degrees = cohomology(graphComplex(graph)).complexes[0].degrees
    assert.equal(degrees[0].betti, 1)
    assert.equal(degrees[1].betti, qedReport(graph).loops)
  }
})
