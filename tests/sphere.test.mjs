import test from 'node:test'
import assert from 'node:assert/strict'
import { sphereModels, sphereShape, sphereFrame } from '../src/geometry/curvature-sphere.ts'
import { contract, decompose, preset, signs } from '../src/geometry/curvature.ts'
import { propagator } from '../src/geometry/deviation.ts'
import { silhouette, drawSphere } from '../src/views/sphere-draw.ts'
const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, a + ' vs ' + b)
function models(n, l = false, axis = 0, angle = 0) {
  const m = preset(n, l)
  return sphereModels(m, decompose(m, l).parts, sphereFrame(l, axis, angle))
}
test('moving frames are orthonormal, tides add and the trace measures Ricci along the observer', () => {
  for (const l of [false, true])
    for (const axis of [0, 1, 2])
      for (const a of [-1.5, 0, 0.39, 1.5]) {
        const { space, time } = sphereFrame(l, axis, a),
          g = signs(l),
          basis = [...space, time]
        const [r, w, q] = models(0, l, axis, a),
          ric = contract(preset(0, l), l)
        let expected = 0
        for (let i = 0; i < 4; i++)
          for (let j = 0; j < 4; j++) {
            near(
              basis[i].reduce((v, x, k) => v + g[k] * x * basis[j][k], 0),
              i === j ? g[i] : 0,
            )
            expected += ric[i][j] * time[i] * time[j]
            if (i < 3 && j < 3) near(r.tide[i][j], w.tide[i][j] + q.tide[i][j])
          }
        near(
          r.values.reduce((x, y) => x + y),
          expected,
        )
        near(
          w.values.reduce((x, y) => x + y),
          0,
        )
      }
})
test('positive constant curvature focuses in Euclidean signature and expands timelike separations', () => {
  for (const l of [false, true]) {
    const [r, w] = models(1, l, 2, 0.89)
    const a = sphereShape(r, 0.8, 0)
    a.lengths.forEach((x) => near(x, l ? Math.cosh(0.8) : Math.cos(0.8)))
    near(sphereShape(w, 0.8, 0).volume, 1)
  }
  near(sphereShape(models(1)[0], Math.PI / 2, 0).volume, 0)
})
test('pure Weyl changes shape despite zero tidal trace, and flat space stays fixed', () => {
  for (const l of [true, false]) {
    const [r, w, q] = models(2, l)
    const a = sphereShape(w, 0.63, 0)
    assert.ok(Math.max(...a.lengths) > 1 && Math.min(...a.lengths) < 1)
    near(sphereShape(q, 0.63, 0).volume, 1)
    near(sphereShape(r, 0.63, 0).volume, a.volume)
    near(sphereShape(models(4, l)[0], 1, 0).volume, 1)
  }
})
test('fixed tides agree with beam propagator and Taylor errors converge at orders four and six', () => {
  const [r] = models(0, true, 1, 0.58)
  const m = propagator(r.tide)(0.27).flat()
  sphereShape(r, 0.27, 0)
    .map.flat()
    .forEach((x, i) => near(x, m[i]))
  for (const degree of [2, 4]) {
    const ratio = sphereShape(r, 0.12, degree).error / sphereShape(r, 0.06, degree).error
    assert.ok(Math.abs(ratio / 2 ** (degree + 2) - 1) < 0.02)
  }
})
test('silhouettes handle projection, collapse, and finite drawing coordinates', () => {
  const e = silhouette([
    [1, 1, 0],
    [1, 1, 0],
  ])
  near(e.major, 2)
  near(e.minor, 0)
  const ctx = new Proxy(
    { createRadialGradient: () => ({ addColorStop() {} }) },
    {
      get: (obj, k) =>
        obj[k] ??
        ((...args) =>
          args.filter((x) => typeof x === 'number').forEach((x) => assert.ok(Number.isFinite(x)))),
    },
  )
  for (const shape of [models(1)[0], models(0, true, 0, 1)[0]])
    for (const t of [0, 0.15, Math.PI / 2]) {
      drawSphere({ getContext: () => ctx }, sphereShape(shape, t, 0).map, 0.35, 0.66, 60, '#00ffee')
    }
})
