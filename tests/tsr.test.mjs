import { snapshot } from '../src/views/tsr-grid.ts'
import { calls } from '../src/views/tsr-calls.ts'
import { functionExample } from '../src/tensorscript/bridge.ts'
import { breakdown } from '../src/views/tsr-components.ts'
import assert from 'node:assert/strict'
import test from 'node:test'
import { compile, evaluate, readProgram, print } from '../src/tensorscript/core.ts'
import { example, workbench, pullbackExample } from '../src/tensorscript/bridge.ts'
import { runProgram } from '../src/schematic/schematic.ts'
import { insertPhysics } from '../src/library/physics.ts'

test('TensorScript opening example survives the machine and source round trips', () => {
  const p = compile(example)
  const json = readProgram(JSON.parse(JSON.stringify(p)))
  assert.deepEqual(compile(print(json)), p)
  const r = evaluate(json)
  assert.deepEqual(r.checks, [true])
  const nodes = runProgram(workbench(json), 0)
  assert.deepEqual(nodes.at(-1).value.map(String), r.values[p.nodes.at(-1).name])
})

test('Workbench arithmetic agrees at every node through repeated insertion', () => {
  const p = compile(`A = matrix(2,-1,0,0,2,0,0,0,1)
B = matrix(1,0,0,3,1,0,0,0,1)
sum = add(A,B)
diff = sub(A,B)
product = compose(sum,diff)
v = vector(1,2,3)
u = apply(product,v)
r = sub(u,v)
w = add(r,v)
assert w = u`)
  const code = workbench(p),
    result = evaluate(p)
  assert.deepEqual(result.checks, [true])
  const project = insertPhysics(code, code)
  const nodes = runProgram(project, 0.5)
  assert.equal(new Set(nodes.map((n) => n.name)).size, nodes.length)
  for (const [index, { name }] of p.nodes.entries()) {
    const suffix = 'T' + (index + 1) + '_' + name
    const hits = nodes.filter((n) => n.name === suffix || n.name.endsWith('_' + suffix))
    assert.equal(hits.length, 2, suffix)
    for (const n of hits) assert.deepEqual(n.value.map(String), result.values[name])
  }
})

test('unsafe arithmetic stays in TensorScript and a failing assertion is inspectable', () => {
  const p = compile(example.replace('add(Ax,Bx)', 'sub(Ax,Bx)'))
  const r = evaluate(p)
  assert.deepEqual(r.checks, [false])
  assert.deepEqual(r.values.right, ['7', '1', '-3'])
  assert.throws(
    () => workbench(compile('A = matrix(999999999999,0,0,0,1,0,0,0,1)\nB = compose(A,A)')),
    /exact Workbench range/,
  )
})

test('the dual route preserves the exact scalar and exposes the contracted column', () => {
  const p = compile(pullbackExample)
  const r = evaluate(p)
  assert.deepEqual(
    runProgram(workbench(p), 0)
      .slice(-4)
      .map((n) => n.value),
    [[4, 1, 1], [2, 7, 0], [11], [11]],
  )
  assert.equal(
    breakdown(
      p,
      r,
      p.nodes.find((n) => n.name === 'g'),
      1,
    ),
    'f[1] × A[1, 2] = 3 × 2 = 6\nf[2] × A[2, 2] = (-2) × 1 = -2\nf[3] × A[3, 2] = 1 × 3 = 3\ng[2] = 7',
  )
})

test('Jacobi call navigation leads to exact results and the projected schematic agrees', () => {
  const p = compile(functionExample),
    r = evaluate(p)
  const entries = calls(p)
  assert.deepEqual(
    entries.map((c) => c.name),
    ['first', 'second', 'third'],
  )
  assert.deepEqual(
    entries.map((c) => r.values[p.nodes[c.index].name][2]),
    ['0', '-4', '4'],
  )
  const projected = runProgram(workbench(p), 0)
  assert.equal(projected.length, p.nodes.length)
  for (const [i, n] of p.nodes.entries()) {
    const a = projected[i].value
    assert.deepEqual([a[0], a[1], a[3], a[4]].map(String), r.values[n.name])
  }
  assert.deepEqual(calls(compile(example)), [])
})

test('Ricci slices preserve exact offsets in a numerical sheet', () => {
  const p = compile(`space V = 2
# R^i_jkl = delta^i_k delta_jl - delta^i_l delta_jk
I : V -> V = matrix(1,0,0,1)
g : [V* V*] = tensor(1,0,0,1)
P = I[^i,_k] g[_j,_l] -> ^i,_j,_k,_l
Q = I[^i,_l] g[_j,_k] -> ^i,_j,_k,_l
R = sub(P,Q)
Ric = R[^i,_j,_i,_l] -> _j,_l
assert Ric = g`),
    r = evaluate(p)
  const n = p.nodes.find((n) => n.name === 'R')
  assert.deepEqual(runProgram(snapshot(p, n, r), 0)[0].value.map(String), r.values.R)
  assert.match(breakdown(p, r, p.nodes.at(-1), 0), /R\[2, 1, 2, 1\] = 1/)
})
