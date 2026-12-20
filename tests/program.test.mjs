import assert from 'node:assert/strict'
import { execute, lessons } from '../src/physics/program.ts'
for (const [, code] of lessons) {
  const { steps, selected } = execute(code)
  assert.equal(steps[selected].value.kind, 'state')
  assert(steps.filter((s) => s.passed !== undefined).every((s) => s.passed))
}
const r = execute(lessons[0][1])
assert.deepEqual(r.steps[2].parents, [1])
assert.deepEqual(r.steps[6].parents, [2])
assert.equal(execute(lessons[0][1].replace('= 1', '= 0')).steps[5].passed, false)
assert.equal(
  execute('x = tensor(ket(0), ket(1))\nassert probability(x,1) = 1').steps[1].passed,
  true,
)
assert.equal(
  execute('x = tensor(ket(0),ket(0))\ny = apply(ry(180) ⊗ I,x)\nassert probability(y,2) = 1')
    .steps[2].passed,
  true,
)
for (const code of [
  'x = ket(3)',
  'x = density(ket(0))',
  'assert 1 = missing',
  'H = 0',
  'x = 2 2',
  'x = eval(1)',
  'visualize(1)',
  'x = ket(0)\ny = apply(H,x)',
])
  assert.throws(() => execute(code), /Line/)
