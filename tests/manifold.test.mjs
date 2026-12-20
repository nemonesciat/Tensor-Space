import test from 'node:test'
import assert from 'node:assert/strict'
import { geometry } from '../src/tensorscript/fields/geometry.ts'
import { geodesic, parallelLoop } from '../src/tensorscript/fields/manifold.ts'
import { geometryExamples } from '../src/tensorscript/experiments.ts'
import { drawPath } from '../src/views/manifold-plot.ts'
import { readFileSync } from 'node:fs'
import { lessons } from '../src/library/lessons.ts'
const ctx = new Proxy(
  { createRadialGradient: () => ({ addColorStop() {} }) },
  {
    get: (obj, k) =>
      obj[k] ??
      ((...args) =>
        args.filter((x) => typeof x === 'number').forEach((x) => assert.ok(Number.isFinite(x)))),
  },
)
test('all geometry examples trace finite paths and transport vectors around closed loops', () => {
  assert.equal(Object.keys(geometryExamples).length, 7)
  for (const [id, source] of Object.entries(geometryExamples)) {
    const graph = geometry(source)
    const field = graph.nodes[0].field
    const n = field.point.length,
      w = field.point.map((_, i) => Number(!i))
    const view = id === 'metric-schwarzschild' ? 'orbit' : id === 'metric-round' ? 'sphere' : '0,1'
    const v =
      view === 'orbit'
        ? [0, 0, 0.096225, 1.41421356]
        : field.point.map((_, i) => (i === 1 ? 0.85 : 0))
    const path = geodesic(field, v, w, view === 'orbit' ? 60 : view === 'sphere' ? 7.5 : 2, 96)
    const loop = parallelLoop(field, w, 0.2, 96)
    for (const sample of [path, loop]) {
      assert.equal(sample.length, 97)
      const end = sample.at(-1)
      assert.ok(Math.abs(end.parallel2 - sample[0].parallel2) < 1e-5, id)
      if (sample === loop)
        assert.ok(Math.hypot(...end.point.map((x, i) => x - field.point[i])) < 1e-10)
      else assert.ok(Math.abs(end.speed2 - sample[0].speed2) < 1e-5, id)
      assert.equal(
        geometry(source, { metric: 'g', point: end.point }).nodes[0].field.point.length,
        n,
      )
      drawPath({ getContext: () => ctx }, sample, 45, view, 0.65, 0.38)
    }
  }
})
test('standalone application carries both geometry lessons and linked sample sources', () => {
  const html = readFileSync('Tensor Space.html', 'utf8')
  for (const id of ['typed', 'manifold']) assert.ok(lessons.some((l) => l.id === id))
  for (const text of [
    'showManifold',
    'metricLab',
    'metric-schwarzschild',
    'Insert typed snapshot',
    'transformConnection',
  ])
    assert.ok(html.includes(text), text)
})
