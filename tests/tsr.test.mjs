import { compileFields, isFieldSource } from '../src/tensorscript/fields/calculus.ts'
import { definitionGraph } from '../src/views/tsr-explorer.ts'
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

test('Definition explorer links nested local computations to checks and direct users', () => {
  const p = compile(functionExample)
  const { roots, users } = definitionGraph(p)
  assert.equal(roots.length, 1)
  const [check] = roots
  assert.equal(check.index, p.nodes.length)
  assert.deepEqual(
    check.children.map((b) => p.nodes[b.index].name),
    ['J', 'zero'],
  )
  const local = p.nodes.findIndex((n) => n.name === 'first.inner.AB')
  assert.deepEqual(
    [...users[local]].map((i) => p.nodes[i].name),
    ['first.inner'],
  )
  assert.equal(p.nodes[local].stack.length, 2)
})

test('Definition explorer keeps repeated operand positions with linear expansion', () => {
  const lines = ['a0 = matrix(1,0,0,0,1,0,0,0,1)']
  for (let i = 1; i <= 30; i++) lines.push(`a${i} = add(a${i - 1},a${i - 1})`)
  lines.push('unused = vector(1,2,3)')
  const { roots, users } = definitionGraph(compile(lines.join('\n')))
  assert.equal(roots.length, 2)
  let branch = roots[1]
  for (let i = 30; i > 0; i--) {
    const [primary, shared] = branch.children
    assert.deepEqual(shared, { index: i - 1, shared: true, children: [] })
    assert.deepEqual([...users[i - 1]], [i])
    branch = primary
  }
  assert.deepEqual(branch.children, [])
})

import { experiments } from '../src/tensorscript/experiments.ts'
import { lessons, mountExperiments } from '../src/views/tsr-experiments.ts'

test('all pinned definitions open on a computed target and restore the original draft', () => {
  const choose = {},
    restore = {},
    source = { value: 'unsaved' }
  const visited = []
  mountExperiments(
    choose,
    restore,
    source,
    () => {},
    (key) => {
      if (isFieldSource(source.value)) {
        const fields = compileFields(source.value)
        assert.ok(fields.nodes.some((n) => n.name === key))
        assert.ok(fields.checks.length && fields.checks.every((c) => c.pass))
        visited.push(key)
        return
      }
      const program = compile(source.value)
      if (symbolic(program)) {
        assert.ok(program.nodes.some((n) => n.name === key))
        assert.ok(derive(program).every((d) => !d.normal.length))
        visited.push(key)
        return
      }
      const result = evaluate(program)
      assert.ok(result.values[key])
      assert.ok(result.checks.length && result.checks.every(Boolean))
      visited.push(key)
    },
  )
  for (const id of Object.keys(experiments)) {
    choose.value = id
    choose.onchange()
    assert.equal(source.value, experiments[id])
    assert.equal(visited.at(-1), lessons[id][0])
  }
  assert.deepEqual(visited, [
    'nextX',
    'nextZ',
    'J',
    'twoG',
    'ab',
    'value',
    'actual',
    'left',
    'spacePart',
    'J',
    'left',
    'F',
    'H',
    'omega',
    'beta',
    'beta', // film
    'change',
    'Along',
  ])
  restore.onclick()
  assert.equal(source.value, 'unsaved')
  assert.ok(restore.disabled)
})

import { diagonalGrid } from '../src/views/tsr-dimensions.ts'
import { sweep } from '../src/tensorscript/sweep.ts'
test('diagonal tiles use the edited tensor and reproduce each selected trace', () => {
  for (const sign of [-1, 1]) {
    const src =
      sign === 1 ? experiments.dimension.replace('sub(direct', 'add(direct') : experiments.dimension
    for (const row of sweep(src, 'V', 'actual')) {
      const values = evaluate(compile(row.script)).values
      const grid = diagonalGrid(values.R, row.dimension)
      assert.equal(
        grid.reduce((s, v) => s + Number(v), 0),
        row.dimension * (row.dimension + sign),
      )
      assert.equal(grid[0], String(1 + sign))
      assert.equal(row.checks[0], sign === -1)
    }
  }
})

import { derive, symbolic } from '../src/tensorscript/symbolic.ts'
import { frame } from '../src/views/tsr-symbolic.ts'
test('symbolic replay cancels exactly two terms per step and leaves an edited identity open', () => {
  const source = experiments['symbolic-jacobi']
  const d = derive(compile(source)).at(-1)
  for (let step = 0; step <= 6; step++) {
    const state = frame(d, step)
    assert.equal(state.remaining, 12 - step * 2)
    assert.ok(state.next.every((i) => !state.removed.has(i)))
    assert.equal(state.next.length, step === 6 ? 0 : 2)
  }
  const changed = derive(compile(source.replace('sub(', 'add('))).at(-1)
  assert.equal(frame(changed, 0).remaining, 12)
  assert.equal(changed.pairs.length, 0)
  assert.ok(changed.normal.length)
})
