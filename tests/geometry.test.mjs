import test from 'node:test'
import assert from 'node:assert/strict'
import { figure, jacobi, sample } from '../src/publication/figure.ts'
import { programs, runProgram } from '../src/schematic/schematic.ts'
import { zeroPairs } from '../src/schematic/compounds.ts'
const scene = (source) => ({ ...sample.scene, source })
test('Jacobi is exactly zero even when the computed sum has roundoff', () => {
  const f = figure(jacobi, { view: 'geometry' })
  assert.match(f.svg, /J = 0   \/   exactly zero/)
  assert.match(f.svg, /Floating-point residual/)
  assert.equal(f.manifest.data.terms.length, 3)
  assert.ok(f.manifest.data.gap < 1e-14)
  assert.equal(
    zeroPairs(runProgram(programs.jacobi.replace('rotate(1)', 'rotate(2)'), 0.5), 'J'),
    6,
  )
  const changed = scene(programs.jacobi.replace('minus(xy,yx)', 'plus(xy,yx)'))
  assert.doesNotMatch(figure(changed, { view: 'geometry', probe: [0, 0, 0] }).svg, /exactly zero/)
})
test('projection preserves the memory gap and supports arbitrary probes', () => {
  const f = figure(sample, { view: 'geometry' })
  assert.ok(Math.abs(f.manifest.data.gap - 0.809) < 0.0001)
  const rotated = figure(sample, { view: 'geometry', yaw: -40, pitch: 55 })
  assert.deepEqual(rotated.manifest.data, f.manifest.data)
  assert.notEqual(rotated.svg, f.svg)
  assert.throws(() => figure(sample, { view: 'geometry', probe: [1, 2] }))
  assert.throws(() => figure(sample, { view: 'geometry', yaw: Infinity }))
  assert.doesNotMatch(figure(sample, { view: 'geometry', probe: [0, 0, 1] }).svg, /exactly zero/)
})
test('fixed scale snapshots and signed component sums', () => {
  const d = figure(scene('M = stretch(-2,1,1)'), { view: 'dynamics' })
  assert.deepEqual(
    d.manifest.data.map((v) => v.volume),
    [1, -2, 4, -8],
  )
  for (const [source, node] of [
    [programs.indexed, 'C'],
    [programs.indexed, 'w'],
    [programs.contraction, 'out'],
  ]) {
    const { contributions: m, output } = figure(scene(source), { node, view: 'components' })
      .manifest.data
    const sum = (v) => v.reduce((a, b) => a + b, 0)
    const actual =
      node === 'C'
        ? output.map((_, i) => sum(m.map((v) => v[i])))
        : node === 'w'
          ? output.map((_, i) => sum(m[0].slice(i * 3, i * 3 + 3)))
          : m.map(sum)
    assert.deepEqual(actual, output)
  }
})
