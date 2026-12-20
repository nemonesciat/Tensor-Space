import test from 'node:test'
import assert from 'node:assert/strict'
import { runProgram, reconnect, programs } from '../src/schematic/schematic.ts'
import { live } from '../src/tensorscript/live.ts'
import { labs, liveExamples } from '../src/tensorscript/fields/live.ts'
import { liveSnippet } from '../src/views/live-nodes.ts'
test('Workbench and TensorScript agree at each live key', () => {
  for (const [id, code] of Object.entries(liveExamples)) {
    assert.equal(programs[id], code)
    for (const t of [-2, 0, 2]) {
      const graph = runProgram(code, t)
      for (const n of live(code, t).nodes)
        assert.deepEqual(graph.find((m) => m.name === n.name).value, n.data)
    }
  }
})
test('live wires change downstream values and reject cycles or wrong kinds', () => {
  const code = liveExamples.liveFlow + '\nHill = reliefLab(0.36,0.9,Clock)'
  const volume = (s) => runProgram(s, 0).find((n) => n.name === 'Volume').value
  assert.notDeepEqual(volume(code), volume(reconnect(code, 0, 'Cloud', 0, 'Hill')))
  assert.throws(() => reconnect(code, 0, 'Cloud', 0, 'Heading'))
  assert.throws(() => reconnect(code, 0, 'Cloud', 0, 'Cloud'))
})
test('every palette entry works on a fresh graph and with colliding names', () => {
  for (const key of labs.keys()) {
    const s = liveSnippet(key, [], '')
    const graph = runProgram(s, 0)
    assert.equal(graph.at(-1).op, key)
    assert.equal(
      runProgram(s + '\n' + liveSnippet(key, graph, graph.at(-1).name), 0).at(-1).op,
      key,
    )
  }
})

test('every feedback tick matches standalone execution, even seeking backwards', () => {
  for (const id of ['liveLoop', 'liveLag']) {
    const code = programs[id]
    for (let i = 24; i >= 0; i--) {
      const t = i / 6 - 2
      assert.deepEqual(
        runProgram(code, t).map((n) => n.value),
        live(code, t).nodes.map((n) => n.data),
      )
    }
    assert.throws(() => reconnect(code, 0, 'State', 0, 'Response'), /Cycle/)
    assert.throws(() => reconnect(code, 0, 'State', 1, 'Metric'), /Expected/)
  }
  assert.throws(() => runProgram('X = delayScalar(1,NoSuch)', -2), /Next/)
  assert.deepEqual(
    runProgram('X = delayScalar(1,Y)\nY = scalar(X+1)', 2).map((n) => n.value),
    [[25], [26]],
  )
})

import { newNotebook, compareMetrics } from '../src/tensorscript/notebook.ts'
import { metricPoint } from '../src/views/notebook-plot.ts'
test('metric surface points satisfy the quadratic form and runs transfer to Workbench', () => {
  for (const lag of [true, false]) {
    for (const r of compareMetrics({ ...newNotebook().trial, lag })) {
      for (const f of r.frames) {
        const x = metricPoint(f, [0, 0.6, 0.8])
        const q = x.reduce(
          (s, a, i) => s + a * x.reduce((v, b, j) => v + b * f.metric[3 * i + j], 0),
          0,
        )
        assert.ok(Math.abs(q - 1) < 1e-12)
        const nodes = runProgram(r.source, f.tick / 6 - 2)
        assert.deepEqual(nodes.find((n) => n.name === 'Metric').value, f.metric)
      }
    }
  }
})
