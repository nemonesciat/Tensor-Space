import test from 'node:test'
import assert from 'node:assert/strict'
import { programs, project, runProgram } from '../src/schematic/schematic.ts'
const outputs = (s) => Object.fromEntries(runProgram(s, 0.5).map((n) => [n.name, n.value]))
import {
  newHistory,
  replay as replayCuts,
  example as historyExample,
  fork,
  appendRoute,
} from '../src/schematic/history.ts'
import { compareRoutes } from '../src/tensorscript/dissection.ts'
test('projection order examples match exact witnesses and saved steps are recomputed', () => {
  const source = programs.projectionOrder
  const [m] = runProgram(source, 0)
  const h = newHistory(m)
  for (const same of [false, true]) {
    historyExample(h, m.axes, same)
    const [a, b] = [h.active, h.reference].map((i) => h.routes[i].steps)
    const [x, y] = [a, b].map((steps) => replayCuts(m.axes, m.value, steps).at(-1))
    const check = compareRoutes(m.axes.sizes, m.value, a, b)
    assert.equal(check.equal, !same)
    assert.ok(Math.abs(x[1] - y[1] - (same ? -0.5 : 0)) < 1e-12)
    const out = appendRoute(source, m.name, a)
    assert.deepEqual(outputs(out.source)[out.name], x)
  }
  const raw = { format: 'tensor-space.schematic/1', source, t: 0.5, layout: {}, histories: [h] }
  const scene = project(JSON.parse(JSON.stringify(raw)))
  assert.deepEqual(scene.histories, [h])
  const steps = scene.histories[0].routes[h.active].steps
  const [changed] = runProgram(source.replace('1,1=1', '1,1=3'), 0)
  assert.notDeepEqual(
    replayCuts(m.axes, m.value, steps).at(-1),
    replayCuts(m.axes, changed.value, steps).at(-1),
  )
  for (const patch of [
    { cursor: 3 },
    { shape: 'i:3,j:2' },
    { active: h.reference },
    { target: 'absent' },
  ])
    assert.throws(() => project({ ...raw, histories: [{ ...h, ...patch }] }))
  assert.throws(() => project({ ...raw, histories: [h, h] }))
  h.routes[h.active].steps[0].direction = [0, 0]
  assert.throws(() => project(raw))
})
test('fork copies a prefix and bypassed steps do not modify replay or emitted source', () => {
  const [m] = runProgram(programs.projectionOrder, 0)
  const h = newHistory(m)
  historyExample(h, m.axes, true)
  h.cursor = 1
  fork(h)
  const prefix = h.routes[h.active].steps
  assert.equal(prefix.length, 1)
  prefix[0].direction[0] = 2
  prefix[0].enabled = false
  assert.equal(h.routes[h.reference].steps[0].direction[0], 1)
  assert.equal(h.routes[h.reference].steps[0].enabled, true)
  assert.equal(replayCuts(m.axes, m.value, prefix)[1], m.value)
  assert.equal(appendRoute('test', 'M', prefix).source, 'test')
})
