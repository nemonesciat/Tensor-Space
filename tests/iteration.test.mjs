import test from 'node:test'
import assert from 'node:assert/strict'
import { iterateMatrix, iterateField } from '../src/geometry/iteration.ts'
import { runProgram, programs } from '../src/schematic/schematic.ts'
import { localProbe } from '../src/geometry/ambient.ts'
import { action, measure } from '../src/schematic/probe.ts'
import { Vector3 } from 'three'
test('map powers agree with repeated field action and zero steps', () => {
  const a = [1, 0.5, 0, 0, 2, 0, 0, 0, 1],
    p = new Vector3(1, -1, 0.5)
  for (const s of [-2, 0, 0.5, 1.25])
    for (const n of [0, 1, 2, 4]) {
      const matrix = iterateMatrix(a, s, n)
      const field = iterateField((v) => action(a, new Vector3(...v)).toArray(), s, n)
      assert.equal(action(matrix, p).distanceTo(new Vector3(...field(p.toArray()))), 0)
    }
  assert.throws(() => iterateMatrix(a, 1, 1.5))
  assert.throws(() => iterateField((p) => p, 1, 13))
})
test('rotation at t = 0.5 scales lengths by 1.25 cubed', () => {
  const nodes = runProgram(programs.growth, 0.5),
    p = new Vector3(1, 2, 3)
  assert.ok(Math.abs(measure(nodes, 'P', p).total.length() / p.length() - 1.25 ** 3) < 1e-12)
})
test('cube scaling, orientation and position dependent iteration', () => {
  const p = localProbe(
    iterateField((x) => x, -2, 3),
    [1, 0, 0],
  )
  assert.ok(Math.abs(p.signedVolume + 512) < 1e-7)
  assert.deepEqual(iterateField(([x, y, z]) => [x * x, y, z], 2, 2)([2, 1, 1]), [128, 4, 4])
})
