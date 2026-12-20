import test from 'node:test'
import assert from 'node:assert/strict'
import { animateNetwork, twistedStudy } from '../src/geometry/living.ts'
import { fold } from '../src/geometry/fold.ts'
import { camera, mesh, scene, overlay } from '../src/views/living-plot.ts'
import {
  compareDiagrams,
  initialDiagram,
  demos,
  buildDiagram,
} from '../src/geometry/diagram-environment.ts'
import { workshop, place } from '../src/geometry/network-atlas.ts'
import { geometry } from '../src/tensorscript/fields/geometry.ts'
import { boundary, edges } from '../src/tensorscript/fields/atlas.ts'
const ctx = new Proxy(
  {},
  {
    get:
      () =>
      (...args) =>
        args.filter((x) => typeof x === 'number').forEach((x) => assert.ok(Number.isFinite(x))),
  },
)
test('all signed folds keep the entire joined edge coincident', () => {
  const a = workshop(initialDiagram()).map.atlas
  for (const exit of edges)
    for (const entry of edges)
      for (const sign of [-1, 1]) {
        a.joins = [{ a: 'A' + exit, b: 'B' + entry, sign }]
        for (const angle of [-1, 0, 0.76]) {
          const m = fold(a, angle, false)
          for (const t of [-0.5, 0, 0.65])
            assert.ok(
              m.point(0, boundary(exit, t)).distanceTo(m.point(1, boundary(entry, t * sign))) <
                1e-9,
            )
        }
      }
})
test('Möbius display and transport agree at the two sides of the seam', () => {
  const s = twistedStudy(),
    a = animateNetwork(s, compareDiagrams(s), 'right'),
    w = a.wires.find((w) => w.e.id === '0-3')
  const m = fold(s.map.atlas, 0.4, false)
  assert.ok(m.point(0, [1, 0.2]).distanceTo(m.point(0, [-1, -0.2])) < 1e-9)
  assert.equal(w.legs[0].at(s.steps).value.data[1], 2)
  assert.equal(w.legs[1].at(0).value.data[1], -2)
  assert.equal(w.legs[1].at(0).value.data[12], 1)
})
test('selected samples replay in the interpreter across charts and waypoints', () => {
  const s = workshop(initialDiagram())
  s.bends['0-1'] = [0.1, 0.6]
  const a = animateNetwork(s, compareDiagrams(s), 'right')
  for (const w of a.wires)
    for (const t of [0.12, 0.48, 0.89, 1]) {
      const time = (t + w.stage) / a.depth
      const probe = geometry(w.snapshot(time)).nodes.at(-1)
      const v = w.sample(time)
      assert.deepEqual(probe.site, v.site)
      assert.deepEqual(probe.data, v.value.data)
    }
})
test('all built-in diagrams render stages and valid endpoints, including sculpted patches', () => {
  for (const src of demos) {
    const s = buildDiagram(src, 0.5)
    s.map = place(s)
    s.right = 7
    s.map.atlas.shapes = { B: Array(25).fill(0.38) }
    const a = animateNetwork(s, compareDiagrams(s), 'right'),
      cam = camera()
    const view = scene(a, mesh(a, cam.fold), cam, ctx, a.wires[0].e.id)
    for (const w of a.wires) {
      assert.equal(w.sample(1).site.metric, 'g' + 'ABC'[s.map.tiles[w.e.to]])
      assert.deepEqual(w.sample(1).site.point, s.points[w.e.to])
      assert.ok(w.stage >= 0 && w.stage < a.depth)
    }
    for (let i = 0; i <= a.depth; i++) overlay(a, view, ctx, i / a.depth, a.wires[0].e.id)
  }
})
