import test from 'node:test'
import assert from 'node:assert/strict'
import { chain, det, rank, parse, dot, mod, fmt } from './math.ts'
import fs from 'node:fs'
import vm from 'node:vm'
const m = (rows) => rows.map((r) => r.map((x) => [x, 0]))
const A = m([
    [2, 0, 0],
    [0, 1, 0],
    [0, 0, 1],
  ]),
  B = m([
    [1, 1, 0],
    [0, 1, 0],
    [0, 0, 1],
  ])
const nodes = [
  { id: 'A', m: m([[1], [1], [1]]), next: 'B' },
  { id: 'B', m: A, next: 'C' },
  { id: 'C', m: B, next: '' },
]
test('composition from any selection', () => {
  for (const a of nodes) assert.deepEqual(chain(nodes, a).m, m([[3], [1], [1]]))
  assert.notDeepEqual(dot(A, B), dot(B, A))
  assert.throws(() => dot(nodes[0].m, A))
})
test('trace and closed cycles', () => {
  const s = {
    id: 'S',
    m: m([
      [2, 1, 0],
      [0, 1, 1],
      [1, 0, 3],
    ]),
    next: 'S',
  }
  assert.deepEqual(chain([s], s).m, m([[6]]))
  const pair = [{ ...nodes[1] }, { ...nodes[2], next: 'B' }]
  for (const a of pair) assert.deepEqual(chain(pair, a).m, m([[4]]))
})
test('phase cancellation and bilinear pairing', () => {
  const row = [[parse('i'), parse('-i'), parse('1')]]
  assert.deepEqual(dot(row, m([[1], [1], [0]])), m([[0]]))
  assert.deepEqual(dot(row, [[[0, 1]], [[0, 0]], [[0, 0]]]), m([[-1]]))
  for (const z of ['i', '-i', '2-3i', '-0.5+0.2i', '1+i', '0'])
    assert.deepEqual(parse(fmt(parse(z))), parse(z))
  for (const bad of ['', 'NaN', '3+2', 'i+1', '1/2']) assert.throws(() => parse(bad))
})
test('rank collapse at two and recovery at three', () => {
  assert.equal(rank(A), 3)
  assert.equal(rank(A, 2), 2)
  assert.equal(rank(A, 3), 3)
  assert.deepEqual(det(A, 2), [0, 0])
  assert.equal(mod(-1, 5), 4)
  assert.equal(
    rank(
      m([
        [0, 0, 0],
        [0, 0, 0],
        [0, 0, 0],
      ]),
    ),
    0,
  )
})
test('all 512 binary 3x3 ranks agree with image cardinality', () => {
  for (let i = 0; i < 512; i++) {
    const M = m([0, 1, 2].map((j) => [0, 1, 2].map((k) => (i >> (j * 3 + k)) & 1)))
    const image = new Set()
    for (let v = 0; v < 8; v++)
      image.add(JSON.stringify(dot(M, m([[v & 1], [(v >> 1) & 1], [v >> 2]]), 2)))
    assert.equal(2 ** rank(M, 2), image.size)
  }
})
test('offline bundle syntax, inline fonts and controls', () => {
  const html = fs.readFileSync('Tensor Space.html', 'utf8')
  const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/gi)]
  assert.equal(scripts.length, 1)
  new vm.Script(scripts[0][1])
  assert.ok(html.includes('data:font/woff2;base64,'))
  assert.doesNotMatch(html, /<script src=|<link rel="stylesheet"|url\(fonts\//)
  const source = fs.readFileSync('main.ts', 'utf8')
  for (const [, id] of source.matchAll(/\$\('([\w]+)'\)/g))
    assert.ok((html + source).includes('id="' + id + '"'), id)
})
import {
  apply,
  compose,
  coordinates,
  determinant,
  fieldInfo,
  I,
  integral,
  inverse,
  maps,
  principal,
  product,
  pullback,
  standardMetric,
  torus,
} from './spaces.ts'
import { draw, camera, targets } from './projection.ts'
const diag = [
  [2, 0, 0],
  [0, 3, 0],
  [0, 0, 5],
]
const transform = (a) => ({ id: 'A', next: '', m: m(a) })
const approx = (a, b) => a.flat().forEach((v, i) => assert.ok(Math.abs(v - b.flat()[i]) < 1e-9))
test('one map, five spaces and three different kernels', () => {
  assert.equal(determinant(integral(diag)), 30)
  for (const [j, p] of [2, 3, 5].entries()) {
    const C = compose([transform(diag)], p)
    assert.deepEqual(fieldInfo(C, p), { rank: 2, size: p * p, fiber: p })
    assert.deepEqual(apply(C, I[j]), [0, 0, 0])
  }
  assert.throws(() => integral([[0.5, 0, 0], I[1], I[2]]))
  assert.throws(() => compose([transform([[0.5, 0, 0], I[1], I[2]])], 2))
})
test('probes read open maps in wire order, ignoring terminal vectors and loops', () => {
  const list = maps(nodes, 'A')
  assert.deepEqual(
    list.map((a) => a.id),
    ['B', 'C'],
  )
  assert.deepEqual(compose([]), I)
  assert.deepEqual(compose(list.slice(0, 1)), [[2, 0, 0], I[1], I[2]])
  assert.deepEqual(compose(list), [[2, 1, 0], I[1], I[2]])
  assert.deepEqual(maps([{ ...transform(I), next: 'A' }], 'A'), [])
})
test('coordinate change intertwines action and transforms the metric', () => {
  const P = [
    [1, 1, 1],
    [0, 2, 1],
    [1, 0, 1],
  ]
  approx(product(inverse(P), P), I)
  const D = coordinates(diag, P)
  approx(product(P, D), product(diag, P))
  approx(pullback(pullback(standardMetric, P), D), pullback(pullback(standardMetric, diag), P))
  assert.throws(() => inverse([I[0], I[0], I[2]]))
})
test('Lorentz invariance, mixed inertia, degenerate limit and principal axes', () => {
  const boost = [
    [1.25, 0, 0.75],
    [0, 1, 0],
    [0.75, 0, 1.25],
  ]
  approx(pullback(standardMetric, boost), standardMetric)
  assert.deepEqual(principal(standardMetric).signature, [2, 1, 0])
  assert.deepEqual(
    principal(pullback(standardMetric, [I[0], I[1], [0, 0, 0]])).signature,
    [2, 0, 1],
  )
  const G = [
    [0, 1, 0],
    [1, 0, 0],
    [0, 0, 2],
  ]
  const { values, signature, frame } = principal(G)
  assert.deepEqual(signature, [2, 1, 0])
  approx(
    pullback(G, frame),
    I.map((r, i) => r.map((x) => x * values[i])),
  )
})
test('torus action descends through the periodic square and respects composition', () => {
  const C = [[2, 1, 0], [1, 1, 0], I[2]]
  approx(torus(C, 0.1, 0.9), torus(C, -1.9, 3.9))
  approx(torus(C, ...torus(C, 0.3, 0.7)), torus(product(C, C), 0.3, 0.7))
  assert.throws(() => torus([I[0], I[1], [1, 0, 1]], 0.1, 0.4))
})
test('all projection routines produce finite coordinates on a recording surface', () => {
  globalThis.devicePixelRatio = 1
  for (const target of targets) {
    let count = 0
    const record = (...args) => {
      assert.ok(args.every(Number.isFinite))
      count++
    }
    const ctx = {
      arc: record,
      lineTo: record,
      beginPath() {},
      stroke() {},
      fill() {},
      scale() {},
      fillText() {},
    }
    const canvas = { clientWidth: 380, clientHeight: 245, getContext: () => ctx }
    assert.ok(draw(canvas, camera(target), [transform(diag)], I, standardMetric, true, 2).length)
    assert.ok(count > 0, target)
  }
})
test('standalone artifact contains lab controls and no duplicate element IDs', () => {
  const html = fs.readFileSync('Tensor Space.html', 'utf8').split('<script>')[0]
  const ids = [...html.matchAll(/ id="([^"]+)"/g)].map((m) => m[1])
  assert.equal(ids.length, new Set(ids).size)
  for (const [, id] of fs
    .readFileSync('lab.ts', 'utf8')
    .matchAll(/(?:el|input|select)\('([\w]+)'\)/g))
    assert.ok(ids.includes(id), id)
  assert.ok(html.includes('#cards.three'))
})
import { validate } from './lab.ts'
test('projection settings round-trip and reject invalid imported data', () => {
  const state = {
    open: true,
    basis: I,
    metric: standardMetric,
    views: [camera('Sphere')],
    step: -1,
    linked: true,
    original: true,
    density: 4,
  }
  assert.deepEqual(validate(JSON.parse(JSON.stringify(state))), state)
  assert.throws(() => validate({ ...state, views: [camera('unexpected')] }))
  assert.throws(() => validate({ ...state, metric: [[1, 2, 0], I[1], I[2]] }))
  assert.throws(() => validate({ ...state, basis: [I[0], I[0], I[2]] }))
})
