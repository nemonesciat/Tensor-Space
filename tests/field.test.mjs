import assert from 'node:assert/strict'
import { chart, advance, field, fieldSource } from '../src/physics/field.ts'
import { runProgram } from '../src/schematic/schematic.ts'
for (const k of ['toroidal', 'saddle', 'mobius', 'sphere', 'enneper', 'helicoid', 'custom'])
  assert(chart(k, ['u', 'v', '0'])(0, 0).every(Number.isFinite))
const b = [{ x: 0, y: 0, theta: Math.PI / 4, gain: 2, radius: 1 }]
const p = field(0, 0, b)
assert.deepEqual(p.values, [3, 1])
assert.deepEqual(advance(0, 0, 0.5, [], 0), [0.5, 0])
assert.deepEqual(runProgram(fieldSource(p, 0), 0).at(-1).value, [2, 1, 0])
