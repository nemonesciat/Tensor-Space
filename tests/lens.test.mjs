import assert from 'node:assert/strict'
import { ray, screen, metric, metricCode } from '../src/physics/lens.ts'
import { runProgram } from '../src/schematic/schematic.ts'
const p = { strength: 0, width: 1, offset: 0 }
const flat = ray(p, 0.1, 0.2)
assert(Math.abs(screen(flat) - (0.1 + 6 * Math.tan(0.2))) < 1e-9)
assert(Math.abs(flat.at(-1)[3] - 8) < 1e-10)
for (const strength of [-0.35, 0.35]) {
  const lens = { ...p, strength }
  const [x, y, a, j] = ray(lens, 0.2, 0.05).at(-1)
  const h = 0.00001,
    L = ray(lens, 0.2, 0.05 - h).at(-1),
    R = ray(lens, 0.2, 0.05 + h).at(-1)
  const transverse =
    ((R[1] - L[1]) * Math.cos(a) - (R[0] - L[0]) * Math.sin(a)) / (2 * h * metric(lens, x, y).speed)
  assert(Math.abs(transverse - j) < 0.04, transverse + ' ' + j)
  assert.equal(runProgram(metricCode(lens, x, y), 0)[0].value[0], -1)
}
