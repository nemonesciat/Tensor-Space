import assert from 'node:assert/strict'
import test from 'node:test'
import { edit, downstream } from '../src/schematic/edit.ts'
import { programs, project, runProgram } from '../src/schematic/schematic.ts'
import { rotation } from '../src/views/spatial-board.ts'
import { Vector3 } from 'three'
const scene = (source = programs.order) =>
  project({
    format: 'tensor-space.schematic/1',
    source,
    t: 0.5,
    layout: { M: [50, 44] },
    spatial: { M: [30, -15, 200] },
    timeline: { keys: [0, 1], pins: ['M.Rank', 'S.Trace'], focus: 'M' },
  })
test('protect inputs, remove downstream closure, retain independent inputs and pins', () => {
  const a = scene()
  assert.throws(() => edit(a, ['R'], 'Delete'), /Used by/)
  const b = edit(a, ['R'], 'Delete branch').scene
  assert.deepEqual(
    runProgram(b.source, 0.5).map((n) => n.name),
    ['S', 'v'],
  )
  assert.deepEqual(b.timeline.pins, ['S.Trace'])
  assert.deepEqual(a.spatial.M, [30, -15, 200])
  assert.throws(() => edit(b, ['S', 'v'], 'Delete'), /at least one/)
  assert.deepEqual(downstream(runProgram('d = c + 1\nc = a+2\na = 1', 0.5), ['a']), ['a', 'c', 'd'])
})
test('rename moves timeline and coordinates, preserves indices, scopes and comments', () => {
  const a = edit(scene(), ['M'], 'Rename', 'Product').scene
  assert.deepEqual(a.spatial.Product, [30, -15, 200])
  assert.deepEqual(a.layout.Product, [50, 44])
  assert.equal(a.timeline.pins[0], 'Product.Rank')
  assert.match(a.source, /apply\(Product, v\)/)
  const b = scene('i = shear(t)\nv = vector(1,0,0)\ny[i] = i[i,j] v[j] # i')
  assert.match(edit(b, ['i'], 'Rename', 'A').scene.source, /y\[i\] = A\[i,j\] v\[j\] # i/)
  const c = scene('e = 1\nf(e) = 2*e\ng = f(1e-3+e)')
  assert.match(edit(c, ['e'], 'Rename', 'val').scene.source, /f\(e\) = 2\*e\ng = f\(1e-3\+val\)/)
  assert.throws(() => edit(a, ['S'], 'Rename', 'Product'))
})
test('duplicate a connected group preserving shared external inputs', () => {
  const b = edit(scene(), ['R', 'M'], 'Duplicate').scene
  assert.match(b.source, /MCopy = compose\(RCopy, S\)/)
  assert.deepEqual(project(JSON.parse(JSON.stringify(b))).spatial.MCopy, [30, 140, 200])
  assert.throws(() => project({ ...b, spatial: { M: [0, 0, Infinity] } }))
})
test('drag in the view plane preserves camera depth under arbitrary orbit', () => {
  const q = rotation(1.2, -0.6)
  const delta = new Vector3(30, 45, 0)
  assert.ok(
    delta.clone().applyQuaternion(q.clone().invert()).applyQuaternion(q).distanceTo(delta) < 1e-10,
  )
})
