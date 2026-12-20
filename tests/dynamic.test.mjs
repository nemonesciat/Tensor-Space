import test from 'node:test'
import assert from 'node:assert/strict'
import { defaults, simulate, csv, dynamicSeed } from '../src/geometry/dynamic.ts'
import { camera } from '../src/views/living-plot.ts'
import { stage, markers, timeline } from '../src/views/dynamic-plot.ts'
const a = simulate(defaults())
const frozen = simulate({ ...defaults(), gain: 0 })
test('feedback changes later transport while the driver stays autonomous', () => {
  const last = (r) => r.read(12).value.data
  assert.deepEqual(last(frozen), [1, 0, 0])
  assert.deepEqual(a.read(1).value.data, frozen.read(1).value.data)
  assert.deepEqual(
    a.legs.map((x) => x.info.next),
    frozen.legs.map((x) => x.info.next),
  )
  assert.ok(last(a)[0] < -0.23)
  assert.ok(last(simulate({ ...defaults(), b: 0 }))[0] > 0.93)
  const fine = last(simulate({ ...defaults(), steps: 96 }))
  assert.ok(Math.hypot(...fine.map((x, i) => x - last(a)[i])) < 2e-7)
  assert.equal(csv(a).split('\n').length, 13)
  assert.equal(a.read(12).metric.stamps.length, 5)
})
test('render the start, midflight and final arrival with finite coordinates', () => {
  const ctx = new Proxy(
    {},
    {
      get:
        () =>
        (...args) =>
          args.filter((x) => typeof x === 'number').forEach((x) => assert.ok(Number.isFinite(x))),
    },
  )
  for (const t of [0, 2.5, 12]) {
    const view = stage(a, Math.floor(t), camera(), ctx)
    markers(ctx, view, a.read(t), frozen.read(t), 0)
    timeline(ctx, a, frozen, t)
  }
})
test('preserve mixed slot types and reject invalid routes and rows', () => {
  const seed = { sizes: [2, 2], dual: [false, true], unit: 'Pa', data: [1, 0.4, -0.2, -0.7] }
  const r = simulate({ ...defaults(), seed, row: 2 })
  assert.deepEqual(dynamicSeed(r.legs[0].start), seed)
  for (const option of [
    { row: 3 },
    { ticks: 21 },
    {
      path: [
        [0, 0],
        [2, 0],
      ],
    },
  ])
    assert.throws(() => simulate({ ...defaults(), seed, ...option }))
})
