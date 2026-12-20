import { labTensor } from '../schematic/typed.ts'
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
import { ribbonSource, crossings, traceOffset } from '../geometry/ribbon.ts'
import { atlasControls, panel, relocate } from './network-atlas-ui.ts'
import { atlasXY, atlasHit } from './network-atlas-plot.ts'
import { place, workshop } from '../geometry/network-atlas.ts'
import { names, type Atlas } from '../geometry/atlas.ts'
import { livingUI, livePanel } from './living-ui.ts'
import { twistedStudy } from '../geometry/living.ts'
const panes = ['left', 'right'] as const
const html = `<div class="controls"><button data-living class="on">Living atlas · 3D</button><button data-use>Use Workbench</button><button data-loadatlas>Load construction atlas</button><button data-practice>Atlas workshop</button>
<select data-example aria-label="Diagram examples"><option value="">Experiments…</option><option>Two routes</option><option>Order of maps</option><option>Jacobi</option><option>Dual pairing</option><option>Bilinear</option><option>Möbius network</option></select>
<button data-undo>Undo</button><button data-redo>Redo</button><button data-layout>Reset layout</button>
<label>Steps <select data-steps><option>12</option><option>24</option><option>48</option><option>96</option></select></label>
<label><input type="checkbox" data-pin checked> Pin reading while dragging</label><button data-csv>Compare CSV</button></div>
${panel}<div data-band hidden><div class="controls"><strong>Ribbon atlas</strong><label>Wire <select data-route></select></label>
<label>Winding <select data-wind><option>−2</option><option>−1</option><option>0</option><option>+1</option><option>+2</option></select></label>
<label>Trace wire <input data-travel type="range" min="0" max="100" value="50"></label>
<label>Component <input type="number" data-offset min="1" value="2" style="width:6em"></label><label>Orbit <input data-angle type="range" min="-180" max="180" value="0"></label>
<label><input data-flat type="checkbox"> Unfold charts</label></div>
<small>Try seed → around. Set winding to −2 to restore the odd component. Gold joins the outer edges. Blue joins A to B. The flat metric is intrinsic. The curved ribbon illustrates the gluing. The white marker follows the selected route.</small></div>
<small data-hint></small><div role="alert" data-warning></div>
${livePanel}<div class="geometryPair">${panes
  .map(
    (
      side,
    ) => `<section><div class="controls"><select data-${side} aria-label="${side} metric">${spaces.map((label) => '<option>' + label + '</option>').join('')}</select><button data-open-${side}>TensorScript</button><button data-save-${side}>Save .tsr</button></div>
<canvas data-view-${side} width="1200" height="992" aria-label="${side} diagram"></canvas><pre data-out-${side}></pre></section>`,
  )
  .join('')}</div>
<div class="controls"><label>Node <select data-node></select></label><label>u <input type="range" min="-1" max="1" step=".01" data-u></label><label>v <input type="range" min="-1" max="1" step=".01" data-v></label>
<label>Wire <select data-wire></select></label><button data-bend>Waypoint</button><button data-straight>Straight</button></div>
<small>Drag nodes or gold waypoints in either view. Solids carry tensors. Dashed lines carry scalars. Glyphs summarize local components in the first two axes. Vector arrows use normalized lengths. Sheet glyphs show the first 16 components in row-major order. Teal is positive and coral negative. Untyped sheets use upper slots. Extra axes stay fixed. CSV retains every component.</small>
<div class="controls"><button data-shape>Sample current sculptor</button><label>Metric gᵤᵤ, gᵤᵥ, gᵥᵤ, gᵥᵥ <input data-formula size="36"></label><button data-custom>Use on right</button></div>
<div data-list></div>
<details><summary>Workshop · Build a painted atlas</summary><p>Choose Atlas workshop. The two copies travel from A through B and reunite on C. Flatten all to recover cancellation. Select Paint metric and click beside one branch on B. Compare gap against Flat atlas. Use Flip join to reverse an edge parameter on both sides.</p><p>Choose New square and + Patch. Stitch AE to BW. Select Spread nodes. Auto chooses the fewest joins, crossing each at its midpoint. To move an intersection, edit the number after @ and apply the route. A waypoint stays on the source patch. Extra directions remain fixed.</p></details><details><summary>Workshop · One twist or two?</summary><p>Choose Möbius network. The rank-four seed splits along two paths. The zero sheet lets each branch keep its copy until they reunite at gap. Select odd to read (1,1,1,2) or even for (2,2,1,1). One transverse index changes sign on each twisted crossing. Two signs cancel. Move nodes in the unfolded chart to separate overlapping paths. A waypoint comes before any winding. Winding applies only to ribbon panels.</p></details><details open><summary>Workshop · Two routes, one destination</summary>
<p>Choose Two routes. The upper and lower branches carry opposite vectors to gap. Select Plane on one side. Drag north onto south or bend a wire and compare the sum. Choose Jacobi to see how distinct routes alter a local identity. A nonzero routed result does not disprove the identity.</p>
<p>Node coordinates are shared. Each wire follows straight chart segments, which can curve in the display. The sphere and hyperbolic views use conformal projections. The sculpted and custom views show chart coordinates. Teal and coral on a sculpted graph indicate positive and negative Gaussian curvature. Each surface has an extra flat axis.</p>
<p>Use Workbench snapshots the last run at its current t. Compound operations execute at their parent point. Intermediates travel only along external wires. Compare components in the specified orthonormal frames. The component gap depends on this convention. Refine steps to check numerical drift.</p></details>
<details><summary>Captured schematic</summary><pre data-source></pre></details>`
const fmt = (v: number) => String(+v.toPrecision(5))
export function diagramUI(
  read: () => { source: string; t: number; layout: Layout; selected: string },
  shape: () => number[],
  editor: (code: string) => void,
  studio: () => Atlas,
) {
  const { q, open, play, stop, transfer } = lab(
    'diagramLab',
    'Diagram geometry · Compare environments',
    html,
    1340,
  )
  const el = (id: string) => q<HTMLInputElement>('[data-' + id + ']')
  const menu = (id: string) => q<HTMLSelectElement>('[data-' + id + ']')
  const canvas = (id: string) => q<HTMLCanvasElement>('[data-view-' + id + ']')
  let s = initialDiagram(),
    result = compareDiagrams(s),
    wire = result.links[0]?.id ?? ''
  const undo: Diagram[] = [],
    redo: Diagram[] = []
  const angle = () => (Number(el('angle').value) * Math.PI) / 180
  const flat = () => el('flat').checked
  const draw = (side: (typeof panes)[number]) =>
    drawDiagram(
      canvas(side),
      s,
      result,
      side,
      wire,
      angle(),
      flat(),
      Number(el('travel').value) / 100,
    )
  const live = livingUI(q, play, stop, save, () => {
    live.close()
    wire = '0-3'
    update(twistedStudy())
    live.show(s, result, wire, true)
  })
  transfer('Selected node in both charts or current living wire · vectors padded to 3D', () => {
    if (live.visible()) return labTensor(live.current(), 'WireSample')
    return (
      labTensor(result.left.values[s.focus], 'LeftSample') +
      '\n' +
      labTensor(result.right.values[s.focus], 'RightSample')
    )
  })
  el('living').onclick = () =>
    attempt(() => {
      if (Math.max(s.left, s.right) < 7)
        update({ ...s, map: s.map ?? place(s, studio()), left: 8, right: 7 })
      live.show(s, result, wire, true)
    })
  document.getElementById('bench')!.addEventListener('living-workshop', () => {
    live.close()
    wire = '0-1'
    menu('tool').selectedIndex = 0
    update({ ...workshop(initialDiagram()), steps: 96 })
    open()
    live.show(s, result, wire, true)
  })
  const atlas = atlasControls(
    el,
    menu,
    () => s,
    update,
    attempt,
    studio,
    (k) => {
      wire = k
      refresh()
    },
  )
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
      draw(side)
      const data = value.data
      const edge = result.links.find((e) => e.id === wire)
      let route = ''
      if (r.id >= 7) route = ' · patch ' + names[s.map!.tiles[i]]
      else if (r.id >= 5 && edge) {
        const a = s.points[edge.from],
          bend = s.bends[wire],
          b = s.points[edge.to]
        const js = [
          ...(bend ? crossings(a, bend, 0, r.id === 6) : []),
          ...crossings(bend ?? a, b, s.winds?.[wire] ?? 0, r.id === 6),
        ]
        route =
          '\n' +
          (a[0] < 0 ? 'A' : 'B') +
          js
            .map((j) => (j.sign < 0 ? ' ↝ flip → ' : ' → ') + (j.target === 'g' ? 'A' : 'B'))
            .join('') +
          ' · ' +
          js.length +
          ' crossings'
        const src = r.values[edge.from]
        const select = el('offset')
        select.max = String(src.data.length)
        const k = Math.max(
          0,
          Math.min(src.data.length - 1, Math.floor(Number(select.value) || 1) - 1),
        )
        const trace = traceOffset(
          a,
          b,
          bend,
          s.winds?.[wire] ?? 0,
          r.id === 6,
          Number(el('travel').value) / 100,
          src.slots.map((x) => x.frame.coordinates.length),
          k,
        )
        route +=
          '\nMarker · ' +
          trace.passed +
          ' passed · ' +
          result.nodes[edge.from].name +
          '[' +
          trace.address +
          '] ' +
          fmt(src.data[k]) +
          ' → ' +
          fmt(src.data[k] * trace.factor) +
          ' · unit ' +
          src.unit
      }
      const width = value.slots.at(-1)?.frame.coordinates.length ?? 1
      const rows = Array.from({ length: Math.ceil(Math.min(64, data.length) / width) }, (_, k) =>
        data
          .slice(k * width, (k + 1) * width)
          .map(fmt)
          .join('   '),
      )
      el('out-' + side).textContent =
        n.name +
        ' · ' +
        n.kind +
        ' ' +
        value.slots.map((t) => t.frame.coordinates.length + (t.dual ? '↓' : '↑')).join(' ') +
        ' · unit ' +
        value.unit +
        route +
        (data.length > 64 ? ' · preview, see CSV' : '') +
        '\n' +
        rows.join('\n') +
        '\nComponent norm ' +
        fmt(Math.hypot(...data)) +
        ' · max wire drift ' +
        fmt(r.drift) +
        (r.id < 5 && r.turns.has(wire)
          ? '\nSelected wire · frame turn ' + fmt(r.turns.get(wire)!) + ' rad'
          : '')
    }
  }
  function refresh() {
    if (live.visible()) live.close()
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
    const size = result.left.values[result.links.find((e) => e.id === wire)?.from ?? 0].data.length
    el('offset').value = String(
      Math.min(size, Math.max(1, Math.floor(Number(el('offset').value) || 1))),
    )
    atlas.refresh(result, wire)
    el('band').hidden = ![s.left, s.right].some((i) => i === 5 || i === 6)
    menu('route').replaceChildren(
      ...Array.from(menu('wire').options, (o) => new Option(o.text, o.value)),
    )
    menu('route').value = wire
    menu('wind').selectedIndex = 2 + (s.winds?.[wire] ?? 0)
    menu('wind').disabled = !wire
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
    if (
      s.source === ribbonSource &&
      (!wire ||
        !result.links.some((e) => e.id === wire) ||
        result.nodes[0].name !== 'seed' ||
        result.nodes.length !== 7)
    )
      wire = '0-3'
    result = study
    const watching = live.visible()
    refresh()
    if (watching && Math.max(s.left, s.right) >= 7) live.show(s, result, wire)
  }
  function capture() {
    const a = read(),
      next = buildDiagram(a.source, a.t, a.layout)
    const check = compareDiagrams(next),
      i = check.nodes.findIndex((n) => n.name === a.selected)
    if (i >= 0) next.focus = i
    update({
      ...next,
      ...(s.map && s.source === next.source
        ? { map: s.map, points: s.points, bends: s.bends }
        : { map: s.map ? place(next, s.map.atlas) : undefined }),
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
    if (id >= 0)
      attempt(() => {
        const demo = buildDiagram(demos[id], 0.5)
        if (s.map && Math.max(s.left, s.right) >= 7)
          update({ ...demo, map: place(demo, s.map.atlas), left: s.left, right: s.right })
        else update(demo)
      })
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
  menu('route').onchange = () => {
    wire = menu('route').value
    refresh()
  }
  menu('wind').onchange = () =>
    attempt(() => update({ ...s, winds: { ...s.winds, [wire]: menu('wind').selectedIndex - 2 } }))
  for (const key of ['travel', 'flat', 'angle', 'offset']) el(key).oninput = paint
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
    menu(side).onchange = () =>
      attempt(() => {
        const id = menu(side).selectedIndex
        update({ ...s, [side]: id, map: id >= 7 && !s.map ? place(s, studio()) : s.map })
      })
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
      if (s[side] === 7) {
        const hit = atlasHit(s.map!, [x, y])
        if (hit && atlas.brush(hit.tile, hit.uv)) return
      }
      let best = 26,
        index = -1,
        bend = ''
      function test(p: UV, i: number, key: string) {
        const [a, b] =
            s[side] >= 7
              ? atlasXY(s.map!, s.map!.tiles[key ? Number(key.split('-')[0]) : i], p)
              : projectNode(s[side], p, angle(), flat()),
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
      const hit = s[side] >= 7 ? atlasHit(s.map!, mouse(e)) : undefined
      if (s[side] >= 7) {
        if (!hit) return
        if (drag.bend && hit.tile !== s.map!.tiles[Number(drag.bend.split('-')[0])]) return
        if (!drag.bend) relocate(s.map!, drag.index, hit.tile)
      }
      const p =
        hit?.uv ??
        unprojectNode(
          s[side],
          mouse(e),
          angle(),
          flat(),
          drag.bend ? s.bends[drag.bend] : s.points[drag.index],
        )
      if (drag.bend) s.bends[drag.bend] = p
      else s.points[drag.index] = p
      if (s[side] < 7) for (const k of panes) draw(k)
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
  function practice() {
    wire = '0-1'
    menu('tool').selectedIndex = 0
    update(workshop(initialDiagram()))
    open()
  }
  el('practice').onclick = practice
  document.getElementById('bench')!.addEventListener('atlas-network-workshop', practice)
  document.getElementById('bench')!.addEventListener('place-atlas', () => {
    open()
    attempt(() => {
      const a = read(),
        next = buildDiagram(a.source, a.t, a.layout)
      update({ ...next, map: place(next, studio()), left: 8, right: 7 })
    })
  })
  document.getElementById('bench')!.addEventListener('ribbon-workshop', () => {
    wire = '0-3'
    update(buildDiagram(ribbonSource, 0.5))
    open()
  })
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
