import assert from 'node:assert/strict'
import { physics, insertPhysics } from '../src/library/physics.ts'
import { runProgram } from '../src/schematic/schematic.ts'
for (const p of physics)
  for (const t of [-2, 0, 0.5, 2]) {
    const nodes = runProgram(p.source, t)
    const both = runProgram(insertPhysics(p.source, p.source), t)
    assert.deepEqual(
      both.slice(nodes.length).map((n) => n.value),
      nodes.map((n) => n.value),
    )
    for (const n of nodes) assert(n.value.every(Number.isFinite))
    const v = nodes.at(-1).value
    if (p.name === 'Lorentz boost')
      v.forEach((x, i) => assert(Math.abs(x - nodes[1].value[i]) < 1e-10))
    if (p.name === 'Pauli Y' || p.name === 'Bell density operator')
      v.forEach((x, i) => {
        const a = [0, 1, 2, 3].reduce((s, j) => s + v[i - (i % 4) + j] * v[4 * j + (i % 4)], 0)
        assert.equal(a, p.name === 'Pauli Y' ? Number(i % 5 === 0) : x)
      })
  }
