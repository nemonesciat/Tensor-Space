import test from 'node:test'
import assert from 'node:assert/strict'
import { startPatch, study, fields, stamp } from '../src/geometry/stokes.ts'
import { compileFields } from '../src/tensorscript/fields/calculus.ts'
test('lab scripts replay independently, spokes telescope and orientation reverses both totals', () => {
  for (const field of [...fields, stamp(fields[0], [0.5, -1], 1)]) {
    const s = { ...startPatch(), field }
    s.vertices[0] = [1, 0.3]
    const { source, result, spokes, verified } = study(s)
    assert.ok(verified)
    assert.deepEqual(compileFields(source).integral, result)
    const total = result.edges.reduce(
      (sum, { line }, i) => sum + line + spokes[i] - spokes[(i + 1) % spokes.length],
      0,
    )
    assert.ok(Math.abs(total - result.circulation) < 1e-10)
    const rev = study({ ...s, vertices: s.vertices.slice().reverse() }).result
    assert.ok(Math.abs(result.circulation + rev.circulation) < 1e-10)
    assert.ok(Math.abs(result.surface + rev.surface) < 1e-10)
  }
})
test('vertical field disappears on the plane and is measurable on a bowl', () => {
  const s = {
    ...startPatch(),
    field: fields[3],
    vertices: [
      [0, 0],
      [1, 0],
      [1, 1],
      [0, 1],
    ],
  }
  assert.ok(Math.abs(study(s).result.surface - s.bend) < 1e-12)
  assert.equal(study({ ...s, bend: 0 }).result.circulation, 0)
  assert.throws(() => study({ ...s, field: ['0', '1', '0)\nOther = scalar(0'] }))
  assert.throws(() => study({ ...s, steps: 50 }))
})
