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
