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
  assert.equal(Object.keys(geometryExamples).length, 9)
  for (const [id, source] of Object.entries(geometryExamples)) {
    const graph = geometry(source)
    const field = graph.nodes[0].field
    const n = field.point.length,
      w = field.point.map((_, i) => Number(!i))
    const view = id === 'metric-schwarzschild' ? 'orbit' : id === 'metric-round' ? 'sphere' : '0,1'
    const comoving = ['metric-isotropic', 'metric-mixed'].includes(id)
    const v = comoving
      ? [0, 0, 0, 1]
      : view === 'orbit'
        ? [0, 0, 0.096225, 1.41421356]
        : field.point.map((_, i) => (i === 1 ? 0.85 : 0))
    const path = geodesic(
      field,
      v,
      w,
      comoving ? 1 : view === 'orbit' ? 60 : view === 'sphere' ? 7.5 : 2,
      96,
    )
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
import { homeCamera, zoomAt } from '../src/views/manifold-plot.ts'
test('zoom keeps the cursor fixed and clamps magnification', () => {
  const camera = { ...homeCamera(), x: 10, y: -30 }
  const a = zoomAt(camera, 2, 90, 20)
  assert.equal((90 - a.x) / a.zoom, 80)
  assert.equal((20 - a.y) / a.zoom, 50)
  assert.equal(zoomAt(a, 100).zoom, 8)
  assert.equal(zoomAt(a, 0.001).zoom, 0.4)
})
test('following a sample centers the point in all projections and leaves the trace untouched', () => {
  for (const [id, view] of [
    ['metric-round', 'sphere'],
    ['metric-round', '0,1'],
    ['metric-schwarzschild', 'orbit'],
  ]) {
    const field = geometry(geometryExamples[id]).nodes[0].field
    const path = parallelLoop(
      field,
      field.point.map((_, i) => Number(!i)),
      0.2,
      96,
    )
    const before = structuredClone(path)
    let center
    const context = Object.create(ctx)
    context.arc = (x, y) => {
      center = [x, y]
    }
    for (const i of [0, 36, 96]) {
      drawPath({ width: 2080, getContext: () => context }, path, i, view, 2, -1, {
        ...homeCamera(),
        zoom: 4,
        follow: true,
      })
      assert.ok(Math.hypot(...center) < 1e-8)
    }
    assert.deepEqual(path, before)
  }
})
test('floating experiment canvases participate in layout', () => {
  const css = readFileSync('src/views/bench.css', 'utf8')
  assert.match(css, /\.experiment canvas\s*\{[^}]*position:\s*static/)
  const html = readFileSync('Tensor Space.html', 'utf8')
  for (const text of ['Follow point', 'Plot only', 'Maximize', 'Show editor'])
    assert.ok(html.includes(text))
})
import { tidalHistory } from '../src/tensorscript/fields/tides.ts'
import { drawSphere } from '../src/views/sphere-draw.ts'
test('cloud lessons include a drawable numerical separation map for each layer', () => {
  for (const [id, example] of [
    ['fall', 'metric-schwarzschild'],
    ['metric-mixed', 'metric-mixed'],
    ['metric-isotropic', 'metric-isotropic'],
  ]) {
    assert.ok(lessons.some((l) => l.kind === 'tides' && l.id === id))
    const field = geometry(geometryExamples[example]).nodes[0].field
    const frames = tidalHistory(
      field,
      [0, 0, 0, id === 'fall' ? Math.sqrt(1.5) : 1],
      id === 'fall' ? 11 : 1,
      96,
    )
    assert.equal(frames.length, 97)
    for (const m of frames.at(-1).maps)
      drawSphere({ getContext: () => ctx }, m, 0.46, 0.36, 58, '#66ebd3', true)
  }
})
test('built lab has separate plot limits and editor controls', () => {
  const html = readFileSync('Tensor Space.html', 'utf8')
  for (const label of [
    'Editor only',
    'Plot limit',
    'Tidal cloud',
    'Insert separation J',
    'Insert tide T',
  ])
    assert.ok(html.includes(label))
})
