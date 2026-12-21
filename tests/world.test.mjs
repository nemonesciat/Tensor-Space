import assert from 'node:assert/strict'
import test from 'node:test'
import {
  freshWorld,
  addInstance,
  fit,
  validateWorld,
  inputs,
  rotate,
} from '../src/project/world.ts'
import { worldResults } from '../src/tensorscript/fields/world.ts'
import { worldRender } from '../src/views/world-render.ts'
const sample = () => ({
  name: 'A',
  frame: 'euclidean3',
  kind: 'map',
  values: [1, 2, 0, 0, 1, 0, 0, 0, 1],
})
test('copies own their pose and samples, with stable identity across project replay', () => {
  const w = freshWorld(),
    n = sample()
  const a = addInstance(w, n),
    b = addInstance(w, n)
  const initial = worldResults(inputs(w))
  n.values[0] = 42
  a.position[2] = 3
  a.rotation[2] = 90
  a.scale = 2
  b.hidden = true
  assert.equal(b.position[2], 0)
  assert.equal(b.scale, 1)
  assert.deepEqual(worldResults(inputs(w)), initial)
  assert.deepEqual(validateWorld(JSON.parse(JSON.stringify(w))), w)
  assert.ok(Math.abs(rotate([1, 0, 0], a.rotation)[1] - 1) < 1e-12)
  const saved = structuredClone(w)
  saved.items[1].id = a.id
  assert.throws(() => validateWorld(saved))
  saved.items[1].id = b.id
  saved.items[1].tensor.values.pop()
  assert.throws(() => validateWorld(saved))
})
test('orthographic drag inverts the camera, hidden objects cannot be picked', () => {
  globalThis.window = { devicePixelRatio: 1 }
  try {
    const c = new Proxy(
      {},
      { get: (_, k) => (k === 'measureText' ? () => ({ width: 28 }) : () => {}) },
    )
    const canvas = { clientWidth: 800, clientHeight: 600, getContext: () => c }
    const w = freshWorld(),
      a = addInstance(w, sample())
    fit(w)
    const v = worldRender(canvas, w)
    assert.equal(v.hit(400, 300), a.id)
    a.position = v.at(620, 280)
    assert.equal(worldRender(canvas, w).hit(620, 280), a.id)
    a.hidden = true
    assert.equal(worldRender(canvas, w).hit(620, 280), undefined)
  } finally {
    delete globalThis.window
  }
})
