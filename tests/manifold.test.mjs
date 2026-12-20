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
  assert.equal(Object.keys(geometryExamples).length, 12)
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
      // A reflected seam closes in one circuit only on the centerline.
      if (id === 'mobius' && end.point[1] !== 0)
        assert.throws(() => geometry(source, { metric: 'g', point: end.point }), /reflected seam/)
      const point = id === 'mobius' ? [end.point[0], 0] : end.point
      assert.equal(geometry(source, { metric: 'g', point }).nodes[0].field.point.length, n)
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
import { scene, terrain, paths } from '../src/views/relief-plot.ts'
test('sculptor previews a focus, a spreading well and an undeformed reference', () => {
  const pin = { x: 0, y: 0.45, height: 0.32, width: 1.1 }
  const hill = scene([pin], true),
    well = scene([{ ...pin, height: -0.32 }], true),
    flat = scene([], false)
  assert.equal(hill.focus.length, 1)
  assert.equal(well.focus.length, 0)
  assert.ok(well.central.at(-1).j > 2)
  assert.ok(hill.central.at(-1).j < 0)
  for (const ray of flat.rays)
    for (const p of ray) {
      assert.equal(p.y, ray[0].y)
      assert.equal(p.j, 1)
    }
  for (const m of [flat, hill, well]) {
    terrain(ctx, m, 0)
    for (const t of [0, 132, 192]) paths(ctx, m, t)
  }
  assert.equal(lessons.filter((l) => l.kind === 'relief').length, 7)
})
test('sculpted field opens with the same launch and agrees with the cloud solver', () => {
  const a = scene([{ x: 0, y: 0.45, height: 0.32, width: 1.1 }], true)
  const field = geometry(a.field.source).nodes[0].field
  const frames = tidalHistory(field, a.field.velocity, 6.4, 96)
  for (const [i, f] of frames.entries()) {
    const p = a.central[2 * i]
    assert.ok(Math.abs(f.maps[0][1][1] - p.j) < 1e-5)
    assert.ok(Math.hypot(f.point[0] - p.x, f.point[1] - p.y) < 1e-5)
  }
  const html = readFileSync('Tensor Space.html', 'utf8')
  for (const label of ['reliefLab', 'First focus', 'reliefColumns', 'Open in Manifold Laboratory'])
    assert.ok(html.includes(label))
})
import { measure } from '../src/views/gram-view.ts'
test('directional overlay, metric duals and saved Gram source agree', () => {
  const m = scene([{ x: 0, y: 0, width: 1, height: 0, angle: 35, stretch: 0.23 }], false)
  terrain(ctx, m, 0)
  const p = m.field.sample(0, 0),
    u = [1, 0.3],
    v = [-0.1, 1]
  const a = measure(p, u, v)
  assert.ok(Math.abs(a.density - 1) < 1e-10)
  assert.ok(Math.abs(a.det - a.area ** 2) < 1e-10)
  const [x, y] = a.root(u)
  assert.ok(Math.abs(x * x + y * y - a.entries[0]) < 1e-10)
  const nodes = geometry(a.source).nodes
  assert.deepEqual(nodes.find((n) => n.name === 'uFlat').data, a.duals[0])
  assert.equal(nodes.find((n) => n.name === 'area2').data[0], a.det)
  assert.equal(measure(p, v, u).oriented, -a.oriented)
  assert.equal(measure(p, u, u).area, 0)
  assert.ok(m.central.every((r) => Number.isFinite(r.j)))
})
import { painted, landscape } from '../src/views/field-paint.ts'
test('painted field matches emitted TensorScript for a full brush palette and tilted metrics', () => {
  const pins = [1, 2, 3].map((i) => ({
    x: i - 2,
    y: 0.1 * i,
    height: 0.1 * i,
    width: 1.17,
    stretch: 0.23,
    angle: i * 34,
  }))
  const spots = Array.from({ length: 8 }, (_, i) => ({
    x: i * 0.63 - 2,
    y: i * 0.2 - 0.5,
    width: 0.25 + i * 0.2,
    sign: i % 2 ? -1 : 1,
  }))
  for (const plane of [scene([], false).field, scene(pins, false).field]) {
    const field = painted(plane, spots)
    landscape(ctx, field, true)
    landscape(ctx, field, false)
    for (const [x, y] of [
      [0, 0],
      [0.4, -0.1],
      [-1, 0.65],
    ]) {
      const f = field.at(x, y)
      const snapshot = geometry(field.snapshot(x, y)).nodes
      assert.deepEqual(snapshot[0].field.point, [x, y, 0, 0])
      assert.ok(Math.abs(snapshot.find((n) => n.name === 'L').data[0] - f.laplacian) < 1e-10)
      const a = Object.fromEntries(
        geometry(field.source, { metric: 'g', point: [x, y, 0, 0] }).nodes.map((n) => [
          n.name,
          n.data,
        ]),
      )
      const same = (u, v) => u.forEach((z, i) => assert.ok(Math.abs(z - v[i]) < 1e-10))
      same([f.v], a.f)
      same(f.d, a.df)
      same(f.d, a.dual)
      same(f.grad, a.V)
      same(f.hessian, [a.H[0], a.H[1], a.H[4], a.H[5]])
      same([f.laplacian, f.laplacian, 0], [a.L[0], a.flux[0], a.check[0]])
    }
    assert.equal(geometry(painted(plane, []).source).nodes.at(-1).data[0], 0)
  }
})

import { cell, coords, edges, diffuse, sheetSource } from '../src/algebra/sheets.ts'
test('sheet seams and axis couplings transfer mass to exactly the indicated neighbors', () => {
  const seed = Array(256).fill(0)
  seed[3] = 1
  for (let i = 0; i < 256; i++) assert.equal(cell(...coords(i)), i)
  for (const dim of [2, 3, 4])
    for (const seam of ['open', 'wrap', 'flip']) {
      const links = edges(seam, dim)
      const next = diffuse(seed, links, 0.1)
      assert.equal(next[0], seam === 'wrap' ? 0.1 : 0)
      assert.equal(next[12], seam === 'flip' ? 0.1 : 0)
      assert.equal(next[19], dim >= 3 ? 0.1 : 0)
      assert.equal(next[67], dim === 4 ? 0.1 : 0)
      assert.deepEqual(geometry(sheetSource(next)).nodes[0].data, next)
      let a = seed
      for (let i = 0; i < 80; i++) a = diffuse(a, links, 0.125)
      assert.ok(Math.min(...a) >= -1e-15)
      assert.ok(Math.abs(a.reduce((x, y) => x + y, 0) - 1) < 1e-12)
    }
  assert.throws(() => diffuse(seed, [], 0.2))
})
