import test from 'node:test'
import assert from 'node:assert/strict'
import { analyze, reconstruct, compressionSource } from '../src/schematic/spectrum.ts'
import { programs, runProgram } from '../src/schematic/schematic.ts'
const close = (x, y) => assert.ok(Math.abs(x - y) < 1e-10, x + ' ≠ ' + y)
const [m] = runProgram(programs.spectrum, 0.5)
const spectra = analyze(m.axes, m.value)
test('single unfolding predicts exact loss and joint tails bound overlapping losses', () => {
  const squares = [
    [40, 9, 1],
    [36, 13, 1],
    [36, 9, 5],
  ]
  spectra.forEach((d, i) => d.modes.forEach((mode, j) => close(mode.sigma ** 2, squares[i][j])))
  const one = reconstruct(m.axes, m.value, spectra, [2, 3, 3])
  close(one.error, 1)
  close(one.error, one.upper)
  const all = reconstruct(m.axes, m.value, spectra, [2, 2, 2])
  close(all.error ** 2, 5)
  close(all.upper ** 2, 7)
  close(all.lower ** 2, 5)
  close(all.energy, 0.9)
})
test('live compression, residual, collision avoidance and replay', () => {
  const draft = compressionSource(programs.spectrum, 'M', [2, 2, 2])
  const next = compressionSource(draft.code, 'M', [1, 1, 1])
  for (const t of [0, 0.5, 2]) {
    const [original, reduced, rest] = runProgram(next.code, t)
    original.value.forEach((v, i) => close(v, reduced.value[i] + rest.value[i]))
    close(Math.hypot(...rest.value) ** 2, t === 2 ? 13 : 4 + 4 * t * t)
    if (!t)
      assert.deepEqual(
        analyze(original.axes, original.value).map((s) => s.rank),
        [2, 2, 3],
      )
  }
})
test('ties and zero energy are explicit, invalid directions rejected', () => {
  const [eye] = runProgram(programs.projectionOrder, 0)
  const run = (x, k) => reconstruct(eye.axes, x, analyze(eye.axes, x), k)
  assert.deepEqual(run(eye.value, [1, 2]).ties, ['i'])
  assert.equal(run([0, 0, 0, 0], [1, 1]).energy, null)
  assert.deepEqual(run(eye.value, [0, 2]).values, [0, 0, 0, 0])
  for (const ranks of [[1.5, 1], [1, -1], [3, 2], [1]]) assert.throws(() => run(eye.value, ranks))
  assert.throws(() => runProgram(programs.spectrum + '\nQ = compress(M,4,2,2)', 0.5))
  assert.throws(() =>
    runProgram(programs.spectrum + '\nX = sheet(a:3,b:3,c:3; 0)\nQ = subtractSheets(M,X)', 0.5),
  )
})
test('rotated nearly singular matrix retains small directions across scales', () => {
  const shape = { labels: ['i', 'j'], sizes: [2, 2] }
  for (const factor of [1e-160, 1, 1e160]) {
    const x = [3, -4e-8, 4, 3e-8].map((v) => v * factor)
    const s = analyze(shape, x)
    assert.equal(s[0].rank, 2)
    close(s[0].modes[1].sigma / factor, 5e-8)
    const r = reconstruct(shape, x, s, [1, 2])
    close(r.error / factor, 5e-8)
    close(r.values[0] / factor, 3)
  }
})
test('rectangular sheets satisfy energy and error bounds for each mode and joint cuts', () => {
  for (const sizes of [
    [12, 2],
    [3, 4, 2],
    [2, 1, 3, 2],
    [2, 2, 2, 2, 2, 2, 2, 2],
  ]) {
    const shape = { sizes, labels: Array.from('abcdefgh').slice(0, sizes.length) }
    const x = Array.from({ length: sizes.reduce((a, b) => a * b) }, (_, i) =>
      Math.sin(i * i + 0.13),
    )
    const s = analyze(shape, x)
    for (let j = -1; j < sizes.length; j++) {
      const k = sizes.map((n, i) => (j === -1 || j === i ? Math.ceil(n / 2) : n))
      const r = reconstruct(shape, x, s, k)
      assert.ok(r.lower <= r.error + 1e-10 && r.error <= r.upper + 1e-10)
      close(Math.hypot(...x) ** 2, Math.hypot(...r.values) ** 2 + r.error ** 2)
      if (j >= 0) close(r.error, r.upper)
    }
  }
})
