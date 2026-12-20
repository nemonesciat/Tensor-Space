import test from 'node:test'
import assert from 'node:assert/strict'
import {
  buildDiagram,
  demos,
  initialDiagram,
  compareDiagrams,
} from '../src/geometry/diagram-environment.ts'
import { blank, place, itinerary, workshop } from '../src/geometry/network-atlas.ts'
import { atlasXY, atlasHit } from '../src/views/network-atlas-plot.ts'
import { drawDiagram } from '../src/views/diagram-plot.ts'
import { geometry } from '../src/tensorscript/fields/geometry.ts'
import { relocate } from '../src/views/network-atlas-ui.ts'
const near = (a, b, tol = 1e-7) => assert.ok(Math.abs(a - b) < tol, a + ' vs ' + b)
const ctx = new Proxy(
  {},
  {
    get:
      () =>
      (...args) =>
        args.filter((a) => typeof a === 'number').forEach((a) => assert.ok(Number.isFinite(a))),
  },
)
test('painted and flat share routes, converge under refinement and replay after restore', () => {
  const s = workshop(initialDiagram()),
    c = compareDiagrams(s)
  near(c.left.values[4].data[0], 0)
  near(c.right.values[4].data[0], 0.95240633867)
  s.steps = 96
  near(compareDiagrams(s).right.values[4].data[0], c.right.values[4].data[0], 0.0001)
  s.map.atlas.tiles = [[], [], []]
  near(compareDiagrams(s).gaps[3], 0)
})
test('all six networks with automatic routing, including compound nodes and mixed tensors', () => {
  for (const src of demos) {
    const s = buildDiagram(src, 0.5)
    s.map = place(s)
    s.left = 8
    s.right = 7
    const c = compareDiagrams(JSON.parse(JSON.stringify(s)))
    assert.match(c.right.source, /crossEdge/)
    for (const side of ['left', 'right']) {
      const graph = geometry(c[side].source)
      c.keys.forEach((k, i) =>
        assert.deepEqual(graph.nodes.find((n) => n.name === k).data, c[side].values[i].data),
      )
      drawDiagram({ getContext: () => ctx }, s, c, side, '0-1')
    }
  }
})
test('user-defined loop and extra winding, bad joins and disconnected moves', () => {
  const s = initialDiagram()
  const p = (s.map = blank(s))
  s.left = 7
  s.right = 8
  p.atlas.joins.push({ a: 'AE', b: 'AW', sign: -1 })
  p.paths['0-1'] = 'AE@.5 AE@-.5'
  const c = compareDiagrams(s)
  assert.equal(itinerary(p, c.links[0]).length, 2)
  for (const bad of ['AE@1', 'BB', 'AN', 'AE@foo', 'AE '.repeat(9)]) {
    p.paths['0-1'] = bad
    assert.throws(() => compareDiagrams(s))
  }
  p.atlas.tiles.push([])
  relocate(p, 1, 1)
  assert.equal(p.paths['0-1'], undefined)
  assert.throws(() => compareDiagrams(s), /No route/)
  p.atlas.joins.push({ a: 'AS', b: 'BN', sign: 1 })
  p.atlas.shapes = { B: Array(25).fill(0.7) }
  s.bends['0-1'] = [0.2, 0.4]
  assert.match(compareDiagrams(s).left.source, /sculpt/)
  p.atlas.joins.push({ a: 'AS', b: 'BE', sign: 1 })
  assert.throws(() => compareDiagrams(s), /free edges/)
})
test('six tile hit testing and custom transit across intermediate patches', () => {
  const s = workshop(initialDiagram())
  const p = s.map
  p.atlas.tiles.push([], [], [])
  for (const [i] of p.atlas.tiles.entries()) {
    const q = atlasHit(p, atlasXY(p, i, [0.3, -0.4]))
    assert.equal(q.tile, i)
    near(q.uv[0], 0.3)
    near(q.uv[1], -0.4)
  }
  relocate(p, 1, 2)
  p.paths['0-1'] = 'AE@-.32 BN@.15'
  const c = compareDiagrams(s)
  assert.equal(itinerary(p, c.links[0]).length, 2)
  drawDiagram({ getContext: () => ctx }, s, c, 'right', '0-1')
})
