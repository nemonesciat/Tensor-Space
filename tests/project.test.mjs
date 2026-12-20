import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { archive, check } from '../src/project/archive.ts'
import { modelData, readModel } from '../src/project/model.ts'
import { sizes, indices, products } from '../src/project/components.ts'
import { models, readPoints } from '../src/algebra/model.ts'
import { programs, project, runProgram } from '../src/schematic/schematic.ts'
import { fresh, readProof } from '../src/proofs/timeline.ts'
import { exampleSheet, replay } from '../src/geometry/diagonal.ts'

test('validate entire archive before applying and roll back a failed display', () => {
  const a = archive()
  let state = [2, 3],
    writes = 0
  for (const [i, name] of ['first', 'second'].entries())
    a.register(
      name,
      () => state[i],
      (x) => {
        check(Number.isFinite(x))
        return () => {
          writes++
          state[i] = x
          if (x === 42) throw Error('display failure')
        }
      },
    )
  const original = JSON.parse(a.save())
  state = [7, 8]
  for (const sections of [
    { first: 20, second: null },
    { first: 1 },
    { x: 1, first: 20 },
    { ...original.sections, extra: 2 },
  ]) {
    assert.throws(() => a.open({ ...original, sections }))
    assert.equal(writes, 0)
  }
  assert.throws(
    () => a.open({ ...original, sections: { first: 1, second: 42 } }),
    /display failure/,
  )
  assert.deepEqual(state, [7, 8])
  a.open(original)
  assert.deepEqual(state, [2, 3])
  assert.throws(() =>
    a.register(
      'first',
      () => 1,
      () => () => {},
    ),
  )
})
test('a project replays Jacobi and bilinear proof state against the saved inputs', () => {
  const a = archive()
  const scene = project({
    format: 'tensor-space.schematic/1',
    source: programs.jacobi,
    t: 0.5,
    layout: { J: [300, 100] },
  })
  const proof = {
    format: 'tensor-space.proof/1',
    scene,
    path: [],
    left: 'J',
    right: '',
    history: fresh(),
  }
  let history, sheet
  a.register(
    'symbolic',
    () => proof,
    (v) => {
      const validated = readProof(v)
      return () => (history = validated)
    },
  )
  a.register('bilinear', exampleSheet, (v) => {
    const checked = replay(v)
    return () => (sheet = checked)
  })
  const file = JSON.parse(a.save())
  a.open(file)
  assert.deepEqual(history.scene, scene)
  assert.equal(history.c.terms.length, 12)
  assert.ok(sheet.groups.length)
  file.sections.symbolic.left = 'missing'
  assert.throws(() => a.open(file))
})
test('CSV auxiliary columns survive JSON, including columns used by the density', () => {
  const p = readPoints('x,y,z,weight\n1,2,3,4\n3,2,1,5')
  const raw = JSON.parse(JSON.stringify(modelData({ ...models.mobius, density: 'col_weight' }, p)))
  assert.deepEqual(readModel(raw).points, p)
  raw.rows[0].data.col_weight = 'bad'
  assert.throws(() => readModel(raw))
  assert.equal(readModel(modelData(models.mobius)).points, undefined)
})
test('component links reconstruct each output at multiple times', () => {
  for (const t of [-1, 0.5, 1.7]) {
    const graph = runProgram(programs.order, t)
    for (const n of graph.filter((n) => ['compose', 'apply'].includes(n.op))) {
      assert.equal(
        sizes(n).reduce((a, b) => a * b, 1),
        n.value.length,
      )
      n.value.forEach((v, k) => {
        const terms = products(graph, n, k)
        assert.equal(terms.length, 3)
        assert.ok(Math.abs(v - terms.reduce((s, x) => s + x.value, 0)) < 1e-12)
      })
    }
  }
  assert.deepEqual(indices({ axes: { sizes: [2, 3, 4] } }, 17), [2, 2, 2])
})
test('studio entry points appear once in the offline release', () => {
  const page = readFileSync('Tensor Space.html', 'utf8')
  for (const key of ['projectMenu', 'showObjects', 'workspacePreset'])
    assert.equal(page.split('id="' + key + '"').length, 2)
})

import { menuPosition } from '../src/views/view-actions.ts'
test('context controls stay reachable near viewport edges', () => {
  assert.deepEqual(menuPosition(800, 600, 220, 400, 800, 600), [574, 194])
  assert.deepEqual(menuPosition(-1, -1, 220, 400, 800, 600), [4, 4])
})

test('older projects receive a fresh default only for optional additions', () => {
  const a = archive()
  let value = 1
  a.register(
    'base',
    () => 1,
    () => () => {},
  )
  a.register(
    'patch',
    () => value,
    (n) => () => {
      value = n
    },
    () => 42,
  )
  const saved = JSON.parse(a.save())
  delete saved.sections.patch
  a.open(saved)
  assert.equal(value, 42)
  delete saved.sections.base
  assert.throws(() => a.open(saved))
})
