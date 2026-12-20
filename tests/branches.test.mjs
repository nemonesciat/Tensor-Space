import assert from 'node:assert/strict'
import { family, lift, best, split, sourcePair } from '../src/proofs/branches.ts'
import { runProgram } from '../src/schematic/schematic.ts'
import { biquad } from '../src/proofs/memory.ts'
import { points } from '../src/proofs/observation.ts'
for (const [seed, n] of [
  [[1, 1, 2, 2, 2, 1, 2, 2, 2], 256],
  [Array(9).fill(0), 512],
  [Array(9).fill(1), 1],
]) {
  assert.equal(family(seed, 2).size, 1)
  const keys = family(seed, 3)
  assert.equal(keys.size, n)
  let k = [...keys.keys()]
  while (k.length > 1) {
    const i = best(k),
      children = split(k, i)
    assert.equal(children.length, 2)
    const [a, b] = children.map(([, g]) => lift(seed, keys.get(g[0])))
    const nodes = runProgram(sourcePair(a, b, i), 0)
    const { x, y } = points[i]
    assert.equal(nodes[6].value[0], biquad(a, x, y))
    assert.equal(nodes[7].value[0], biquad(b, x, y))
    assert.equal(children[0][1].length, k.length / 2)
    k = children[0][1]
  }
}
