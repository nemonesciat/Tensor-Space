import test from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { figure, sample } from '../src/publication/figure.ts'
import { programs } from '../src/schematic/schematic.ts'
import { scripts } from '../src/proofs/statements.ts'
const scene = { ...sample.scene, source: programs.indexed }
test('paired evidence follows checked routes', () => {
  const f = figure(sample)
  assert.match(f.svg, /4 exact cancellations/)
  const bad = structuredClone(sample)
  bad.history.routes[0].moves[0] = [0, 0]
  assert.throws(() => figure(bad))
  assert.doesNotMatch(figure(sample.scene, { node: 'difference' }).svg, /Symbolic/)
  assert.equal(
    execFileSync(process.execPath, ['tensor.mjs', 'figure', 'figures/aligned.json']).toString(),
    f.svg,
  )
})
test('portable formats and contraction labels', () => {
  const f = figure(scene, { node: 'C', title: 'A & B < C_1', style: 'mono' })
  assert.match(f.svg, /A &amp; B &lt; C_1/)
  assert.match(f.svg, /C\[i,k\] = A\[i,j\] B\[j,k\]/)
  assert.match(f.tex, /C\\_1/)
  assert.match(f.svg, /1\/2/)
  const offset = Number(f.pdf.split('startxref\n')[1].split('\n')[0])
  assert.equal(f.pdf.slice(offset, offset + 4), 'xref')
  f.pdf
    .slice(offset)
    .split('\n')
    .slice(3, 10)
    .forEach((s, i) => assert.ok(f.pdf.slice(Number(s.slice(0, 10))).startsWith(i + 1 + ' 0 obj')))
  assert.throws(() => figure(scene, { link: 'javascript:alert(1)' }))
  assert.match(figure(scene, { node: 'w', view: 'tree' }).svg, /apply/)
})
test('notebook checks retain conditions and match recorded source only', () => {
  const input = { format: 'tensor-space.lemmas/1', source: scripts['Commuting maps'] }
  assert.match(figure(input).svg, /conditional statements/)
  assert.doesNotMatch(figure({ ...input, source: input.source + '\n' }).svg, /Recorded Lean/)
})
