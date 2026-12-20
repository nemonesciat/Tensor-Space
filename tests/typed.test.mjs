import test from 'node:test'
import assert from 'node:assert/strict'
import { geometryExamples } from '../src/tensorscript/experiments.ts'
import { geometry } from '../src/tensorscript/fields/geometry.ts'
import { geometrySheet, signature } from '../src/schematic/typed.ts'
import { programs, runProgram, reconnect } from '../src/schematic/schematic.ts'
const run = (s) => runProgram(s, 0.5)
test('typed round trip agrees with geometry and enforces variance after rewiring', () => {
  const [g, a, m, b, r] = run(programs.typed)
  assert.equal(signature(m.annotation), 'V(x,y)+ V*(x,y)+; Pa; ')
  assert.equal(signature(a.annotation), signature(b.annotation))
  assert.deepEqual(m.value, geometry(geometryExamples['typed-slots']).nodes[2].data)
  assert.ok(Math.hypot(...r.value) < 1e-12)
  assert.throws(() => reconnect(programs.typed, 0.5, 'back', 0, 'A'), /upper slot/)
  assert.throws(() => run(programs.typed.replace('1,1=2; 2,2=3', '1,1=1; 2,2=1')), /Singular/)
  assert.throws(() => run(programs.typed.replace('back,A', 'back,g')), /units/)
  assert.throws(() => run(programs.typed.replace('V*(x,y)+', 'V*(x,y)-')), /symmetric|covariant/)
})
test('metric curvature snapshots preserve frame, data and legal traces', () => {
  const nodes = geometry(geometryExamples['metric-schwarzschild']).nodes
  const r = nodes.find((x) => x.name === 'R')
  const [sheet, ric] = run(geometrySheet(r) + '\nRic = traceAxes(Sample,1,3)')
  assert.deepEqual(sheet.value, r.data)
  assert.deepEqual(ric.value, nodes.find((x) => x.name === 'Ric').data)
  assert.throws(() => run(geometrySheet(r) + '\nX = traceAxes(Sample,2,3)'), /variance/)
  assert.throws(() => geometrySheet(nodes.find((x) => x.name === 'Gamma')), /Connection/)
})
