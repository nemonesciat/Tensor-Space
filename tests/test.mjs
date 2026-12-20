import test from 'node:test'
import assert from 'node:assert/strict'
import { chain, det, rank, parse, dot, mod, fmt } from '../src/algebra/math.ts'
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
} from '../src/algebra/spaces.ts'
import { draw, camera, targets } from '../src/geometry/projection.ts'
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
    .readFileSync('src/views/lab.ts', 'utf8')
    .matchAll(/(?:el|input|select)\('([\w]+)'\)/g))
    assert.ok(ids.includes(id), id)
  assert.ok(html.includes('#cards.three'))
})
import { validate } from '../src/views/lab.ts'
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
import {
  contract,
  entry,
  combine,
  edit,
  decompose,
  preset,
  range,
  initial,
  validateCurve,
} from '../src/geometry/curvature.ts'
import katex from 'katex'
const zero6 = combine(() => 0)
const basis20 = []
for (let i = 0; i < 6; i++)
  for (let j = i; j < 6; j++) if (i !== 2 || j !== 3) basis20.push(edit(zero6, i, j, 1))
test('20 generators and examples satisfy pair symmetries and first Bianchi for all 256 tuples', () => {
  assert.equal(basis20.length, 20)
  for (const m of [...basis20, ...[0, 1, 2, 3, 4].map(preset)]) {
    for (const a of [m, ...decompose(m).parts]) {
      for (const i of range)
        for (const j of range)
          for (const k of range)
            for (const l of range) {
              const x = entry(a, i, j, k, l)
              assert.ok(
                x === -entry(a, j, i, k, l) &&
                  x === -entry(a, i, j, l, k) &&
                  x === entry(a, k, l, i, j),
              )
              assert.ok(Math.abs(x + entry(a, i, k, l, j) + entry(a, i, l, j, k)) < 1e-12)
            }
    }
  }
})
test('decomposition reconstructs curvature, is orthogonal, and separates contractions', () => {
  for (const m of [...basis20, preset(0)]) {
    const { parts, E, scalar } = decompose(m)
    approx(
      combine((i, j) => parts.reduce((s, a) => s + a[i][j], 0)),
      m,
    )
    approx(contract(parts[0]), Array(4).fill([0, 0, 0, 0]))
    approx(contract(parts[1]), E)
    approx(
      contract(parts[2]),
      range.map((i) => range.map((j) => (i === j ? scalar / 4 : 0))),
    )
    for (let i = 0; i < 3; i++)
      for (let j = 0; j < i; j++)
        assert.ok(
          Math.abs(parts[i].flat().reduce((s, x, k) => s + x * parts[j].flat()[k], 0)) < 1e-10,
        )
  }
})
test('constant curvature has scalar 12, pure Weyl and trace-free Ricci have no contamination', () => {
  assert.equal(decompose(preset(1)).scalar, 12)
  for (const [n, part] of [
    [1, 2],
    [2, 0],
    [3, 1],
  ]) {
    decompose(preset(n)).parts.forEach((a, i) => approx(a, i === part ? preset(n) : zero6))
  }
})
test('curvature settings survive serialization and reject invalid Bianchi data', () => {
  const data = initial()
  assert.deepEqual(validateCurve(JSON.parse(JSON.stringify(data))), data)
  data.m[2][3] = data.m[3][2] = 4
  assert.throws(() => validateCurve(data))
})
test('formula indices are individually addressable in KaTeX', () => {
  const html = katex.renderToString(
    'A^{\\htmlClass{wireidx idx0}{i}}_{\\htmlClass{wireidx idx1}{j}}',
    { trust: (ctx) => ctx.command === '\\htmlClass', strict: false },
  )
  assert.match(html, /wireidx idx0/)
  assert.match(html, /wireidx idx1/)
})
import { sectional } from '../src/geometry/curvature.ts'
test('rotating planes recover sectional entries, mixed terms and orientation symmetry', () => {
  const a = preset(0)
  assert.equal(sectional(a, 1, 0, 2, 0), 4)
  approx(
    [
      sectional(a, 1, 0, 2, Math.PI / 2),
      sectional(a, 1, 0, 2, Math.PI / 4),
      sectional(a, 1, 0, 2, Math.PI),
    ],
    [1, 4, 4],
  )
  for (let n = 0; n <= 180; n++)
    assert.ok(Math.abs(sectional(preset(1), 0, 1, 2, (n * Math.PI) / 180) - 1) < 1e-12)
})
import { tidal, propagator } from '../src/geometry/deviation.ts'
import { signs } from '../src/geometry/curvature.ts'
test('Lorentzian decomposition and optical traces on all 20 generators', () => {
  for (const m of [...basis20, ...[0, 1, 2, 3, 4].map((n) => preset(n, true))]) {
    const { parts, ric, scalar, E } = decompose(m, true)
    approx(
      combine((i, j) => parts.reduce((s, a) => s + a[i][j], 0)),
      m,
    )
    approx(contract(parts[0], true), Array(4).fill([0, 0, 0, 0]))
    approx(contract(parts[1], true), E)
    approx(
      contract(parts[2], true),
      range.map((i) => range.map((j) => (i === j ? (signs(true)[i] * scalar) / 4 : 0))),
    )
    for (const light of [true, false]) {
      const T = tidal(m, light),
        W = tidal(parts[0], light)
      const tr = ric[3][3] + (light ? ric[0][0] + 2 * ric[0][3] : 0)
      assert.ok(Math.abs(T[0][0] + T[1][1] + T[2][2] - tr) < 1e-10)
      assert.ok(Math.abs(W[0][0] + W[1][1] + W[2][2]) < 1e-10)
      if (light) {
        approx(
          tidal(parts[2], true),
          I.map((r) => r.map(() => 0)),
        )
        approx(tidal(parts[1], true), [
          [tr / 2, 0, 0],
          [0, tr / 2, 0],
          [0, 0, 0],
        ])
      }
    }
  }
  for (const [n, k] of [
    [1, 2],
    [2, 0],
    [3, 1],
  ])
    approx(decompose(preset(n, true), true).parts[k], preset(n, true))
})
test('Jacobi propagator solves the initial-value problem, including non-diagonal tides', () => {
  const T = [
      [0, 1, 0],
      [1, 0, 0],
      [0, 0, 0],
    ],
    P = propagator(T),
    t = 0.89
  approx(P(0), I)
  const c = (Math.cos(t) + Math.cosh(t)) / 2,
    s = (Math.cos(t) - Math.cosh(t)) / 2
  approx(P(t), [
    [c, s, 0],
    [s, c, 0],
    [0, 0, 1],
  ])
  approx(P(-t), P(t))
  approx(propagator(tidal(preset(1, true), true))(1.5), I)
  approx(
    propagator(tidal(preset(1, true), false))(1),
    I.map((r) => r.map((x) => x * Math.cosh(1))),
  )
  approx(
    propagator([
      [1, 0, 0],
      [0, 1, 0],
      [0, 0, 0],
    ])(Math.PI / 2),
    [
      [0, 0, 0],
      [0, 0, 0],
      [0, 0, 1],
    ],
  )
})
import { formExample } from '../src/proofs/proof.ts'
test('ordered readouts, exterior derivative and Cartan identity along two flows', () => {
  for (let a = -3; a <= 3; a++)
    for (const x of [
      [1, 0],
      [0, 1],
      [2, -3],
    ])
      for (const shear of [true, false]) {
        const at = (t) => formExample(a, x, shear, t)
        const { q, d, lie, interior, exact, M } = at(0)
        assert.equal(q, 2 * (x[0] + x[1]) ** 2)
        assert.equal(d, 2 * a)
        assert.equal(
          fieldInfo(
            [
              [...M[0], 0],
              [...M[1], 0],
              [0, 0, 0],
            ].map((r) => r.map((v) => mod(v, 2))),
            2,
          ).rank,
          a % 2 ? 2 : 0,
        )
        approx(
          lie,
          interior.map((z, i) => z + exact[i]),
        )
        const h = 1e-5
        at(h).pullback.forEach((z, i) =>
          assert.ok(Math.abs((z - at(-h).pullback[i]) / (2 * h) - lie[i]) < 1e-7),
        )
      }
})
import { formPaths, exterior } from '../src/proofs/proof.ts'
test('exterior paths cancel in every degree with opposite signs', () => {
  for (let p = 0; p <= 4; p++) {
    const { first, second } = formPaths(p)
    assert.equal(first.length, 4 - p)
    assert.equal(second.flat().length, (4 - p) * (3 - p) || 0)
    const sums = new Map()
    for (const t of second.flat()) {
      const k = JSON.stringify([t.factors, t.legs])
      sums.set(k, (sums.get(k) || 0) + t.coeff)
    }
    assert.ok([...sums.values()].every((x) => x === 0))
  }
  assert.equal(exterior({ coeff: 1, legs: [1, 3], factors: [2] })[0].coeff, -1)
})
test('legacy curvature files default to Euclidean and signature is validated', () => {
  const c = initial()
  delete c.lorentz
  assert.equal(validateCurve(c).lorentz, false)
  assert.equal(validateCurve({ ...c, lorentz: true }).lorentz, true)
  assert.throws(() => validateCurve({ ...c, lorentz: 'yes' }))
})
import { exampleSheet, replay } from '../src/geometry/diagonal.ts'
test('a proof consumes every term once and ordered slots produce a witness', () => {
  const s = exampleSheet()
  const initial = replay(s)
  assert.equal(initial.complete, false)
  s.moves = initial.groups
  assert.equal(replay(JSON.parse(JSON.stringify(s))).complete, true)
  assert.throws(() => replay({ ...s, question: 'ordered' }))
  assert.throws(() => replay({ ...s, moves: [...s.moves, [1]] }))
  assert.throws(() => replay({ ...s, moves: [[1, 2]] }))
  assert.throws(() => replay({ ...s, right: Array(9).fill('1') }))
  assert.throws(() => replay({ ...s, modulus: '1' }))
  const ordered = replay({ ...s, question: 'ordered', moves: [] })
  assert.deepEqual(ordered.witness, { x: [1, 0, 0], y: [0, 1, 0], left: 2n, right: 3n })
})
test('all 512 binary matrices agree with exhaustive diagonal and ordered tests', () => {
  for (let mask = 0; mask < 512; mask++)
    for (const question of ['diagonal', 'ordered']) {
      const s = {
        ...exampleSheet(),
        left: Array(9).fill('0'),
        right: Array.from({ length: 9 }, (_, k) => String((mask >> k) & 1)),
        question,
        modulus: '2',
      }
      const r = replay(s)
      let valid = true
      for (let x = 0; x < 8; x++)
        for (let y = 0; y < 8; y++) {
          if (question === 'diagonal' && x !== y) continue
          let sum = 0
          for (let i = 0; i < 3; i++)
            for (let j = 0; j < 3; j++)
              sum += ((x >> i) & 1) * ((y >> j) & 1) * Number(s.right[3 * i + j])
          if (sum % 2) valid = false
        }
      assert.equal(!r.witness, valid)
      if (valid) assert.ok(replay({ ...s, moves: r.groups }).complete)
    }
})
test('torsion exposes a diagonal obstruction and large integers remain exact', () => {
  const s = exampleSheet()
  s.left = Array(9).fill('0')
  s.right = s.left.slice()
  s.right[0] = '2'
  s.modulus = '4'
  assert.equal(replay(s).witness.right, 2n)
  s.modulus = '0'
  s.right[0] = '0'
  s.right[1] = '9'.repeat(60)
  s.right[3] = '-' + s.right[1]
  assert.equal(replay(s).witness, null)
  s.right[3] = String(BigInt(s.right[3]) + 1n)
  assert.equal(replay(s).witness.right, 1n)
  assert.throws(() => replay({ ...s, right: Array(9).fill('<img>') }))
})
import { statement, outline, products } from '../src/proofs/lean-reader.ts'
test('Lean export preserves the tensor application, theorem references and axioms', () => {
  const d = statement(JSON.parse(fs.readFileSync('gen_tensor.json', 'utf8')))
  assert.equal(d.name, 'ATG.gen_tensor')
  assert.equal(d.goal.head, 'Eq')
  assert.equal(d.goal.args[0].args[1].head, 'ATG.tensor')
  assert.equal(d.goal.args[1].head, 'HMul.hMul')
  assert.ok(d.references.some((t) => t.name === 'ATG.gen_shift'))
  assert.ok(!d.axioms.includes('sorryAx'))
  assert.throws(() => statement({ ...d, goal: { ...d.goal, args: [null] } }))
  assert.deepEqual(
    products([0, 1, 2], [0, 1, 1]).map((t) => t.degree),
    [0, 1, 2, 1, 2, 3, 1, 2, 3],
  )
  assert.deepEqual(products([], [1]), [])
})
test('source outline filters nested comments and records tactic line numbers', () => {
  const ds = outline(
    '/- /- theorem false -/\ntheorem hidden -/\n-- lemma lost\ntheorem visible : True := by\n  exact True.intro\nlemma next : True := by\n  simp',
  )
  assert.deepEqual(
    ds.map((d) => d.name),
    ['visible', 'next'],
  )
  assert.equal(ds[0].tactics[0].line, 5)
})
import {
  smith,
  determinantZ,
  valuation,
  profile,
  flatten,
  branch,
  cayley,
  slotProof,
} from '../src/algebra/exact.ts'
import { readPoints, models, expression, sample, compile, unit } from '../src/algebra/model.ts'
import { lessons } from '../src/library/lessons.ts'
import { initialVertex, validateVertex } from '../src/views/vertex.ts'
test('raw modular zero cases and exact integer rank near degeneracy', () => {
  for (const p of [2, 3, 5, 7, 11]) {
    assert.equal(rank(m(I.map((r) => r.map((x) => x * p))), p), 0)
    assert.equal(rank(m([[p], [-p], [p * 3]]), p), 0)
    assert.equal(rank(m([[p, p, p]]), p), 0)
  }
  const a = [
    [999999, 999998, 0],
    [1000000, 999999, 0],
    [0, 0, 1],
  ]
  assert.equal(rank(m(a)), 3)
  assert.equal(determinantZ(a.map((r) => r.map(BigInt))), 1n)
})
test('Smith factors and first visible precision, including permanent loss', () => {
  const matrix = [
    [2n, 2n, 0n],
    [2n, 6n, 0n],
    [0n, 0n, 8n],
  ]
  assert.deepEqual(smith(matrix), [2n, 4n, 8n])
  assert.deepEqual(profile(matrix, 2, 2).visible, [1, 2, 2])
  assert.equal(valuation(0n, 2), Infinity)
  assert.deepEqual(
    smith([
      [0n, 0n, 0n],
      [0n, 0n, 0n],
      [0n, 0n, 0n],
    ]),
    [0n, 0n, 0n],
  )
  assert.deepEqual(
    smith([
      [2n, 0n, 0n],
      [0n, 3n, 0n],
      [0n, 0n, 5n],
    ]),
    [1n, 1n, 30n],
  )
  assert.deepEqual(
    smith([
      [0n, -2n, 4n, 6n],
      [0n, -4n, 8n, 12n],
    ]),
    [2n, 0n],
  )
})
test('all 256 binary vertices reconstruct each slot, all three flattenings and diagonal comparison', () => {
  const vs = [
    [0n, 0n],
    [0n, 1n],
    [1n, 0n],
    [1n, 1n],
  ]
  for (let n = 0; n < 256; n++) {
    const t = Array.from({ length: 8 }, (_, i) => BigInt((n >> i) & 1))
    for (let axis = 0; axis < 3; axis++) {
      const [a, b] = flatten(t, axis)
      const expected = [a, b].filter((row) => row.some(Boolean)).map((row) => String(row))
      assert.equal(profile([a, b], 2, 3).rank, new Set(expected).size)
    }
    for (let i = 0; i < 2; i++)
      for (let j = 0; j < 2; j++)
        assert.deepEqual(branch(t, vs[2 - i], vs[2 - j]), [t[2 * i + j], t[4 + 2 * i + j]])
    const other = t.slice().reverse(),
      same = (x, y) => branch(t, x, y).every((v, i) => (v - branch(other, x, y)[i]) % 2n === 0n)
    const proof = slotProof(t, other, 2)
    assert.equal(
      proof.diagonal,
      vs.every((x) => same(x, x)),
    )
    assert.equal(
      proof.ordered,
      vs.every((x) => vs.every((y) => same(x, y))),
    )
  }
})
test('catalog and exact W, GHZ, alternating and multiplication examples', () => {
  assert.equal(lessons.length, new Set(lessons.map((l) => l.id)).size)
  const get = (id) => lessons.find((l) => l.id === id).t.map(BigInt)
  for (const l of lessons.filter((l) => l.t)) {
    assert.equal(l.t.length, 8)
    validateVertex({ ...initialVertex(), t: l.t.map(String) })
  }
  for (let i = -4n; i <= 4n; i++) {
    const w = get('w')
    w[7] = i
    assert.equal(cayley(w), 4n * i)
  }
  assert.equal(cayley(get('ghz')), 1n)
  assert.deepEqual(branch(get('alternating'), [9n, 3n], [9n, 3n]), [0n, 0n])
  assert.deepEqual(branch(get('complex'), [0n, 1n], [0n, 1n]), [-1n, 0n])
  assert.throws(() => validateVertex({ ...initialVertex(), t: ['bad'] }))
})
test('formula grammar, dependency order, domain and malformed plugin handling', () => {
  assert.equal(expression('-2^2 + 2^3^2', [])({}), 508)
  assert.equal(expression('sqrt(4)+sin(pi/2)', [])({}), 3)
  for (const s of ['constructor(1)', 'x.foo', 'window', '1;2', '2pi', 'sin(', 'eval(1)', 'x=5'])
    assert.throws(() => expression(s, ['x']))
  assert.throws(() => compile({ ...models.sphere, vars: 'a = b\nb = 3' }))
  assert.throws(() => compile({ ...models.sphere, res: 1000 }))
  assert.throws(() => sample({ ...models.mobius, density: '1/0' }))
  assert.throws(() => readPoints('x,y,z\n1,2,'))
})
test('all surface modules and example plugin return finite meshes at slider extremes', () => {
  const plugin = JSON.parse(fs.readFileSync('examples/fluted-torus.json', 'utf8'))
  for (const m of [...Object.values(models), plugin])
    for (const t of [-2, 0, 2]) {
      const r = sample({ ...m, t, res: 16 })
      assert.equal(r.faces.length, 16 * 16 * 6)
      assert.ok(Number.isFinite(r.area) && Number.isFinite(r.integral))
    }
  const torus = sample({ ...models.toroidal, res: 96 })
  assert.ok(Math.abs(torus.area / (4 * Math.PI ** 2 * 1.5 * 0.55) - 1) < 0.001)
  assert.equal(torus.area, torus.integral)
  const sphere = sample({ ...models.sphere, t: 0, res: 96 })
  assert.ok(Math.abs(sphere.area / (4 * Math.PI) - 1) < 0.001)
})
test('XYZ import and pointwise tensor action with functional', () => {
  const p = readPoints('x,y,z\n1,2,3\n-1,0,4')
  const r = sample(
    { ...models.ripple, tensor: ['x', '0', '0', '0', '3', '0', '0', '0', '1'], density: 'Y^2' },
    p,
  )
  assert.deepEqual(
    r.vertices.map((v) => v.q),
    [
      [1, 6, 3],
      [1, 0, 4],
    ],
  )
  assert.equal(r.integral, 36)
  const helix = readPoints(fs.readFileSync('examples/helix.csv', 'utf8'))
  assert.equal(helix.length, 301)
  assert.equal(sample({ ...models.mobius, tensor: unit }, helix).integral, 301)
})
test('named data columns supply variables and weighted functionals', () => {
  const m = JSON.parse(fs.readFileSync('examples/weighted.json', 'utf8'))
  const rows = readPoints(fs.readFileSync('examples/measurements.csv', 'utf8'))
  assert.equal(sample(m, rows).integral, 30.5)
  assert.throws(() => sample(m))
  assert.throws(() => readPoints('x,y,z,z\n1,2,3,4'))
  assert.throws(() => readPoints('x,y,z,height\n1,2,3'))
})
test('standalone file contains all static workbench controls', () => {
  const html = fs.readFileSync('Tensor Space.html', 'utf8').split('<script>')[0]
  for (const path of [
    'src/views/model-ui.ts',
    'src/views/ambient-ui.ts',
    'src/views/bench-ui.ts',
    'src/views/studio.ts',
    'src/views/sheet-ui.ts',
    'src/views/probe-ui.ts',
    'src/views/walk-ui.ts',
    'src/views/library.ts',
    'src/views/vertex.ts',
  ]) {
    const src = fs.readFileSync(path, 'utf8')
    for (const [, name] of src.matchAll(/(?:\$|input|f)\('([a-zA-Z][\w]+)'\)/g)) {
      if (name !== 'smith') assert.ok((html + src).includes('id="' + name + '"'), name)
    }
  }
})
import { imageSizes, outputGrid } from '../src/algebra/exact.ts'

test('issue 1 raw vector and matrix reduce before the zero test', () => {
  assert.equal(rank(m([[2], [4], [6]]), 2), 0)
  assert.equal(
    rank(
      m([
        [2, 0, 0],
        [0, 2, 0],
        [0, 0, 2],
      ]),
      2,
    ),
    0,
  )
})

test('linear image and fibre sizes match explicit residue counts for maps and flattenings', () => {
  for (const a of [
    [
      [2n, 2n, 0n],
      [2n, 6n, 0n],
      [0n, 0n, 0n],
    ],
    [
      [2n, 0n, 0n, 0n],
      [0n, 0n, 0n, 4n],
    ],
    [
      [-2n, 3n, 1n, 1n],
      [4n, 0n, -2n, 5n],
    ],
  ]) {
    for (const { modulus, image, perOutput } of imageSizes(a, 2, 3)) {
      const bins = new Map()
      for (let i = 0n; i < modulus ** BigInt(a[0].length); i++) {
        const key = a
          .map(
            (row) =>
              ((row.reduce((s, c, j) => s + c * ((i / modulus ** BigInt(j)) % modulus), 0n) %
                modulus) +
                modulus) %
              modulus,
          )
          .join(',')
        bins.set(key, (bins.get(key) ?? 0n) + 1n)
      }
      assert.equal(BigInt(bins.size), image)
      assert.ok([...bins.values()].every((n) => n === perOutput))
    }
  }
  assert.equal(
    imageSizes(
      [
        [1n, 0n, 0n],
        [0n, 1n, 0n],
        [0n, 0n, 1n],
      ],
      11,
      8,
    ).at(-1).image,
    11n ** 24n,
  )
})
test('each output cell agrees with direct contraction and its witnesses replay', () => {
  const big = 999999999999999999n
  const tensors = [
    [-big, big - 1n, 0n, 5n, 3n, -1n, 2n, big],
    ...lessons.filter((l) => l.t).map((l) => l.t.map(BigInt)),
  ]
  for (const t of tensors)
    for (const q of [2, 3, 4, 8]) {
      const grid = outputGrid(t, q)
      const residue = (v) => Number(((v % BigInt(q)) + BigInt(q)) % BigInt(q))
      const counts = grid.cells.map(() => [0, 0])
      const vs = Array.from({ length: q * q }, (_, i) => [BigInt(Math.floor(i / q)), BigInt(i % q)])
      for (const x of vs)
        for (const y of vs) {
          const [a, b] = branch(t, x, y).map(residue)
          counts[a + q * b][0]++
          if (x === y) counts[a + q * b][1]++
        }
      grid.cells.forEach(({ z, pairs, equal, witness, diagonal }, i) => {
        assert.deepEqual([pairs, equal], counts[i])
        assert.equal(!!witness, !!pairs)
        assert.equal(!!diagonal, !!equal)
        if (witness)
          assert.deepEqual(branch(t, ...witness.map((v) => v.map(BigInt))).map(residue), z)
        if (diagonal)
          assert.deepEqual(branch(t, diagonal.map(BigInt), diagonal.map(BigInt)).map(residue), z)
      })
    }
  assert.throws(() => outputGrid(tensors[0], 17))
})
test('precision reveals delayed area and the difference between squares and products', () => {
  const grid = (id, q) => outputGrid(lessons.find((l) => l.id === id).t.map(BigInt), q)
  assert.equal(grid('delayed', 2).independent, 1)
  assert.equal(grid('delayed', 4).independent, 2)
  assert.equal(grid('delayed', 4).diagonal, 1)
  assert.equal(grid('squares', 8).diagonal, 9)
  assert.equal(grid('squares', 8).independent, 64)
  assert.equal(grid('squares', 8).cells[2].equal, 0)
  for (const q of [2, 4, 8, 16]) {
    const a = grid('weighted', q),
      b = grid('mixedcopy', q)
    for (const {
      z: [u, v],
      equal,
      pairs,
    } of a.cells) {
      const shifted = b.cells[((u + v) % q) + v * q]
      assert.equal(shifted.equal, equal)
      assert.equal(shifted.pairs, pairs)
    }
  }
})
import {
  ambientField,
  interpolate,
  lattice,
  localProbe,
  networkField,
} from '../src/geometry/ambient.ts'
test('ambient twist transports the probe and includes spatial derivatives in the volume', () => {
  const twist = ambientField({ ...models.helicoid, t: 1 })
  const p = [1, 0, 0]
  assert.deepEqual(interpolate(twist, 0)(p), p)
  const probe = localProbe(twist, p)
  assert.ok(Math.abs(probe.lengths[1] - Math.sqrt(2)) < 1e-7)
  assert.ok(Math.abs(probe.signedVolume - 1) < 1e-7)
  const turn = twist([1, Math.PI / 2, 0])
  assert.ok(Math.abs(turn[0]) < 1e-10 && Math.abs(turn[2] - 1) < 1e-10)
  assert.ok(
    Math.abs(localProbe(interpolate(twist, 0.5), [1, Math.PI / 2, 0]).signedVolume - 0.5) < 1e-7,
  )
})
test('ambient fields omit unused chart values and refuse undefined extensions', () => {
  const base = { ...models.mobius, vars: 'a = 1+u\nb = 2*a\nc = t+1', density: 'sqrt(-1)' }
  assert.deepEqual(ambientField({ ...base, tensor: ['c', ...unit.slice(1)] })([2, 3, 4]), [3, 3, 4])
  for (const expr of ['u', 'b', 'col_gain', 'x+v']) {
    assert.throws(() => ambientField({ ...base, tensor: [expr, ...unit.slice(1)] }), /depends/)
  }
})
test('real open network acts on ambient coordinates in flow order, including singular maps', () => {
  const a = {
    id: 'A',
    next: 'B',
    m: m([
      [1, 1, 0],
      [0, 1, 0],
      [0, 0, 1],
    ]),
  }
  const b = {
    id: 'B',
    next: '',
    m: m([
      [-2, 0, 0],
      [0, 1, 0],
      [0, 0, 1],
    ]),
  }
  const c = networkField([b, a], 'B')
  assert.equal(c.path, 'A → B')
  assert.deepEqual(
    c.stages.map((s) => s.path),
    ['Input', 'A', 'A → B'],
  )
  assert.deepEqual(
    c.stages.map((s) => ambientField({ ...models.mobius, tensor: s.tensor })([1, 2, 3])),
    [
      [1, 2, 3],
      [3, 2, 3],
      [-6, 2, 3],
    ],
  )
  const field = ambientField({ ...models.mobius, tensor: c.tensor })
  assert.deepEqual(field([1, 2, 3]), [-6, 2, 3])
  assert.ok(Math.abs(localProbe(field, [1, 2, 3]).signedVolume + 2) < 1e-7)
  b.m[2][2][0] = 0
  const collapse = ambientField({ ...models.mobius, tensor: networkField([a, b], 'A').tensor })
  assert.equal(localProbe(collapse, [1, 2, 3]).signedVolume, 0)
  b.m[0][1][1] = 1
  assert.throws(() => networkField([a, b], 'A'), /imaginary/)
  b.next = 'A'
  assert.throws(() => networkField([a, b], 'A'), /open chain/)
})
test('volume samples form bounded independent segments for every built-in model', () => {
  const { points, indices, kinds } = lattice()
  assert.equal(points.length, kinds.length)
  assert.ok(points.every((p) => p.every((x) => Math.abs(x) <= 3)))
  for (let i = 0; i < indices.length; i += 2) {
    const a = indices[i],
      b = indices[i + 1]
    assert.equal(b, a + 1)
    assert.equal(kinds[a], kinds[b])
  }
  for (const model of Object.values(models)) {
    const field = ambientField(model)
    assert.ok(points.every((p) => field(p).every(Number.isFinite)))
  }
})
import { journey, defaultWalk, readWalk } from '../src/geometry/journey.ts'
test('octant route transports e₁ to e₂ and back under reversal', () => {
  const a = journey({ ...defaultWalk, progress: 1 })
  assert.ok(Math.abs(a.area - Math.PI / 2) < 1e-12)
  assert.ok(a.vector.distanceTo(a.flags[2]) < 1e-12)
  assert.ok(Math.abs(a.perimeter - (3 * Math.PI) / 2) < 1e-12)
  const r = journey({ ...defaultWalk, progress: 1, reverse: true })
  assert.ok(Math.abs(a.bearing + r.bearing) < 1e-12)
  assert.ok(Math.abs(a.bearing - Math.PI / 2) < 1e-12)
})
test('spherical transport, angular excess and independent solid-angle area agree', () => {
  for (const b of [35, 61, 90])
    for (const c of [35, 78, 90])
      for (const opening of [30, 66, 90, 105])
        for (const radius of [0.5, 2, 5])
          for (const reverse of [true, false]) {
            const w = { ...defaultWalk, b, c, opening, radius, reverse }
            const trip = journey(w)
            assert.ok(Math.abs(trip.rotation - trip.predicted) < 1e-11)
            assert.ok(Math.abs(trip.excess - Math.abs(trip.predicted)) < 1e-11)
            for (const progress of [...trip.stops, 0.15, 0.48, 0.91]) {
              const j = journey({ ...w, progress })
              assert.ok(Math.abs(j.vector.dot(j.point)) < 1e-12)
              assert.ok(Math.abs(j.vector.length() - 1) < 1e-12)
              assert.ok(j.local(j.point).length() < 1e-12)
              for (const target of j.flags) {
                const d = Math.atan2(j.point.clone().cross(target).length(), target.dot(j.point))
                assert.ok(Math.abs(j.local(target).length() - d) < 1e-11)
              }
            }
            for (let i = 0; i < 2; i++)
              assert.ok(trip.legs[i].at(1).vector.distanceTo(trip.legs[i + 1].at(0).vector) < 1e-12)
          }
})
test('flat controls preserve the initial rays and give zero holonomy', () => {
  const w = { ...defaultWalk, opening: 52, b: 61, radius: 3 }
  const curved = journey(w)
  for (const progress of [0, 0.2, 0.5, 0.9, 1]) {
    const j = journey({ ...w, progress, surface: 'plane' })
    assert.ok(Math.abs(j.angles[0] - curved.angles[0]) < 1e-12)
    assert.ok(Math.abs(j.legs[0].end - curved.legs[0].end) < 1e-12)
    assert.ok(Math.abs(j.excess) < 1e-12)
    assert.equal(j.rotation, 0)
    assert.equal(j.bearing, 0)
    assert.ok(j.area > 0)
  }
})
test('walk records round trip and reject invalid routes and times', () => {
  const w = { ...defaultWalk, reverse: true, progress: 0.51 }
  assert.deepEqual(readWalk(JSON.parse(JSON.stringify(w))), w)
  for (const patch of [
    { b: 0 },
    { radius: Infinity },
    { surface: 'other' },
    { progress: 1.3 },
    { opening: 180 },
    { reverse: 1 },
    { format: 'unknown' },
  ])
    assert.throws(() => readWalk({ ...w, ...patch }))
})
import { diagram } from '../src/views/walk-ui.ts'
test('both walk diagrams give finite SVG at every stop without a graphics context', () => {
  assert.equal(lessons.find((l) => l.id === 'walk').kind, 'walk')
  for (const surface of ['sphere', 'plane'])
    for (const reverse of [false, true])
      for (const local of [false, true]) {
        const w = { ...defaultWalk, surface, reverse }
        for (const progress of [...journey(w).stops, 0.51]) {
          const state = { ...w, progress }
          const svg = diagram(state, journey(state), local)
          assert.doesNotMatch(svg, /NaN|Infinity|undefined/)
          assert.equal(svg.match(/<text /g).length, 3)
          assert.equal(svg.match(/<g transform/g).length, 2)
        }
      }
})
import { operations, programs, project, reconnect, runProgram } from '../src/schematic/schematic.ts'
const outputs = (s, t = 0.5) => Object.fromEntries(runProgram(s, t).map((n) => [n.name, n.value]))
test('all schematic lessons execute across the slider and preserve their identities', () => {
  assert.deepEqual(
    Object.keys(programs).sort(),
    lessons
      .filter((l) => l.kind === 'bench')
      .map((l) => l.id)
      .sort(),
  )
  for (const t of [-2, -1.1, 0, 0.5, 1.6, 2]) {
    const dual = outputs(programs.duality, t)
    assert.ok(Math.abs(dual.error[0]) < 1e-12)
    const p = outputs(programs.projector, t)
    assert.deepEqual(p.once, p.twice)
    const pulse = outputs(programs.pulse, t)
    assert.ok(Math.abs(pulse.volume[0] - 1) < 1e-12)
    const x = outputs(programs.contraction, t)
    assert.deepEqual(x.out, [-1, 0, t])
    assert.deepEqual(x.check, x.out)
    const a = outputs(programs.order, t),
      b = outputs(programs.order.replace('compose(R, S)', 'compose(S, R)'), t)
    assert.ok(Math.abs(a.out[1] - b.out[1] - t) < 1e-12)
  }
})
test('each basis pair reads the correct entry of the three-index alternating tensor', () => {
  for (let i = 0; i < 3; i++)
    for (let j = 0; j < 3; j++) {
      const v = (k) => [0, 1, 2].map((r) => Number(r === k)).join(',')
      const x = outputs(
        programs.contraction
          .replace('t,0,1', v(i))
          .replace('b = vector(0,1,0)', 'b = vector(' + v(j) + ')'),
      )
      const expected = [0, 0, 0]
      if (i !== j) expected[3 - i - j] = (i + 1) % 3 === j ? 1 : -1
      assert.deepEqual(x.out, expected)
      assert.deepEqual(x.check, expected)
    }
})
test('typed rewiring updates the program, follows forward references, rejects cycles', () => {
  const source =
    'result = apply(A, x) # follow A\nx = vector(1,2,3)\ny = vector(3,2,1)\nA = stretch(1,2,3)'
  const changed = reconnect(source, 0, 'result', 1, 'y')
  assert.match(changed, /apply\(A, y\) # follow A/)
  assert.deepEqual(outputs(changed).result, [3, 4, 3])
  assert.throws(() => reconnect(source, 0, 'result', 1, 'A'), /Expected vector/)
  assert.throws(() => reconnect(source, 0, 'result', 1, 'result'), /Cycle/)
  assert.throws(() => reconnect(source, 0, 'result', 2, 'x'))
  assert.deepEqual(outputs(source).result, [1, 4, 9])
})
test('function calls, nested scalar syntax and operator library', () => {
  const v = outputs(
    'g(u) = u^2+t\ne = 7\nr = g(max(1e-3,2))\nA = stretch(1,2,4)\nB = inverse(A)\nC = transpose(B)\nx = vector(r,0,0)\ny = scale(2,x)\nz = add(x,y)\na = norm(z)\nb = trace(C)\nc = scalar(a+b)',
  )
  assert.equal(operations.size, 36)
  for (const key of ['asRow', 'asColumn', 'mul', 'scalarPlus', 'scalarMinus'])
    assert.ok(operations.has(key), key)
  assert.deepEqual(v.c, [15.25])
})
test('reject malformed schematics, unsafe expressions, singular maps and invalid files', () => {
  for (const s of [
    '',
    'x = 1\nx = 2',
    'x = unknown',
    'x = y\ny = x',
    'pi = 3',
    'x = sin(0); process.exit()',
    'x = globalThis',
    'x = 1/0',
    'x = vector(1,2)',
    'A = stretch(1,0,1)\nB = inverse(A)',
    'A = vector(1,2,3)\ny = pair(A,A)',
    'x = constructor(1)',
    'x = sqrt(-1)',
  ])
    assert.throws(() => runProgram(s, 0))
  const raw = {
    format: 'tensor-space.schematic/1',
    source: programs.contraction,
    t: 1,
    layout: { out: [31, 40] },
    cached: [999],
  }
  const scene = project(JSON.parse(JSON.stringify(raw)))
  assert.deepEqual(scene.layout.out, [31, 40])
  assert.ok(!('cached' in scene))
  assert.deepEqual(outputs(scene.source, scene.t).out, [-1, 0, 1])
  for (const patch of [{ t: 3 }, { format: 'bad' }, { layout: { out: [1, '2'] } }, { source: 4 }])
    assert.throws(() => project({ ...raw, ...patch }))
})
test('user functions are rewirable, with preview domains independent of call sites', () => {
  const code = 'f(u) = 1/u\ng(u) = u^2\na = 2\nb = f(a)'
  assert.deepEqual(outputs(code, 0).b, [0.5])
  const next = reconnect(code, 0, 'b', 0, 'g')
  assert.deepEqual(outputs(next, 0).b, [4])
  assert.throws(() => reconnect(code, 0, 'b', 0, 'a'), /Expected function/)
  assert.throws(() => runProgram(code.replace('f(a)', 'f(0)'), 0), /Undefined/)
})
import { expand, groupNodes, exportLibrary, importLibrary } from '../src/schematic/compounds.ts'
import { bracket } from '../src/schematic/schematic.ts'
test('Jacobi expansion keeps noncommutative words and cancels 12 terms in six pairs', () => {
  for (const t of [0, 0.3, 1, 2]) {
    const nodes = runProgram(programs.jacobi, t)
    const proof = expand(nodes, 'J')
    assert.equal(proof.terms.length, 12)
    assert.equal(proof.pairs.length, 6)
    assert.equal(proof.remaining.length, 0)
    assert.equal(new Set(proof.pairs.flat()).size, 12)
    assert.deepEqual(proof.pairs.map(([i]) => proof.terms[i].word.join('')).sort(), [
      'ABC',
      'ACB',
      'BAC',
      'BCA',
      'CAB',
      'CBA',
    ])
    for (const [i, j] of proof.pairs) {
      assert.deepEqual(proof.terms[i].word, proof.terms[j].word)
      assert.equal(proof.terms[i].sign, -proof.terms[j].sign)
    }
    assert.ok(nodes.at(-1).value.every((x) => Math.abs(x) < 1e-12))
  }
  const changed = programs.jacobi.replace('minus(xy,yx)', 'plus(xy,yx)')
  assert.equal(expand(runProgram(changed, 0.3), 'J').remaining.length, 12)
  const flat = runProgram(programs.commutator, 0)
  assert.ok(flat.find((n) => n.name === 'difference').value.every((x) => x === 0))
  assert.equal(expand(flat, 'difference').remaining.length, 2)
})
test('grouping infers typed boundaries and leaves connected outputs in place', () => {
  const next = groupNodes(programs.commutator, 1, ['ab', 'ba', 'difference'], 'Bracket')
  assert.match(next, /def Bracket\(A:map, B:map\) -> difference/)
  const multi = groupNodes(programs.commutator, 1, ['ab', 'ba'], 'Products')
  for (const t of [-1, 0, 0.42, 2]) {
    const old = outputs(programs.commutator, t)
    assert.deepEqual(outputs(next, t).difference, old.difference)
    assert.deepEqual(outputs(multi, t), old)
    assert.equal(expand(runProgram(next, t), 'difference').remaining.length, 2)
  }
  const v = 'x = vector(1,2,3)\na = 2*t\nb = scale(a,x)\nc = norm(b)'
  assert.deepEqual(outputs(groupNodes(v, 1, ['b'], 'Multiplier')), outputs(v))
  assert.throws(() => groupNodes(v, 1, ['x', 'c'], 'Cycle'), /Cycle/)
  assert.throws(() => groupNodes(v, 1, ['x'], 'add'))
})
test('nested compounds share definitions, allow scoped edits and replay after import', () => {
  const nested =
    bracket +
    '\ndef Twice(x:map,y:map) -> result\nfirst = Commutator(x,y)\nresult = Commutator(x,first)\nend'
  const base = 'A = shear(t)\nB = stretch(1,2,3)'
  const text = nested + '\n' + base + '\nM = Twice(A,B)\nN = Twice(B,A)'
  const graph = runProgram(text, 1)
  assert.equal(graph.at(-1).inner.at(-1).inner.at(-1).op, 'minus')
  assert.deepEqual(
    expand(graph, 'M').terms.map((x) => x.word.join('')),
    ['AAB', 'ABA', 'ABA', 'BAA'],
  )
  const edited = reconnect(text, 1, 'yx', 0, 'x', ['M', 'first'])
  for (const n of runProgram(edited, 1).slice(-2))
    assert.equal(n.inner.at(-1).inner.find((x) => x.name === 'yx').args[0], 'x')
  const pack = JSON.parse(exportLibrary(text))
  const restored = importLibrary(base, 1, pack) + '\nM = Twice(A,B)'
  assert.deepEqual(outputs(restored, 1).M, outputs(text, 1).M)
  assert.throws(() => importLibrary(text, 1, pack))
  assert.throws(() =>
    importLibrary(text, 1, { ...pack, definitions: pack.definitions + '\nx = 9' }),
  )
})
test('compound definitions reject recursion, type mismatches, bad outputs and excessive expansion', () => {
  const src = bracket + '\nA = shear(1)\nB = rotate(1)\nQ = Commutator(A,B)'
  assert.throws(() => runProgram(src.replace('compose(x,y)', 'Commutator(x,y)'), 1), /Recursive/)
  assert.throws(
    () => runProgram(src.replace('B = rotate(1)', 'B = vector(1,2,3)'), 1),
    /Expected map/,
  )
  assert.throws(() => runProgram(src.replace('-> result', '-> missing'), 1))
  assert.throws(() => runProgram(src.replace('Commutator(A,B)', 'Commutator(A)'), 1))
  const repeated = [
    'x0 = shear(1)',
    ...Array.from({ length: 10 }, (_, i) => 'x' + (i + 1) + ' = plus(x' + i + ',x' + i + ')'),
  ].join('\n')
  assert.throws(() => expand(runProgram(repeated, 1), 'x10'), /Expansion/)
})
test('portable bracket library and single-node Jacobi project replay identically', () => {
  const read = (name) => JSON.parse(fs.readFileSync('examples/' + name, 'utf8'))
  const saved = project(read('jacobi.schematic.json'))
  const imported = importLibrary(
    'A = shear(t)\nB = rotate(1)\nC = stretch(2,1,3)\nJ = Jacobi(A,B,C)',
    0.5,
    read('brackets.library.json'),
  )
  for (const text of [saved.source, imported]) {
    const proof = expand(runProgram(text, 0.5), 'J')
    assert.deepEqual(proof.terms, expand(runProgram(programs.jacobi, 0.5), 'J').terms)
    assert.equal(proof.remaining.length, 0)
  }
})

import { Vector3 as TestPoint } from 'three'
import { measure, frame, formula, action as probeAction } from '../src/schematic/probe.ts'
test('Jacobi closes for varying probes and opens for a symmetric product', () => {
  const p = new TestPoint(1, 0.8, 0.5)
  for (const code of [
    programs.jacobi,
    JSON.parse(fs.readFileSync('examples/jacobi.schematic.json')).source,
  ]) {
    for (const t of [-1, 0, 0.5, 1]) {
      const g = runProgram(code, t)
      for (const v of [p, new TestPoint(), new TestPoint(-1, 2, 1)]) {
        const { terms, total } = measure(g, 'J', v)
        assert.equal(terms.length, 3)
        assert.ok(total.length() < 1e-12)
        assert.ok(total.distanceTo(probeAction(g.at(-1).value, v)) < 1e-12)
        if (t === 0.5 && v === p) assert.ok(terms[0].v.clone().cross(terms[1].v).length() > 1)
      }
    }
  }
  const g = runProgram(programs.jacobi, 0.5)
  assert.equal(formula(g.at(-1), g), 'J = [A,[B,C]] + [B,[C,A]] + [C,[A,B]]')
  const changed = runProgram(programs.jacobi.replace('minus(xy,yx)', 'plus(xy,yx)'), 0.5)
  assert.ok(measure(changed, 'J', p).total.length() > 1)
  assert.ok(formula(changed.at(-1), changed).includes('{'))
  const { right, up, front } = frame(0.52, 0.38)
  assert.ok(Math.abs(right.dot(up)) < 1e-14 && Math.abs(front.length() - 1) < 1e-14)
})
test('nine indexed patterns agree with explicit typed operations', () => {
  const init = 'A = shear(t)\nB = stretch(2,3,4)\nv = vector(1,2,3)\nalpha = covector(3,2,1)\n'
  const code =
    init +
    `C[i,k] = A[i,j] B[j,k]
w[i] = C[i,j] v[j]
s[] = C[j,j]
D[i,j] = C[j,i]
P[i,j] = v[i] alpha[j]
g[] = alpha[j] v[j]
h[i] = A[j,i] alpha[j]
T = slices(A,B,C)
M[i,k] = T[i,j,k] v[j]
z[i] = T[i,j,k] v[j] w[k]`
  assert.deepEqual(
    outputs(code),
    outputs(
      init +
        `C = compose(A,B)
w = apply(C,v)
s = trace(C)
D = transpose(C)
P = outer(v,alpha)
g = pair(alpha,v)
h = pull(A,alpha)
T = slices(A,B,C)
M = bind(T,v)
z = contract(T,v,w)`,
    ),
  )
  const edit = reconnect(programs.indexed, 0.5, 'C', 0, 'B')
  assert.ok(edit.includes('C[i,k] = B[i,j] B[j,k]'))
  assert.notDeepEqual(outputs(edit).C, outputs(programs.indexed).C)
  for (const bad of [
    'w[i] = A[i,j]',
    'w[i] = A[i,j] v[j] v[j]',
    'w[i,i] = A[i,j]',
    'w[i] = A[i,j] alpha[j]',
    'w[k] = A[i,j] v[j]',
  ])
    assert.throws(() => runProgram(init + bad, 0.5))
})
test('every bundled schematic has renderable equations at all levels', () => {
  function inspect(g) {
    for (const n of g) {
      katex.renderToString(formula(n, g))
      if (n.inner) inspect(n.inner)
    }
  }
  for (const code of Object.values(programs)) inspect(runProgram(code, 0.5))
})
import {
  advance,
  seek,
  claim,
  frameAt,
  fork,
  cancel,
  fresh,
  readProof,
} from '../src/proofs/timeline.ts'
test('branching at an earlier cancellation keeps the first proof and rejects wrong order', () => {
  const c = claim(runProgram(programs.jacobi, 0.5), 'J'),
    h = fresh()
  assert.throws(() => cancel(c, h, 0, 1))
  while (advance(c, h)) {}
  assert.equal(h.step, 7)
  assert.ok(frameAt(c, h).proved)
  const main = structuredClone(h.routes[0])
  seek(c, h, 2)
  const f = frameAt(c, h)
  const [a, b] = f.matches[2]
  assert.throws(() => cancel(c, h, a, a))
  assert.throws(() => cancel(c, h, a, f.matches[1][1]))
  assert.throws(() => cancel(c, h, ...main.moves[0]))
  cancel(c, h, b, a)
  assert.equal(h.active, 1)
  assert.deepEqual(h.routes[1].moves, [main.moves[0], [b, a]])
  while (advance(c, h)) {}
  assert.ok(frameAt(c, h).proved)
  assert.deepEqual(h.routes[0], main)
  fork(h)
  assert.equal(h.routes.length, 3)
})
test('the product rule proves equality and a changed bracket leaves an unresolved claim', () => {
  for (const t of [-1, 0, 0.5, 2]) {
    const g = runProgram(programs.derivation, t)
    const c = claim(g, 'lhs', 'rhs'),
      h = fresh()
    while (advance(c, h)) {}
    assert.ok(frameAt(c, h).proved)
    assert.equal(h.step, 4)
    assert.ok(g.find((n) => n.name === 'difference').value.every((v) => Math.abs(v) < 1e-12))
  }
  const c = claim(runProgram(programs.jacobi.replace('minus(xy,yx)', 'plus(xy,yx)'), 0.5), 'J')
  const h = fresh()
  while (advance(c, h)) {}
  assert.equal(frameAt(c, h).remaining.length, 12)
  assert.equal(frameAt(c, h).proved, false)
})
test('proof file rechecks all branches including inactive ones and nested scopes', () => {
  const scene = JSON.parse(fs.readFileSync('examples/jacobi.schematic.json', 'utf8'))
  const c = claim(runProgram(scene.source, scene.t).at(-1).inner, 'total')
  const h = fresh()
  while (advance(c, h)) {}
  h.step = 3
  fork(h)
  const file = {
    format: 'tensor-space.proof/1',
    scene,
    path: ['J'],
    left: 'total',
    right: '',
    history: h,
  }
  assert.deepEqual(readProof(JSON.parse(JSON.stringify(file))).history, h)
  for (const edit of [
    (f) => (f.history.routes[0].moves[5] = [1, 1]),
    (f) => (f.history.step = 12),
    (f) => (f.history.active = -1),
    (f) => (f.path = ['missing']),
    (f) => (f.scene.source = f.scene.source.replace('minus(xy,yx)', 'plus(xy,yx)')),
  ]) {
    const bad = structuredClone(file)
    edit(bad)
    assert.throws(() => readProof(bad))
  }
})
test('portable Jacobi routes replay forward and backward from the recorded step', () => {
  const { c, history: h } = readProof(
    JSON.parse(fs.readFileSync('examples/jacobi.proof.json', 'utf8')),
  )
  assert.equal(h.routes.length, 2)
  assert.notDeepEqual(h.routes[0].moves, h.routes[1].moves)
  for (const active of [0, 1]) {
    h.active = active
    const before = structuredClone(h.routes)
    for (const step of [0, 1, 7, 2, 5, 7, 0]) {
      seek(c, h, step)
      assert.equal(frameAt(c, h).proved, step === 7)
      assert.equal(frameAt(c, h).remaining.length, 12 - 2 * Math.max(0, step - 1))
    }
    assert.deepEqual(h.routes, before)
  }
})
import { catalog as readCatalog, verdict } from '../src/library/catalog.ts'
import { execFileSync } from 'node:child_process'
test('offline catalog packs, finds, extracts and checks a proof alongside definitions and maps', () => {
  const cli = (...args) =>
    execFileSync(process.execPath, ['tensor.mjs', ...args], { encoding: 'utf8' })
  const packed = JSON.parse(
    cli(
      'pack',
      'examples/jacobi.proof.json',
      'examples/indexed.schematic.json',
      'examples/brackets.library.json',
    ),
  )
  const rows = readCatalog(packed)
  assert.equal(rows.length, 3)
  assert.match(rows[0].summary, /2\/2 branches established/)
  const proof = rows[0].record
  assert.deepEqual(verdict(proof), JSON.parse(cli('check', 'examples/jacobi.proof.json')))
  assert.equal(JSON.parse(cli('run', 'examples/indexed.schematic.json', '1')).at(-1).kind, 'scalar')
  const composed = JSON.parse(cli('use', 'examples/compose.txt', 'examples/brackets.library.json'))
  assert.equal(outputs(composed.source).nested.length, 9)
  assert.throws(() => readCatalog({ ...packed, entries: [packed.entries[0], packed.entries[0]] }))
  proof.history.routes[0].moves[0] = [1, 1]
  assert.throws(() => readCatalog(packed))
})
import {
  coords as sheetCoords,
  offset as sheetOffset,
  parseSheet,
  sheetSource,
  plane as sheetPlane,
  count as sheetCount,
} from '../src/schematic/sheets.ts'
test('sheet coordinates round trip up to order eight and reorient without moving overrides', () => {
  const s = parseSheet('a:3,b:2,c:3,d:2,e:2,f:2,g:2,h:2; a+10*b+100*c; 2,1,3,1,2,1,2,1=t')
  const v = outputs('T = ' + sheetSource(s), 0.75).T
  for (let i = 0; i < sheetCount(s); i++) assert.equal(sheetOffset(s, sheetCoords(s, i)), i)
  assert.deepEqual(
    sheetPlane(s, v, 2, 0, [1, 1, 2, 1, 2, 1]),
    [111, 112, 113, 211, 212, 213, 311, 0.75, 313],
  )
  assert.equal(sheetPlane(s, v, 0, 2, [1, 1, 2, 1, 2, 1])[5], 0.75)
})
test('curvature sheets contract and propagate scalar parameters and cell edits', () => {
  for (const k of [0, 0.5, -1, 2]) {
    const o = outputs(programs.sheets, k)
    assert.equal(o.R.length, 81)
    assert.deepEqual(
      o.Ric,
      [2 * k, 0, 0, 0, 2 * k, 0, 0, 0, 2 * k].map((x) => x || 0),
    )
    assert.equal(o.S[0], 6 * k)
  }
  const edited = programs.sheets.replace(')\nRic', '; 1,2,1,2=3*K)\nRic')
  const o = outputs(edited)
  assert.equal(o.sample[0], 1.5)
  assert.deepEqual(o.M, [1, 0, 0, 0, 2, 0, 0, 0, 1])
  assert.equal(o.S[0], 4)
  assert.equal(outputs(groupNodes(edited, 0.5, ['Ric', 'M'], 'ContractSheet')).S[0], 4)
  assert.deepEqual(
    outputs(project(JSON.parse(fs.readFileSync('examples/curvature.schematic.json'))).source),
    outputs(programs.sheets),
  )
})
test('invalid sheets, invalid contractions and cyclic sheet dependencies stop evaluation', () => {
  for (const code of [
    'T = sheet(i:2; 0)',
    'T = sheet(i:2,i:2; 0)',
    'T = sheet(t:3,i:3; 0)',
    'T = sheet(i:12,j:12,k:12,l:12; 0)',
    'T = sheet(i:3,j:3; 0; 1,0=1)',
    'T = sheet(i:3,j:3; 0; 1,1=2; 1,1=3)',
    'T = sheet(i:3,j:3; 1/(i-j))',
    'T = sheet(i:2,j:3; x)\nx = entry(T,1,1)',
    'T = sheet(i:2,j:3; 0)\nx = plane(T,1,2)',
    'T = sheet(i:2,j:3,k:3,l:4; 0)\nx = traceAxes(T,1,4)',
    'T = sheet(i:3,j:3; 0)\nx = entry(T,1,1.2)',
  ])
    assert.throws(() => runProgram(code, 0.5), code)
})
import { parameters as newScalars } from '../src/schematic/sheets.ts'
test('sheet parameters become live scalar dependencies', () => {
  const s = parseSheet('i:2,j:3; a*i+b*j; 2,1=a*b')
  const src = newScalars('a=2; b=sin(t)', s) + 'T = ' + sheetSource(s)
  const T = runProgram(src, 0.5).at(-1)
  assert.deepEqual(T.deps, ['a', 'b'])
  assert.equal(T.value[3], 2 * Math.sin(0.5))
  assert.throws(() => newScalars('i=2', s))
  assert.throws(() => newScalars('a=3\nx=4', s))
})

import { editableCells, previewMatrix } from '../src/schematic/matrix-edit.ts'

test('matrix editor changes a shear coefficient without dropping the slider or consumers', () => {
  const src = 'A = shear(t) # keep\nx = vector(1,2,3)\ny = apply(A,x)'
  const n = runProgram(src, 1)[0]
  assert.deepEqual(editableCells(n), [1])
  const draft = previewMatrix(src, 1, n, ['2*t'])
  assert.equal(draft.code, 'A = shear(2*t) # keep\nx = vector(1,2,3)\ny = apply(A,x)')
  assert.deepEqual(outputs(draft.code, 2).y, [9, 2, 3])
  for (const arg of ['', '1\nB = scalar(3)', '1,2', 'sqrt(-1)'])
    assert.throws(() => previewMatrix(src, 1, n, [arg]))
})
test('matrix editor preserves scalar expressions and requires explicit snapshot for computed maps', () => {
  const src = 'A = matrix(1,t,0,0,1,0,0,0,1)\nB = compose(A,A)'
  const [a, b] = runProgram(src, 1)
  const args = a.args.slice()
  args[2] = 'max(t,2)'
  assert.equal(previewMatrix(src, 1, a, args).node.value[2], 2)
  assert.deepEqual(editableCells(b), [])
  assert.throws(() => previewMatrix(src, 1, b, args))
  const { code } = previewMatrix(src, 1, b, b.value.map(String), true)
  assert.deepEqual(outputs(code, 2).B, b.value)
  assert.equal(outputs(code, 2).A[1], 2)
})

import { corners } from '../src/views/matrix-preview.ts'
test('matrix preview maps the y edge by the shear and preserves the opposite corner sum', () => {
  const points = corners([1, 2, 0, 0, 1, 0, 0, 0, 1])
  assert.deepEqual(points[2], [2, 1, 0])
  assert.deepEqual(points[7], [3, 1, 1])
})

import { aimAlong, captureProjection, readCamera } from '../src/schematic/camera.ts'

test('the projected Jacobi gap can vanish while the actual gap remains open', () => {
  const graph = runProgram(programs.jacobi.replace('minus(xy,yx)', 'plus(xy,yx)'), 0.5)
  const p = new TestPoint(1, 0.8, 0.5)
  const info = measure(graph, 'J', p)
  const camera = {
    ...aimAlong(info.total),
    zoom: 1,
    lockedSize: 0,
    mode: 0,
    chain: true,
    probe: p.toArray(),
  }
  const snap = captureProjection(
    camera,
    { width: 800, height: 600, scale: 40 },
    graph.find((n) => n.name === 'J'),
    0.5,
    info,
  )
  assert.ok(snap.worldGap > 1 && snap.planeGap < 1e-12)
  assert.ok(Math.abs(snap.sum.depth - snap.worldGap) < 1e-12)
  assert.deepEqual(readCamera(JSON.stringify(snap)), camera)
  assert.throws(() => readCamera(JSON.stringify({ ...snap, camera: { ...camera, zoom: -1 } })))
  const values = outputs(snap.source)
  assert.ok(Math.hypot(...values.screen) < 1e-12)
  assert.deepEqual(values.visibleMap, snap.maps.visible.flat())
  assert.deepEqual(values.hiddenMap, snap.maps.hidden.flat())
  values.selected.forEach((x, i) =>
    assert.ok(Math.abs(values.visibleMap[i] + values.hiddenMap[i] - x) < 1e-12),
  )
  assert.ok(Math.hypot(...values.visibleMap) > 1e-3)
})

test('camera handles vertical directions, vector-only replay and zero rejection', () => {
  const graph = runProgram('v = vector(0,-1,0)', 0)
  const info = measure(graph, 'v', new TestPoint())
  const camera = {
    ...aimAlong(info.total),
    zoom: 1,
    lockedSize: 0,
    mode: 2,
    chain: false,
    probe: [0, 0, 0],
  }
  const snap = captureProjection(camera, { width: 800, height: 600, scale: 40 }, graph[0], 0, info)
  assert.ok(Math.hypot(...outputs(snap.source).screen) < 1e-12)
  assert.throws(() => aimAlong(new TestPoint()))
})

import { splitMap } from '../src/schematic/camera.ts'
import { experiments as motionExamples } from '../src/motion/experiments.ts'

test('freeze a Jacobi view, twist, move through t = 1 and split again', () => {
  const source = motionExamples.deform.source
  const p = new TestPoint(1, 0.8, 0.5)
  const graph = runProgram(source, 0.75)
  const info = measure(graph, 'J', p)
  assert.ok(Math.abs(info.total.length() - 2.042) < 0.001)
  const camera = {
    ...aimAlong(info.total),
    zoom: 1,
    lockedSize: 0,
    mode: 0,
    chain: true,
    probe: p.toArray(),
  }
  const { Q, f } = captureProjection(
    camera,
    { width: 800, height: 600, scale: 50 },
    graph.at(-1),
    0.75,
    info,
  )
  const one = splitMap(source, 'J', Q, f, 0)
  const two = splitMap(one.source, 'J', Q, f, 37)
  assert.notEqual(one.visible, two.visible)
  for (const t of [0.75, 1, 1.25]) {
    const data = outputs(two.source, t)
    data.J.forEach((v, i) => {
      assert.ok(Math.abs(v - data[two.rebuilt][i]) < 1e-12)
      assert.ok(Math.abs(data[one.visible][i] - data[two.visible][i]) < 1e-12)
    })
    if (t === 1) assert.ok(Math.hypot(...data[two.hidden]) < 1e-12)
    else assert.notDeepEqual(data[one.a], data[two.a])
  }
  const nodes = runProgram(two.source, 0.75)
  assert.ok(measure(nodes, two.visible, p).total.length() < 1e-12)
  assert.ok(measure(nodes, two.hidden, p).total.distanceTo(info.total) < 1e-12)
  assert.ok(measure(nodes, two.visible, new TestPoint(1, 0, 0)).total.length() > 0.01)
})

import { splitSlot, slotSource, modes, unfolding } from '../src/schematic/dissect.ts'
import { dissectionSource } from '../src/tensorscript/dissection.ts'
import { compile as compileSplit, evaluate as evaluateSplit } from '../src/tensorscript/core.ts'

test('slot projection agrees with exact TensorScript numerators in a non-leading slot', () => {
  const graph = runProgram(programs.dissection, 0.5)
  const [r, a, b, sum] = graph
  const script = dissectionSource(r.axes.sizes, r.value, 2, [1, 2, -1])
  const result = evaluateSplit(compileSplit(script))
  assert.ok(result.checks.every(Boolean))
  for (const [i, x] of r.value.entries()) {
    assert.ok(Math.abs(a.value[i] * 6 - Number(result.values.Along[i])) < 1e-12)
    assert.ok(Math.abs(b.value[i] * 6 - Number(result.values.Across[i])) < 1e-12)
    assert.ok(Math.abs(sum.value[i] - x) < 1e-12)
  }
})
test('Euclidean slot projection commutes on distinct indices and annihilates its remainder', () => {
  const shape = { labels: [...'ijklmnpq'], sizes: [2, 3, 1, 2, 4, 2, 1, 2] }
  const v = Array.from({ length: 192 }, (_, i) => Math.sin(i))
  const a = (x) => splitSlot(shape, x, 2, [1, 4, -1])
  const b = (x) => splitSlot(shape, x, 8, [2, -1])
  const left = a(b(v).along).along,
    right = b(a(v).along).along
  assert.ok(left.every((x, i) => Math.abs(x - right[i]) < 1e-12))
  assert.ok(Math.hypot(...a(a(v).across).along) < 1e-12)
  assert.ok(Math.abs(a(v).along.reduce((s, x, i) => s + x * a(v).across[i], 0)) < 1e-11)
  for (let k = 1; k <= 8; k++) {
    const { n, columns, at } = unfolding(shape, k)
    assert.equal(new Set(v.map((_, i) => at(i % n, Math.floor(i / n)))).size, n * columns)
    const lines = modes(shape, v, k)
    assert.ok(Math.abs(lines.reduce((s, x) => s + x.share, 0) - 1) < 1e-10)
    for (const { direction, share } of lines)
      assert.ok(
        Math.abs(
          (Math.hypot(...splitSlot(shape, v, k, direction).along) / Math.hypot(...v)) ** 2 - share,
        ) < 1e-10,
      )
  }
})
test('principal split stays live with a fixed direction and survives successive splits', () => {
  const source = 'M = sheet(i:12,j:3; i*(j+t))'
  const [m] = runProgram(source, 0.5)
  const lines = modes(m.axes, m.value, 1)
  assert.ok(lines[0].share > 0.999999)
  const first = slotSource(source, 'M', 1, lines[0].direction)
  const next = slotSource(first.source, first.rest, 2, [1, 1e-15, 1])
  for (const t of [-1, 0, 1]) {
    const values = outputs(next.source, t)
    assert.ok(Math.hypot(...values[first.rest]) < 1e-10)
    assert.ok(values.M.every((x, i) => Math.abs(x - values[first.sum][i]) < 1e-12))
  }
  for (const bad of [
    'alongSlot(M,0,1)',
    'alongSlot(M,2,0,0,0)',
    'acrossSlot(M,2,1,1)',
    'alongSlot(M,1.2,1)',
  ])
    assert.throws(() => outputs(source + '\nX = ' + bad))
  assert.throws(() => outputs(source + '\nN = sheet(i:3,j:12; 1)\nX = joinSheets(M,N)'))
})

import { observerFrame } from '../src/geometry/observer.ts'
test('the moving observer has a Lorentz orthonormal frame and trace-free Weyl tides', () => {
  const dot = (a, b) => a.reduce((sum, x, i) => sum + (i === 3 ? -1 : 1) * x * b[i], 0)
  const { space, time } = observerFrame([0.2, -0.6, 1])
  const rows = [...space, time]
  rows.forEach((a, i) =>
    rows.forEach((b, j) =>
      assert.ok(Math.abs(dot(a, b) - (i === j ? (i === 3 ? -1 : 1) : 0)) < 1e-12),
    ),
  )
  for (const t of [-2, 0, 0.75, 2]) {
    const { Full, WeylTrace, M } = outputs(programs.observer, t)
    assert.ok(Math.abs(WeylTrace[0]) < 1e-10)
    assert.ok(Math.abs(Full[0] - 2) < 1e-10)
    assert.ok(Math.abs(Full[4] - Math.cosh(t) ** 2) < 1e-10)
    assert.ok(Full.every((x, i) => Math.abs(M[i] - x) < 1e-10))
  }
  assert.throws(() => observerFrame([7, 0, 0]))
  assert.throws(() => outputs(programs.observer.replace('tides(R', 'tides(Seed')))
})
