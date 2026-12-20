import { lab } from './lab-kit.ts'
import { studioFile } from '../project/archive.ts'
import {
  buildDiagram,
  compareDiagrams,
  initialDiagram,
  spaces,
  demos,
  comparisonCSV,
  type Diagram,
  type Layout,
} from '../geometry/diagram-environment.ts'
import { drawDiagram, projectNode, unprojectNode } from './diagram-plot.ts'
import type { UV } from '../tensorscript/fields/paths.ts'
const panes = ['left', 'right'] as const
const html = `<div class="controls"><button data-use>Use Workbench</button>
<select data-example aria-label="Diagram examples"><option value="">Experiments…</option><option>Two routes</option><option>Order of maps</option><option>Jacobi</option><option>Dual pairing</option><option>Bilinear</option></select>
<button data-undo>Undo</button><button data-redo>Redo</button><button data-layout>Reset layout</button>
<label>Steps <select data-steps><option>12</option><option>24</option><option>48</option><option>96</option></select></label>
<label><input type="checkbox" data-pin checked> Pin reading while dragging</label><button data-csv>Compare CSV</button></div>
<small data-hint></small><div role="alert" data-warning></div>
<div class="geometryPair">${panes
  .map(
    (
      side,
    ) => `<section><div class="controls"><select data-${side} aria-label="${side} metric">${spaces.map((label) => '<option>' + label + '</option>').join('')}</select><button data-open-${side}>TensorScript</button><button data-save-${side}>Save .tsr</button></div>
<canvas data-view-${side} width="1200" height="992" aria-label="${side} diagram"></canvas><pre data-out-${side}></pre></section>`,
  )
  .join('')}</div>
<div class="controls"><label>Node <select data-node></select></label><label>u <input type="range" min="-1" max="1" step=".01" data-u></label><label>v <input type="range" min="-1" max="1" step=".01" data-v></label>
<label>Wire <select data-wire></select></label><button data-bend>Waypoint</button><button data-straight>Straight</button></div>
<small>Drag nodes or gold waypoints in either view. Solids carry tensors. Dashed lines carry scalars. Glyphs summarize local components in the first two axes. Vector arrows use normalized lengths. The readings retain all three components.</small>
<div class="controls"><button data-shape>Sample current sculptor</button><label>Metric gᵤᵤ, gᵤᵥ, gᵥᵤ, gᵥᵥ <input data-formula size="36"></label><button data-custom>Use on right</button></div>
<div data-list></div>
<details open><summary>Workshop · Two routes, one destination</summary>
<p>Choose Two routes. The upper and lower branches carry opposite vectors to gap. Select Plane on one side. Drag north onto south or bend a wire and compare the sum. Choose Jacobi to see how distinct routes alter a local identity. A nonzero routed result does not disprove the identity.</p>
<p>Node coordinates are shared. Each wire follows straight chart segments, which can curve in the display. The sphere and hyperbolic views use conformal projections. The sculpted and custom views show chart coordinates. Teal and coral on a sculpted graph indicate positive and negative Gaussian curvature. Each surface has an extra flat axis.</p>
<p>Use Workbench snapshots the last run at its current t. Compound operations execute at their parent point. Intermediates travel only along external wires. Compare components in the specified orthonormal frames. The component gap depends on this convention. Refine steps to check numerical drift.</p></details>
<details><summary>Captured schematic</summary><pre data-source></pre></details>`
const fmt = (v: number) => String(+v.toPrecision(5))
export function diagramUI(
  read: () => { source: string; t: number; layout: Layout; selected: string },
  shape: () => number[],
  editor: (code: string) => void,
) {
  const { q, open } = lab('diagramLab', 'Diagram geometry · Compare environments', html, 1340)
  const el = (id: string) => q<HTMLInputElement>('[data-' + id + ']')
  const menu = (id: string) => q<HTMLSelectElement>('[data-' + id + ']')
  const canvas = (id: string) => q<HTMLCanvasElement>('[data-view-' + id + ']')
  let s = initialDiagram(),
    result = compareDiagrams(s),
    wire = result.links[0]?.id ?? ''
  const undo: Diagram[] = [],
    redo: Diagram[] = []
  function paint() {
    const i = s.focus,
      n = result.nodes[i]
    el('hint').textContent =
      n.name +
      ' · ' +
      n.op +
      ' at (' +
      s.points[i].map(fmt).join(', ') +
      ') · component gap ' +
      fmt(result.gaps[i]) +
      ' · t = ' +
      s.t
    el('u').value = String(s.points[i][0])
    el('v').value = String(s.points[i][1])
    menu('node').selectedIndex = i
    for (const side of panes) {
      const r = result[side],
        value = r.values[i]
      drawDiagram(canvas(side), s, result, side, wire)
      const data = value.data
      const rows = Array.from({ length: Math.ceil(data.length / 3) }, (_, k) =>
        data
          .slice(k * 3, k * 3 + 3)
          .map(fmt)
          .join('   '),
      )
      el('out-' + side).textContent =
        n.name +
        ' · ' +
        n.kind +
        '   ' +
        rows.join('\n') +
        '\nComponent norm ' +
        fmt(Math.hypot(...data)) +
        ' · max wire drift ' +
        fmt(r.drift) +
        (r.turns.has(wire)
          ? '\nSelected wire · frame turn ' + fmt(r.turns.get(wire)!) + ' rad'
          : '')
    }
  }
  function refresh() {
    for (const side of panes) menu(side).selectedIndex = s[side]
    el('undo').disabled = !undo.length
    el('redo').disabled = !redo.length
    menu('steps').value = String(s.steps)
    el('formula').value = s.custom
    el('source').textContent = s.source
    menu('node').replaceChildren(...result.nodes.map((n) => new Option(n.name)))
    if (!result.links.some((e) => e.id === wire)) wire = result.links[0]?.id ?? ''
    menu('wire').replaceChildren(
      ...result.links.map(
        (e) => new Option(result.nodes[e.from].name + ' → ' + result.nodes[e.to].name, e.id),
      ),
    )
    menu('wire').value = wire
    el('bend').disabled = !wire
    el('straight').disabled = !s.bends[wire]
    el('list').replaceChildren(
      ...result.nodes.map((n, i) => {
        const b = document.createElement('button')
        b.textContent = n.name + '   Δ ' + fmt(result.gaps[i])
        b.classList.toggle('on', i === s.focus)
        b.onclick = () => {
          s.focus = i
          refresh()
        }
        return b
      }),
    )
    paint()
  }
  function attempt(fn: () => void) {
    el('warning').textContent = ''
    try {
      fn()
    } catch (e) {
      refresh()
      el('warning').textContent = (e as Error).message
    }
  }
  function update(next: Diagram, save = true) {
    const study = compareDiagrams(next)
    if (save) {
      undo.push(structuredClone(s))
      if (undo.length > 32) undo.shift()
      redo.length = 0
    }
    s = next
    result = study
    refresh()
  }
  function capture() {
    const a = read(),
      next = buildDiagram(a.source, a.t, a.layout)
    const check = compareDiagrams(next),
      i = check.nodes.findIndex((n) => n.name === a.selected)
    if (i >= 0) next.focus = i
    update({
      ...next,
      left: s.left,
      right: s.right,
      steps: s.steps,
      custom: s.custom,
      shape: s.shape,
    })
  }
  el('use').onclick = () => attempt(capture)
  menu('example').onchange = () => {
    const id = menu('example').selectedIndex - 1
    menu('example').selectedIndex = 0
    if (id >= 0) attempt(() => update(buildDiagram(demos[id], 0.5)))
  }
  el('layout').onclick = () =>
    attempt(() => update({ ...s, bends: {}, points: buildDiagram(s.source, s.t).points }))
  el('steps').onchange = () => attempt(() => update({ ...s, steps: +el('steps').value }))
  el('undo').onclick = () => {
    if (undo.length) {
      redo.push(s)
      update(undo.pop()!, false)
    }
  }
  el('redo').onclick = () => {
    if (redo.length) {
      undo.push(s)
      update(redo.pop()!, false)
    }
  }
  menu('node').onchange = () => {
    s.focus = menu('node').selectedIndex
    refresh()
  }
  menu('wire').onchange = () => {
    wire = menu('wire').value
    refresh()
  }
  el('bend').onclick = () =>
    attempt(() => {
      const e = result.links.find((x) => x.id === wire)!
      const [x, y] = s.points[e.from],
        [u, v] = s.points[e.to]
      const mid = (y + v) / 2
      update({ ...s, bends: { ...s.bends, [wire]: [(x + u) / 2, mid + (mid > 0 ? -0.29 : 0.29)] } })
    })
  el('straight').onclick = () =>
    attempt(() => {
      const bends = { ...s.bends }
      delete bends[wire]
      update({ ...s, bends })
    })
  el('shape').onclick = () => attempt(() => update({ ...s, right: 3, shape: shape() }))
  el('custom').onclick = () =>
    attempt(() => update({ ...s, custom: el('formula').value, right: 4 }))
  for (const [i, key] of ['u', 'v'].entries())
    el(key).onchange = () =>
      attempt(() => {
        const next = structuredClone(s)
        next.points[s.focus][i] = +el(key).value
        update(next)
      })
  function save(name: string, code: string) {
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([code], { type: 'text/plain' }))
    a.download = name
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 4000)
  }
  el('csv').onclick = () => save('diagram.csv', comparisonCSV(result))
  for (const side of panes) {
    menu(side).onchange = () => attempt(() => update({ ...s, [side]: menu(side).selectedIndex }))
    el('open-' + side).onclick = () => editor(result[side].source)
    el('save-' + side).onclick = () => save('diagram-' + side + '.tsr', result[side].source)
    const c = canvas(side)
    function mouse(e: PointerEvent): UV {
      const r = c.getBoundingClientRect()
      return [((e.clientX - r.left) * 600) / r.width, ((e.clientY - r.top) * 496) / r.height]
    }
    let drag: { id: number; bend: string; index: number; base: Diagram } | undefined
    c.onpointerdown = (e) => {
      if (!e.isPrimary || e.button !== 0) return
      const [x, y] = mouse(e)
      let best = 26,
        index = -1,
        bend = ''
      function test(p: UV, i: number, key: string) {
        const [a, b] = projectNode(s[side], p),
          d = Math.hypot(x - a, y - b)
        if (d < best) {
          best = d
          index = i
          bend = key
        }
      }
      s.points.forEach((p, i) => test(p, i, ''))
      for (const [k, p] of Object.entries(s.bends)) test(p, -1, k)
      if (index < 0 && !bend) return
      if (bend) wire = bend
      else if (!el('pin').checked) s.focus = index
      drag = { id: e.pointerId, bend, index, base: structuredClone(s) }
      c.setPointerCapture(e.pointerId)
      refresh()
    }
    let preview = 0
    c.onpointermove = (e) => {
      if (drag?.id !== e.pointerId) return
      const p = unprojectNode(s[side], mouse(e))
      if (drag.bend) s.bends[drag.bend] = p
      else s.points[drag.index] = p
      for (const k of panes) drawDiagram(canvas(k), s, result, k, wire)
      if (!preview)
        preview = requestAnimationFrame(() => {
          preview = 0
          if (!drag) return
          try {
            result = compareDiagrams(s)
            paint()
            el('warning').textContent = ''
          } catch (e) {
            el('warning').textContent = (e as Error).message
          }
        })
    }
    c.onlostpointercapture = (e) => {
      if (drag?.id !== e.pointerId) return
      cancelAnimationFrame(preview)
      preview = 0
      const next = s
      s = drag.base
      result = compareDiagrams(s)
      drag = undefined
      if (JSON.stringify(s) !== JSON.stringify(next)) attempt(() => update(next))
      else refresh()
    }
  }
  studioFile.register(
    'diagramGeometry',
    () => structuredClone(s),
    (raw) => {
      compareDiagrams(raw)
      return () => {
        undo.length = redo.length = 0
        update(structuredClone(raw), false)
      }
    },
    initialDiagram,
  )
  document.getElementById('bench')!.addEventListener('diagram-workshop', () => {
    update(initialDiagram())
    open()
  })
  refresh()
  return () => {
    open()
    attempt(capture)
  }
}
