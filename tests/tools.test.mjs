import assert from 'node:assert/strict'
import { constrain } from '../src/views/toolboxes.ts'
assert.deepEqual(constrain({ x: 900, y: -20, w: 400, h: 300 }, 900, 700), {
  x: 496,
  y: 4,
  w: 400,
  h: 300,
})
assert.deepEqual(constrain({ x: 0, y: 0, w: 500, h: 500 }, 250, 150), {
  x: 4,
  y: 4,
  w: 242,
  h: 142,
})
