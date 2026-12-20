import assert from 'node:assert/strict'
import test from 'node:test'
import fs from 'node:fs'
import { chartProbes, cycles, stateCount, wordState, fraction } from '../src/proofs/memory.ts'
import { statement } from '../src/proofs/lean-reader.ts'
import { readProof, frameAt } from '../src/proofs/timeline.ts'

test('pivot probes agree with every coefficient test over small rings', () => {
  for (const p of [2, 3, 5])
    for (const H of [1, 2, 3, 4])
      for (const power of [1, 2]) {
        const q = p ** Math.ceil(H / power)
        for (let seed = 0; seed < 200; seed++) {
          const a = [1, (seed % 7) - 2, (seed % 9) - 5, seed % 13]
          const b = a.map((v, i) =>
            i === 0 ? v : v + ((seed >> (i - 1)) % 2) * (seed % 4 === 0 ? q : (seed % 5) + 1),
          )
          const same = chartProbes(a, b, p, H, power).every((t) => t.left === t.right)
          assert.equal(
            same,
            a.every((v, i) => (v - b[i]) % q === 0),
          )
        }
      }
})

test('every decomposable zero test gives exactly the predicted quotient', () => {
  for (const [p, h, d] of [
    [2, 1, 2],
    [2, 2, 2],
    [3, 1, 2],
    [2, 1, 3],
  ]) {
    const q = p ** h,
      n = 2 ** d
    const probes = Array.from({ length: q ** (2 * d) }, (_, idx) =>
      Array.from({ length: n }, (_, i) => {
        let v = 1
        for (let k = 0; k < d; k++) v *= Math.floor(idx / q ** (2 * k + ((i >> k) & 1))) % q
        return v
      }),
    )
    const distinct = new Set()
    for (let a = 0; a < q ** n; a++) {
      const arr = Array.from({ length: n }, (_, i) => Math.floor(a / q ** i) % q)
      distinct.add(
        probes.map((x) => Number(x.reduce((s, v, i) => s + v * arr[i], 0) % q === 0)).join(''),
      )
    }
    assert.equal(BigInt(distinct.size), stateCount(p, n, h))
  }
})
test('all sign patterns and deleted cells match the cycle criterion', () => {
  for (let m = 0; m < 8; m++)
    for (let i = 0; i < 9; i++) {
      const s = [0, 1, 2].map((k) => ((m >> k) & 1 ? 1 : -1))
      const { lost, order } = cycles(s, i, 8)
      assert.equal(order.length, m === 0 || m === 7 ? 3 : 1)
      assert.equal(lost.filter(Boolean).length, 9 / order.length)
    }
})
test('clock and bundled proof exports', () => {
  assert.equal(wordState('1010').least, '0101')
  assert.equal(fraction(15 + 3 * wordState('0101').d, 45), '2/3')
  const read = (f) => JSON.parse(fs.readFileSync(f, 'utf8'))
  assert.deepEqual(
    read('memory-statements.json').map((x) => statement(x).name),
    ['ATG.Memory.recover_entry', 'ATG.Memory.squared', 'ATG.Essential.all_eight'],
  )
  const { c, history } = readProof(read('examples/aligned-crossed.proof.json'))
  for (const route of history.routes)
    assert.ok(frameAt(c, { routes: [route], active: 0, step: 1 + route.moves.length }).proved)
})
test('reference price matches all prescribed translations of two-slot linear data', () => {
  for (const [p, h] of [
    [2, 3],
    [3, 2],
  ])
    for (let s = 0; s <= h; s++) {
      const q = p ** h,
        signatures = new Set()
      for (let a = 0; a < q; a++)
        for (let b = 0; b < q; b++) {
          const matches = []
          for (let i = 0; i < q; i++)
            for (let j = 0; j < q; j++)
              for (let z = 0; z < q; z += p ** s)
                if ((a * i + b * j + z) % q === 0) matches.push([i, j, z].join(','))
          signatures.add(matches.join(';'))
        }
      assert.equal(BigInt(signatures.size), stateCount(p, 2, h, s))
    }
})
import { interpolate, biquad, capped } from '../src/proofs/memory.ts'
test('all 19,683 biquadratic states interpolate and survive changes of odd lifts', () => {
  const pts = [
    [1, 0],
    [0, 1],
    [1, 1],
  ]
  for (let n = 0; n < 3 ** 9; n++) {
    const grid = Array.from({ length: 9 }, (_, i) => Math.floor(n / 3 ** i) % 3)
    const A = interpolate(grid.map((t) => [1, 2, 0][t]))
    const B = interpolate(grid.map((t) => [3, 2, 0][t]))
    for (let i = 0; i < 9; i++) {
      const x = pts[Math.floor(i / 3)],
        y = pts[i % 3]
      assert.equal(capped(biquad(A, x, y), 2, 2), grid[i])
      assert.equal(capped(biquad(B, x, y), 2, 2), grid[i])
      const u = [x[0] + 2, x[1]],
        v = [y[0], y[1] + 2]
      assert.equal(capped(biquad(A, u, v), 2, 2), capped(biquad(B, u, v), 2, 2))
    }
  }
})
