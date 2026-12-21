import assert from 'node:assert/strict'
import test from 'node:test'
import { edit, downstream, tensorFile } from '../src/schematic/edit.ts'
import { programs, project, runProgram, schematicNodes } from '../src/schematic/schematic.ts'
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
  const empty = edit(b, ['S', 'v'], 'Delete').scene
  assert.deepEqual(schematicNodes(empty.source, 0.5), [])
  assert.throws(() => runProgram(empty.source, 0.5))
  assert.equal(project(JSON.parse(JSON.stringify(empty))).timeline, undefined)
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

import { blockFrame, cable } from '../src/views/board-geometry.ts'
test('wiring stays on the near face through an orbit and points at distinct inputs', () => {
  for (const yaw of [0, 0.7, Math.PI / 2, 2, Math.PI, 5]) {
    const q = blockFrame(rotation(yaw, 0.45))
    assert.ok(new Vector3(0, 0, 1).applyQuaternion(q).z >= -1e-12)
    const paths = [0, 1].map((i) =>
      cable(new Vector3(), new Vector3(230, 100, 0), 88, 112, i, q, 1, 0),
    )
    assert.ok(Math.abs(paths[0].b.distanceTo(paths[1].b) - 24) < 1e-10)
    assert.ok(paths[0].a.distanceTo(new Vector3(89, -24, 24).applyQuaternion(q)) < 1e-9)
    assert.ok(!paths[0].d.includes('NaN'))
  }
})

test('schematic replay interpolates table rows and rejects invalid columns', () => {
  const source = 'History = sheet(i:2,j:2; 0; 1,2=4; 2,2=10)\nY = curveSample(History,t+1,2)'
  const sample = (t) => runProgram(source, t).at(-1).value[0]
  assert.equal(sample(-1), 4)
  assert.equal(sample(0.5), 7)
  assert.equal(sample(2), 10)
  assert.throws(() => runProgram(source.replace('t+1,2)', 't+1,3)'), 1))
})

test('identity survives rename, file reload and dependency extraction, never duplication or recreation', () => {
  const a = scene(),
    b = edit(a, ['M'], 'Rename', 'Motion').scene
  assert.equal(b.ids.Motion, a.ids.M)
  const clone = edit(b, ['Motion'], 'Duplicate').scene
  assert.notEqual(clone.ids.MotionCopy, clone.ids.Motion)
  const file = tensorFile(clone, 'out')
  assert.equal(file.target, 'out')
  const restored = project(JSON.parse(JSON.stringify(file)))
  assert.deepEqual(Object.keys(restored.ids).sort(), ['Motion', 'R', 'S', 'out', 'v'])
  assert.equal(restored.ids.Motion, a.ids.M)
  assert.deepEqual(
    runProgram(restored.source, restored.t).find((n) => n.name === 'out').value,
    runProgram(a.source, a.t).find((n) => n.name === 'out').value,
  )
  const deleted = edit(a, ['M'], 'Delete branch').scene
  const recreated = project({ ...deleted, source: a.source }, true)
  assert.notEqual(recreated.ids.M, a.ids.M)
  assert.equal(recreated.ids.S, a.ids.S)
  for (const ids of [{}, { ...a.ids, R: a.ids.M }, { ...a.ids, M: 'broken' }, null])
    assert.throws(() => project({ ...a, ids }))
})
