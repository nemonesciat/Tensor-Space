import test from 'node:test'
import assert from 'node:assert/strict'
import { initialDesk, validateDesk, panes, removeTab, dock, tab } from '../src/project/studio.ts'
import { direction, field, drawField } from '../src/views/studio-field.ts'
import { describe } from '../src/views/studio-editors.ts'
import { archive } from '../src/project/archive.ts'

test('a pane can move between a split, a floating group and a tab without losing its camera', () => {
  const d = initialDesk(),
    l = d.layout
  const [first, second, last] = panes(l)
  const moved = last.tabs[0]
  moved.yaw = 2
  removeTab(l, last)
  dock(l, first, moved, 'Float')
  assert.equal(panes(l).length, 4)
  removeTab(l, l.floats[0])
  dock(l, second, moved, 'Right')
  assert.equal(panes(l)[2].tabs[0], moved)
  removeTab(l, panes(l)[2])
  dock(l, first, moved, 'Tab')
  assert.equal(first.tabs[first.active].yaw, 2)
  assert.deepEqual(validateDesk(JSON.parse(JSON.stringify(d))), d)
})
test('malformed editor layouts fail before changing any part, older files get the closed desk', () => {
  const a = archive()
  let current = initialDesk(),
    changes = 0
  a.register(
    'earlier',
    () => 0,
    () => () => changes++,
  )
  a.register(
    'desk',
    () => current,
    (x) => {
      const candidate = validateDesk(x)
      return () => {
        current = candidate
      }
    },
    initialDesk,
  )
  for (const mutate of [
    (l) => (l.root.ratio = 2),
    (l) => (panes(l)[0].tabs[0].view = 'Invalid'),
    (l) => (panes(l)[1].active = -1),
    (l) => l.floats.push({}),
    (l) => (panes(l)[0].tabs = Array(25).fill(tab('Sphere'))),
  ]) {
    const raw = JSON.parse(a.save())
    mutate(raw.sections.desk.layout)
    assert.throws(() => a.open(raw), /desk/)
  }
  assert.equal(changes, 0)
  const old = JSON.parse(a.save())
  delete old.sections.desk
  current.open = true
  a.open(old)
  assert.equal(current.open, false)
})
const map = { kind: 'map', value: [1, 2, 0, 0, 3, 0, 0, 0, 4] }
test('the unit sphere and chart sample a map, never an untyped sheet with the same nine values', () => {
  assert.equal(describe(map).geometry, null)
  assert.ok(
    describe({ ...map, kind: 'tensor', axes: { labels: ['i', 'j'], sizes: [3, 3] } }).geometry,
  )
  assert.deepEqual(field(map, direction(0, 0)), [0, 0, 4])
  assert.ok(Math.abs(Math.hypot(...direction(1.4, -0.38)) - 1) < 1e-14)
})
test('clicking a rotated sphere and its chart recovers the same direction', () => {
  const d = initialDesk(),
    t = tab('Sphere')
  const ctx = new Proxy({}, { get: () => () => {} })
  const canvas = {
    clientWidth: 600,
    clientHeight: 400,
    getContext: () => ctx,
    getBoundingClientRect: () => ({ left: 0, top: 0 }),
  }
  const lon = 0.76,
    lat = 0.41
  const [i, j, k] = direction(lon + t.yaw, lat)
  globalThis.window = { devicePixelRatio: 1 }
  globalThis.ResizeObserver = class {
    observe() {}
    disconnect() {}
  }
  try {
    for (const view of ['Sphere', 'Chart']) {
      t.view = view
      let picked
      const close = drawField(canvas, map, t, d, (x, y) => (picked = [x, y]))
      canvas.onclick(
        view === 'Sphere'
          ? {
              clientX: 300 + 156 * i,
              clientY: 200 - 156 * (Math.cos(t.pitch) * j - Math.sin(t.pitch) * k),
            }
          : { clientX: 300 + (276 * lon) / Math.PI, clientY: 200 - (276 * lat) / Math.PI },
      )
      assert.ok(Math.hypot(picked[0] - lon, picked[1] - lat) < 1e-12)
      close()
    }
  } finally {
    delete globalThis.window
    delete globalThis.ResizeObserver
  }
})
