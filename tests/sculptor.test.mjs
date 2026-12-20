import test from 'node:test'
import assert from 'node:assert/strict'
import {
  inspectSurface,
  newSculpt,
  net,
  pull,
  surfaceOBJ,
  sampleCSV,
} from '../src/geometry/sculptor.ts'
import { studyAtlas, carried, initialAtlas, withShape } from '../src/geometry/atlas.ts'
import { geometry } from '../src/tensorscript/fields/geometry.ts'
import { runProgram } from '../src/schematic/schematic.ts'
import { camera, renderSurface } from '../src/views/sculptor-plot.ts'
import { curves } from '../src/views/surface-map.ts'
const near = (x, y, d = 1e-8) => assert.ok(Math.abs(x - y) < d, x + ' vs ' + y)
test('pull, invert and serialize a graph, sheets and samples', () => {
  const s = newSculpt()
  s.h = pull(net(3), s.uv, 0.5, 0.3)
  const a = inspectSurface(s)
  near(a.local.z, 0.3)
  const b = inspectSurface({ ...s, h: s.h.map((v) => -v) })
  near(a.local.H, -b.local.H)
  near(a.K, b.K)
  const graph = runProgram(a.schematic, 0)
  near(graph.find((n) => n.name === 'B').value[0], a.local.a)
  near(geometry(a.source).nodes.find((n) => n.name === 'K').data[0], a.local.K)
  assert.equal(sampleCSV(s).split('\n').length, 2402)
  assert.equal(
    surfaceOBJ(s)
      .split('\n')
      .filter((line) => line.startsWith('f ')).length,
    8192,
  )
  assert.throws(() => inspectSurface({ ...s, h: Array(25).fill(Infinity) }))
  assert.throws(() => inspectSurface({ ...s, uv: [0, 2] }))
})
test('pick the visible sample after rotation and zoom', () => {
  const s = { ...newSculpt(), tilt: 1.18, yaw: 1.85, zoom: 1.1 }
  const image = renderSurface(s)
  const { x, y } = camera(s)(0, 0, 0.48)
  const [u, v] = image.pick(x, y)
  near(u, 0, 0.01)
  near(v, 0, 0.01)
  assert.equal(image.pick(-1, 40), undefined)
  assert.ok(image.pixels.filter((x, i) => i % 4 === 3 && x > 0).length > 100000)
  assert.ok(inspectSurface({ ...s, h: net(1) }).K < 0)
})
test('atlas transport uses the induced metric, survives project round trip and restores paint', () => {
  const initial = initialAtlas()
  initial.steps = 96
  const s = JSON.parse(JSON.stringify(withShape(initial, 'A', net(0))))
  const study = studyAtlas(s)
  const end = carried({ ...s, phase: 1 }, study)
  near(end.length, carried(s, study).length, 1e-5)
  end.x.forEach((x, i) => near(x, study.get('y').data[i]))
  assert.match(study.source, /sculpt\(A/)
  assert.equal(studyAtlas(withShape(s, 'A')).source, studyAtlas(initial).source)
  assert.throws(() => withShape(s, 'F', net(0)))
})
test('map projection, spherical cut locus and metric circles', () => {
  const s = { ...newSculpt(), uv: [0.25, 0.2] }
  const I = [1, 0, 0, 0, 1, 0, 0, 0, 1]
  const { panels, tangent } = curves(s, I, 0.65)
  tangent.flat().forEach((v, i) => near(v, i % 3 === 0 ? 1 : 0))
  near(panels[1].input[0][0], 2 * Math.tan(0.325))
  near(panels[2].input[0][0], 2 * Math.tanh(0.325))
  near(panels[3].input[0][0], 0.65 / Math.sqrt(2))
  assert.ok(
    curves(
      s,
      I.map((x) => 8 * x),
      0.65,
    ).panels[1].output.every((v) => v === null),
  )
  assert.throws(() => curves(s, [], 1))
})
