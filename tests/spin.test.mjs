import assert from 'node:assert/strict'
import { evolve, experiments, duration, inverse, snapshot } from '../src/physics/spin.ts'
import { runProgram } from '../src/schematic/schematic.ts'
import { insertPhysics } from '../src/library/physics.ts'
const close = (a, b, tolerance = 1e-10) => {
  assert.equal(a.length, b.length)
  a.forEach((v, i) => assert(Math.abs(v - b[i]) < tolerance, v + ' ≠ ' + b[i]))
}
const [turn, reverse, ramsey, rabi, order] = experiments.map((e) => e.pulses)
for (const [t, alpha, port] of [
  [0, 1, 1],
  [2, -1, 0],
  [4, 1, 1],
]) {
  const e = evolve(turn, t)
  close(e.state, [alpha, 0, 0, 0])
  close(e.vector, [0, 0, 1])
  close([e.port], [port])
}
close(evolve(turn, 1).state, [0, 0, 0, -1])
close(evolve(reverse, duration(reverse)).state, [1, 0, 0, 0])
close([evolve(ramsey, 2).excited], [1])
close([evolve(rabi, 1 / Math.sqrt(2)).excited], [0.5])
close(evolve(order, 1).vector, [0, -1, 0])
close(evolve(order.slice().reverse(), 1).vector, [1, 0, 0])
const extra = [
  { field: [0.35, -1.5, 0.55], duration: 1.4 },
  { field: [0, 0, 0], duration: 1 },
  { field: [-1, 0.2, 0.5], duration: 0.45 },
]
for (const ps of [...experiments.map((e) => e.pulses), extra]) {
  const round = ps.concat(inverse(ps))
  close(
    evolve(round, duration(round)).unitary,
    Array.from({ length: 16 }, (_, j) => +(j % 5 === 0)),
  )
  for (let i = 0; i <= 20; i++) {
    const t = (i * duration(ps)) / 20
    const { state, vector, unitary, rotation } = evolve(ps, t)
    const [a, b, c, d] = state
    close([Math.hypot(...state), Math.hypot(...vector)], [1, 1])
    close(vector, [2 * (a * c + b * d), 2 * (a * d - b * c), a * a + b * b - c * c - d * d])
    close([unitary[0], unitary[8], unitary[4], unitary[12]], state)
    for (const [m, n] of [
      [unitary, 4],
      [rotation, 3],
    ])
      for (let row = 0; row < n; row++)
        for (let col = 0; col < n; col++)
          close(
            [
              Array.from({ length: n }, (_, j) => m[n * row + j] * m[n * col + j]).reduce(
                (s, x) => s + x,
                0,
              ),
            ],
            [+(row === col)],
          )
    const code = snapshot(ps, t)
    const nodes = runProgram(insertPhysics(code, code), 0)
    close(nodes[4].value, unitary)
    close(nodes[5].value, rotation)
    close(nodes[7].value, vector)
  }
}
console.log('Spin evolution, interference, pulse reversal and editable snapshots passed')
