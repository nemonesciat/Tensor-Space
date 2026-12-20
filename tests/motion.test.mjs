import { zeroPairs } from '../src/schematic/compounds.ts'
import assert from 'node:assert/strict'
import test from 'node:test'
import { readFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { experiments } from '../src/motion/experiments.ts'
import { properties } from '../src/motion/properties.ts'
import { track, frames, sample, transition, steps, readings } from '../src/motion/track.ts'
import { runProgram, project, programs } from '../src/schematic/schematic.ts'
import { figure } from '../src/publication/figure.ts'

const input = 'examples/deformed-jacobi.schematic.json'
const saved = JSON.parse(readFileSync(input, 'utf8'))
const props = (source, t = 0) => properties(runProgram(source, t).at(-1))
test('a saved timeline round trips, includes every key and can reverse', () => {
  const { timeline } = project(saved)
  assert.deepEqual(timeline, track(experiments.deform))
  const times = frames([0, 1, -1, -1])
  assert.equal(times.length, 3 * steps + 1)
  assert.deepEqual(
    times.filter((_, i) => i % steps === 0),
    [0, 1, -1, -1],
  )
  for (const keys of [[], [1], [1, Infinity], [3, 0], [1, '1'], Array(9).fill(0)])
    assert.throws(() => project({ ...saved, timeline: { ...timeline, keys } }))
  assert.throws(() => track({ ...timeline, pins: ['bad'] }))
  assert.throws(() => track({ ...timeline, pins: Array(5).fill('m.Rank') }))
  assert.equal(project({ ...saved, timeline: undefined }).timeline, undefined)
})
test('every experimental frame evaluates, including the deformed Jacobi specialization', () => {
  for (const [id, demo] of Object.entries(experiments)) {
    const rows = frames(demo.keys).map((t) =>
      sample(t, demo.pins, (x) => runProgram(programs[id], x)),
    )
    assert.ok(rows.every((row) => !row.error && row.values.every((v) => v !== undefined)))
    if (id === 'deform') {
      assert.equal(rows[steps].t, 1)
      assert.ok(rows[steps].values[0] < 1e-12)
      assert.equal(rows[steps].values[1], 0)
      assert.ok(rows[0].values[0] > 1 && rows.at(-1).values[0] > 1)
    }
  }
})
test('rank, orientation and signature change at the collapse', () => {
  const list = [-1, 0, 1].map((t) => props(programs.collapse, t))
  assert.deepEqual(
    list.map((v) => v.Rank),
    [3, 2, 3],
  )
  assert.deepEqual(
    list.map((v) => v.Nullity),
    [0, 1, 0],
  )
  assert.deepEqual(
    list.map((v) => v.Orientation),
    ['reversed', 'collapsed', 'preserved'],
  )
  assert.equal(list[1].Signature, '2 / 0 / 1')
  assert.equal(list[1].Invertible, 'no')
  const swap = props('A = matrix(0,1,0,0,0,1,1,0,0)')
  assert.equal(swap.Rank, 3)
  assert.equal(swap.Determinant, 1)
  assert.match(swap.Eigenvalues, /±/)
  assert.equal(props('A = matrix(1,2,3,2,4,6,3,6,9)').Rank, 1)
})
test('sheet contractions, cross-node measurements and memory sensitivity', () => {
  const g = runProgram(programs.curvatureFlow, -0.5)
  assert.deepEqual(readings(g, ['Ricci.Trace', 'curvature.Value', 'R.Order', 'missing.Value']), [
    -3,
    -3,
    4,
    undefined,
  ])
  const sensitivity = (t) => props(programs.memoryFlow, t).Norm
  assert.equal(sensitivity(0), 0)
  assert.ok(Math.abs(sensitivity(-1) - sensitivity(1)) < 1e-12)
})
test('discrete events, sign crossings, invalid frames and sweep CSV', () => {
  assert.ok(transition('M.Rank', 3, 2))
  assert.ok(transition('M.Determinant', -1, 1))
  assert.ok(transition('J.Norm', 1, 1e-16))
  assert.ok(!transition('J.Norm', 1, 2))
  assert.ok(sample(0, ['B.Rank'], (t) => runProgram('A = stretch(1,1,t)\nB = inverse(A)', t)).error)
  const csv = execFileSync(process.execPath, ['tensor.mjs', 'sweep', input], { encoding: 'utf8' })
    .trim()
    .split('\n')
  assert.equal(csv.length, 50)
  assert.match(csv[25], /^"24","1",.*,"0",""$/)
})
test('a single publication plate records all three snapshots with consistent pins', () => {
  const f = figure(saved, { view: 'keyframes' })
  assert.deepEqual(
    f.manifest.data.map((v) => v.values[1]),
    [3, 0, 3],
  )
  assert.match(f.svg, /Numerical sweep/)
  assert.match(f.svg, /J = 0 exactly at this t/)
  const graph = runProgram(saved.source, 1)
  assert.equal(zeroPairs(graph, 'J', 1), 6)
  assert.equal(zeroPairs(graph, 'J'), 0)
  assert.equal(zeroPairs(graph, 'J', 1.0000001), 0)
  assert.equal(
    f.svg.replaceAll('\r\n', '\n'),
    readFileSync('figures/deformation.svg', 'utf8').replaceAll('\r\n', '\n'),
  )
  assert.throws(() => figure({ ...saved, timeline: undefined }, { view: 'keyframes' }))
})
test('the offline build includes all timeline controls', () => {
  const html = readFileSync('Tensor Space.html', 'utf8').split('<script>')[0]
  const source = readFileSync('src/views/motion-ui.ts', 'utf8')
  for (const [, id] of source.matchAll(/(?:get|input)\('(\w+)'\)/g))
    assert.equal(html.split('id="' + id + '"').length, 2, id)
})
