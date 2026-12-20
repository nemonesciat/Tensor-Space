import { lab, type Insert } from './lab-kit.ts'
import { inlineEditor, literalEdits } from './inline-code.ts'
import { studioFile } from '../project/archive.ts'
import {
  initialAtlas,
  metricLength,
  withShape,
  studyAtlas,
  carried,
  extend,
  reversed,
  visit,
  names,
  type Atlas,
} from '../geometry/atlas.ts'
import { backdrop, overlay, hit } from './atlas-plot.ts'
import { paintScale } from '../tensorscript/fields/atlas.ts'

const html = `<div class="controls"><button data-network>Place Workbench network</button><button data-sculpt>3D sculptor</button><button data-original>Restore paint on current tile</button><button data-new>New square</button><button data-demo>Turned seam</button><button data-band>Twisted band</button><button data-add>+ Patch</button><button data-drop>Remove last</button><button data-undo>Undo</button><button data-redo>Redo</button></div>
<div class="seamGrid"><div>
<div class="controls"><b>Tool</b><button data-join>Stitch</button><button data-brush>Paint</button><button data-route>Route</button><button data-erase>Erase</button><label><input type="checkbox" data-flip> Reverse next join</label></div>
<small data-hint></small><div role="alert" data-warning></div>
<canvas data-board width="1680" height="620" aria-label="Editable square charts, route and painted length scale"></canvas>
<small>On sculpted tiles teal shows area stretch. On painted tiles teal stretches lengths · orange shrinks them · gold marks the route. Matching seam numbers and dots identify corresponding edges and ends.</small>
<div class="controls"><button data-go>▶ Travel</button><button data-zero>Start</button><input type="range" data-time min="0" max="1000" aria-label="Position on route"><button data-end>End</button><button data-reverse>Reverse route</button></div>
<b>Unfolded route</b> <small>Chart turns and reflections removed. Returning or overlapping tiles can cover earlier visits. Cyan x · coral T(x) · violet α levels. Arrow lengths capped.</small>
<canvas data-strip width="1680" height="560" aria-label="Route with adjacent squares unfolded"></canvas>
</div>
<div class="seamSide"><b>01　Metric brush</b>
<label>Strength <input data-strength type="range" min="-0.6" max="0.6" step="0.05" value="0.45"><output data-power></output></label>
<label>Radius <input data-radius type="range" min=".2" max="1" step=".05" value=".5"><output data-size></output></label>
<div class="controls"><button data-flat>Clear paint</button><button data-reset>Restart route</button></div>
<b>02　Edge identifications</b><div class="controls" data-links></div>
<b>03　Transport</b><pre data-now></pre>
<label>Steps per segment <select data-steps><option>12</option><option>24</option><option>48</option><option>96</option></select></label>
<label>Vector x <input data-x></label><label>Covector α <input data-a></label><label>Mixed T <input data-tensor></label>
<button data-apply>Apply components</button>
<div class="controls"><button data-inline>Edit here</button><button data-open>Open TensorScript</button><button data-download>Save .tsr</button><button data-insert>Insert schematic</button></div>
</div></div>
<details open><summary>Workshop · What changes at a seam?</summary>
<p>Press Travel. Watch x turn as it moves from the east edge of A to the south edge of B. Compare its direction in the unfolded view. Clear paint and replay. The chart changes remain, while the unfolding now shows a constant vector. Undo to bring back the painted metric.</p>
<p>For your own atlas choose New square, add a patch, then Stitch two edges. Click a join below Edge identifications to remove it. Using a join in a route locks it until you restart that route. In Route mode click a joined edge of the final tile to cross there. Each visit has one editable interior point.</p>
<p>The squares are coordinate charts. The metric scales lengths by exp(f) and fades smoothly to Euclidean at the seams. Transport avoids corners. Check the change in metric length and refine the integration before interpreting small differences. Save the project for all tiles and joins. TensorScript replays the selected route.</p></details>`
const fmt = (x: number) => String(+x.toPrecision(6))
const row = (v: number[]) => v.map(fmt).join('  ')
export function atlasUI(insert: Insert, openGeometry: (source: string) => void) {
  const { root, q, open, play, stop } = lab(
    'atlasLab',
    'Manifold construction · Paint and stitch',
    html,
    1260,
  )
  const el = (id: string) => q<HTMLInputElement>('[data-' + id + ']')
  const board = q<HTMLCanvasElement>('[data-board]'),
    strip = q<HTMLCanvasElement>('[data-strip]')
  const bg = document.createElement('canvas'),
    developed = document.createElement('canvas')
  let s = initialAtlas(),
    study = studyAtlas(s),
    pending = '',
    tool = 'brush',
    running = false
  let charts: ReturnType<typeof backdrop>, unfolded: typeof charts
  const undo: Atlas[] = [],
    redo: Atlas[] = []
  function pause() {
    stop()
    running = false
    el('go').textContent = '▶ Travel'
  }
  function draw() {
    const m = carried(s, study),
      { x, a, T, i, tile, point } = m
    overlay(board, bg, charts, false, m)
    overlay(strip, developed, unfolded, true, m)
    el('time').value = String(Math.round(s.phase * 1000))
    const first = s.route[0],
      start = metricLength(s, first.tile, first.via, s.x)
    el('now').textContent =
      s.route.map((v, j) => (j === i ? '[' + names[v.tile] + ']' : names[v.tile])).join(' → ') +
      '\n(u,v)  ' +
      row(point) +
      '\nx      ' +
      row(x) +
      '\nα      ' +
      row(a) +
      '\nT    [ ' +
      row(T.slice(0, 2)) +
      ' ]\n     [ ' +
      row(T.slice(2)) +
      ' ]\nα(x)  ' +
      fmt(x[0] * a[0] + x[1] * a[1]) +
      '   tr T  ' +
      fmt(T[0] + T[3]) +
      (s.shapes?.[names[tile]]
        ? '\nSculpted metric'
        : '\nLength scale  ' + fmt(paintScale(point, s.tiles[tile]))) +
      '\n‖x‖g  ' +
      fmt(m.length) +
      '    Δ ' +
      fmt(m.length - start) +
      '\nMax leg drift  ' +
      fmt(study.drift)
  }
  function refresh() {
    charts = backdrop(bg, s, study, false, pending)
    unfolded = backdrop(developed, s, study, true, '')
    for (const id of ['join', 'brush', 'route', 'erase']) el(id).classList.toggle('on', tool === id)
    const last = names[s.route.at(-1)!.tile]
    el('hint').textContent =
      tool === 'join'
        ? pending
          ? 'Selected ' +
            pending +
            '. Click another free edge, or select the first again to cancel.'
          : 'Click two free edges. E and W use v, N and S use u.'
        : tool === 'route'
          ? 'Click inside ' +
            last +
            ' to move the last waypoint or click a joined edge of ' +
            last +
            ' to cross. Restart route to choose another starting tile.'
          : tool === 'erase'
            ? 'Click a patch to remove its nearest stamp.'
            : 'Click inside a tile to stamp the metric. Up to five stamps per tile. Negative strength compresses lengths.'
    el('undo').disabled = !undo.length
    el('redo').disabled = !redo.length
    el('add').disabled = s.tiles.length === 6
    el('drop').disabled = s.tiles.length === 1
    el('steps').value = String(s.steps)
    el('x').value = s.x.join(', ')
    el('a').value = s.a.join(', ')
    el('tensor').value = s.T.join(', ')
    el('links').replaceChildren(
      ...s.joins.map((j, i) => {
        const b = document.createElement('button')
        b.textContent = i + 1 + '  ' + j.a + ' ↔ ' + j.b + (j.sign === 1 ? ' +' : ' −') + ' ×'
        b.onclick = () =>
          attempt(() => {
            if (s.route.some((v) => v.exit === j.a || v.exit === j.b))
              throw Error('Restart the route before detaching a used seam.')
            change({ joins: s.joins.filter((x) => x !== j) })
          })
        return b
      }),
    )
    if (!s.joins.length) el('links').textContent = 'All edges free'
    draw()
  }
  function apply(next: Atlas, remember = true) {
    pause()
    const result = studyAtlas(next)
    if (remember) {
      undo.push(structuredClone(s))
      if (undo.length > 32) undo.shift()
      redo.length = 0
    }
    s = next
    study = result
    pending = ''
    el('warning').textContent = ''
    refresh()
  }
  function attempt(fn: () => void) {
    el('warning').textContent = ''
    try {
      fn()
    } catch (e) {
      el('warning').textContent = (e as Error).message
    }
  }
  function change(patch: Partial<Atlas>) {
    attempt(() => apply({ ...s, ...patch }))
  }
  function mode(key: string) {
    tool = key
    pending = ''
    el('warning').textContent = ''
    refresh()
  }
  for (const id of ['join', 'brush', 'route', 'erase']) el(id).onclick = () => mode(id)
  el('new').onclick = () => {
    change({ tiles: [[]], shapes: {}, joins: [], route: [visit(0)], phase: 0 })
    mode('join')
  }
  el('demo').onclick = () => {
    apply(initialAtlas())
    mode('brush')
  }
  el('band').onclick = () => {
    change({
      tiles: [[]],
      shapes: {},
      joins: [{ a: 'AE', b: 'AW', sign: -1 }],
      route: [{ ...visit(0), exit: 'AE' }, visit(0)],
      x: [0, 1],
      phase: 0,
    })
    mode('route')
  }
  el('add').onclick = () => {
    change({ tiles: [...s.tiles, []] })
    mode('join')
  }
  el('drop').onclick = () =>
    attempt(() => {
      const id = s.tiles.length - 1
      if (s.route.some((v) => v.tile === id))
        throw Error('Restart the route before removing a visited patch.')
      change({
        tiles: s.tiles.slice(0, -1),
        shapes: withShape(s, names[id]).shapes,
        joins: s.joins.filter((j) => j.a[0] !== names[id] && j.b[0] !== names[id]),
      })
    })
  el('flat').onclick = () => change({ tiles: s.tiles.map(() => []), phase: 0 })
  el('reset').onclick = () => {
    change({ route: [visit(0)], phase: 0 })
    mode('route')
  }
  el('reverse').onclick = () => change({ route: reversed(s), phase: 0 })
  el('steps').onchange = () => change({ steps: +el('steps').value })
  const read = (id: string) =>
    el(id)
      .value.split(',')
      .map((x) => (x.trim() ? +x : NaN))
  el('apply').onclick = () => change({ x: read('x'), a: read('a'), T: read('tensor') })
  el('undo').onclick = () => {
    if (undo.length) {
      redo.push(s)
      apply(undo.pop()!, false)
    }
  }
  el('redo').onclick = () => {
    if (redo.length) {
      undo.push(s)
      apply(redo.pop()!, false)
    }
  }
  function brush() {
    el('power').textContent = el('strength').value
    el('size').textContent = el('radius').value
  }
  el('strength').oninput = el('radius').oninput = () => {
    brush()
    if (tool !== 'brush') mode('brush')
  }
  board.onclick = (e) =>
    attempt(() => {
      const r = board.getBoundingClientRect(),
        p = hit(
          s.tiles.length,
          (840 * (e.clientX - r.left)) / r.width,
          (board.height * 0.5 * (e.clientY - r.top)) / r.height,
        )
      if (!p) return
      const { key, tile, t, uv } = p
      if (tool === 'join') {
        if (!key) throw Error('Click on the edge itself.')
        if (s.joins.some((j) => j.a === key || j.b === key))
          throw Error('That edge is paired. Choose a free edge.')
        if (!pending || pending === key) {
          pending = pending ? '' : key
          refresh()
          return
        }
        change({ joins: [...s.joins, { a: pending, b: key, sign: el('flip').checked ? -1 : 1 }] })
      } else if (tool === 'route') {
        if (key) change({ route: extend(s, key, t), phase: 0 })
        else if (s.route.length === 1) change({ route: [visit(tile, uv)], phase: 0 })
        else if (tile === s.route.at(-1)!.tile)
          change({ route: [...s.route.slice(0, -1), visit(tile, uv)], phase: 0 })
        else throw Error('Move the last waypoint or cross a joined edge first.')
      } else {
        if (key) throw Error('Paint inside the tile. Edges stay Euclidean.')
        if (s.shapes?.[names[tile]])
          throw Error('This tile uses its 3D metric. Restore paint first.')
        const tiles = structuredClone(s.tiles),
          marks = tiles[tile]
        if (tool === 'brush') marks.push([...uv, +el('radius').value, +el('strength').value])
        else if (marks.length) {
          const distances = marks.map(([x, y]) => Math.hypot(x - uv[0], y - uv[1]))
          marks.splice(distances.indexOf(Math.min(...distances)), 1)
        } else return
        change({ tiles })
      }
    })
  function seek(t: number) {
    s.phase = t
    draw()
  }
  el('go').onclick = () => {
    if (running) return pause()
    if (s.phase === 1) s.phase = 0
    running = true
    el('go').textContent = 'Pause'
    play((dt) => {
      seek(Math.min(1, s.phase + dt / (2.3 * s.route.length)))
      if (s.phase === 1) pause()
      return running
    })
  }
  el('time').oninput = () => {
    pause()
    seek(+el('time').value / 1000)
  }
  el('zero').onclick = () => {
    pause()
    seek(0)
  }
  el('end').onclick = () => {
    pause()
    seek(1)
  }
  el('open').onclick = () => {
    pause()
    openGeometry(study.source)
  }
  el('insert').onclick = () =>
    attempt(() => {
      pause()
      q('[role=status]').textContent = insert(study.schematic)
    })
  el('download').onclick = () => {
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([study.source], { type: 'text/plain' }))
    a.download = 'atlas.tsr'
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 4000)
  }
  inlineEditor(
    root,
    'atlas',
    () => study.source,
    pause,
    (code) => {
      const [x, a, T] = literalEdits(code, study.source, ['x', 'a', 'T'])
      apply({ ...s, x, a, T })
    },
  )
  function restore(state: Atlas) {
    undo.length = redo.length = 0
    tool = 'brush'
    apply(structuredClone(state), false)
  }
  studioFile.register(
    'atlas',
    () => structuredClone(s),
    (raw) => {
      studyAtlas(raw)
      return () => restore(raw)
    },
    initialAtlas,
  )
  document.getElementById('bench')!.addEventListener('atlas-workshop', () => {
    restore(initialAtlas())
    open()
  })
  const current = () => names[carried(s, study).tile]
  el('original').onclick = () => attempt(() => apply(withShape(s, current())))
  el('network').onclick = () => {
    pause()
    document.getElementById('bench')!.dispatchEvent(new Event('place-atlas'))
  }
  el('sculpt').onclick = () => {
    pause()
    document
      .getElementById('bench')!
      .dispatchEvent(new CustomEvent('edit-shape', { detail: current() }))
  }
  brush()
  restore(s)
  return {
    open,
    read: () => structuredClone(s),
    write: (id: string, net: number[]) => apply(withShape(s, id, net)),
  }
}
