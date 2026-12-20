import assert from 'node:assert/strict'
import { gate, start, bell, bloch, analyze, pairSource } from '../src/physics/pair.ts'
import { runProgram } from '../src/schematic/schematic.ts'
const close = (a, b) => assert(Math.abs(a - b) < 1e-10, a + ' != ' + b)
const v = gate(gate(start(), 'H A'), 'CNOT'),
  { corr, S, a, b } = analyze(v)
close(S, 1)
close(bell(corr, [0, 90, 45, -45]), 2 * Math.SQRT2)
for (const m of [a, b]) close(Math.hypot(...bloch(m)), 0)
close(analyze(gate(v, 'CNOT')).S, 0)
close(analyze(gate(v, 'Phase', Math.PI / 2)).corr[1], 1)
close(analyze(gate(gate(gate(start(), 'H A'), 'H B'), 'CZ')).S, 1)
close(analyze(gate(v, 'Y B', 0.42)).S, 1)
close(runProgram(pairSource(v), 0).at(-1).value[4], -1)
