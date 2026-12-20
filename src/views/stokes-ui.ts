import { inlineEditor } from './inline-code.ts'
import { contextActions, type Action } from './view-actions.ts'
import { lab } from './lab-kit.ts'
import { drawPatch, locate } from './stokes-plot.ts'
import { fields, startPatch, stamp, study, type Experiment } from '../geometry/stokes.ts'
import { studioFile } from '../project/archive.ts'
const fmt = (x: number) => String(+x.toPrecision(8))
const html = `
<div class="controls">
<select data-example aria-label="Stokes experiment"><option>Twisted circulation</option><option>Cubic shear · convergence</option><option>Exact differential</option><option>Vertical field · curvature</option></select>
<button data-reverse>Reverse orientation</button><button data-reset>Reset</button><button data-download>Save .tsr</button>
</div>
<div class="stokesNumbers"><div>∮<sub>∂S</sub> α · circulation<strong></strong></div><div>∫<sub>S</sub> dα · flux<strong></strong></div><div>Numerical gap · signed<strong></strong></div></div>
<div class="stokesPlots">
<section><b>01　Boundary · xy chart</b>
<canvas width="920" height="840" aria-label="Field and draggable oriented boundary"></canvas>
<div class="controls"><select data-tool aria-label="Field brush"><option>Move vertices</option><option>Stamp ↺</option><option>Stamp ↻</option></select>
<button data-draw>Draw loop</button><button data-undo>Undo</button></div>
<small data-tip>Drag gold vertices or draw a loop. Arrows show the pulled-back one-form with compressed length.</small></section>
<section><b>02　Surface · z = b(x² + y²)</b>
<canvas width="920" height="840" aria-label="Curved surface with signed two-form density"></canvas>
<div class="controls"><label>Bend b <input data-b type="range" min="-.8" max=".8" step=".05"><output></output></label>
<button data-flat>Flatten</button><button data-home>Fit</button></div>
<small>Teal is positive and orange is negative. Color shows oriented density per xy area relative to peak magnitude. Mesh resolution is illustrative.</small></section></div>
<div class="controls"><label>Subdivisions <input data-n type="range" min="1" max="24"><output></output></label>
<label><input type="checkbox" data-seams> Interior edges</label><button data-tour>Trace boundary</button><button data-next>Next edge →</button><span data-edge></span></div>
<div data-balance hidden></div><div class="controls"><b>F</b><input aria-label="Field x" data-f><input aria-label="Field y" data-f><input aria-label="Field z" data-f><button data-apply>Apply field</button></div>
<div data-curl></div><div data-error role="alert"></div>
<details><summary>Workshop · Why does the boundary survive?</summary>
<p>1. With the twisted field, reverse orientation. Both signs change. Turn on Interior edges. Each spoke occurs twice, in opposite directions, so its two line integrals cancel. The gold boundary remains.</p>
<p>2. Choose Cubic shear. Set subdivisions to 1, then 24. The edge midpoint and surface centroid rules sample independently. Their difference measures disagreement, not an error bound.</p>
<p>3. Try Vertical field. Flatten the patch, then increase bend. The dz contribution appears on a curved graph. With Exact differential, F = ∇(x² + y² + z²), the true closed integral is zero.</p>
<p>Use integer polynomials in x, y, z with explicit *. Stamps add polynomial vortices centered on the nearest half unit and affect the whole chart. Drawn loops close automatically. Overlap counts with signed multiplicity. Each fan sector also has two radial edges, so one gold edge alone need not balance one sector.</p></details>
<details><summary>Executable TensorScript · current calculation</summary><button data-inline>Edit here</button><textarea readonly rows="14" aria-label="Stokes source"></textarea></details>`
export function stokesUI() {
  const { q, root, open, play, stop, transfer } = lab(
    'stokesLab',
    'Exterior calculus · Stokes’ theorem',
    html,
    1120,
  )
  const [map, surface] = Array.from(root.querySelectorAll('canvas'))
  const [line, flux, gap] = Array.from(root.querySelectorAll<HTMLElement>('.stokesNumbers strong'))
  const inputs = Array.from(root.querySelectorAll<HTMLInputElement>('[data-f]'))
  const bend = q<HTMLInputElement>('[data-b]'),
    count = q<HTMLInputElement>('[data-n]'),
    example = q<HTMLSelectElement>('[data-example]'),
    tool = q<HTMLSelectElement>('[data-tool]'),
    seams = q<HTMLInputElement>('[data-seams]')
  let s = startPatch(),
    chart = study(s),
    focus = 0,
    drawing = false
  const past: Experiment[] = []
  transfer('Last applied circulation, surface flux and signed difference', () => {
    stop()
    return (
      'Circulation = scalar(' +
      chart.result.circulation +
      ')\nFlux = scalar(' +
      chart.result.surface +
      ')\nStokesGap = scalarMinus(Circulation,Flux)'
    )
  })
  function remember() {
    past.push(structuredClone(s))
    if (past.length > 40) past.shift()
  }
  function paint() {
    drawPatch(map, s, chart, false, focus, seams.checked)
    drawPatch(surface, s, chart, true, focus, seams.checked)
    const e = chart.result.edges[focus]
    const balance = q('[data-balance]')
    balance.hidden = !seams.checked
    const out = chart.spokes[focus],
      back = -chart.spokes[(focus + 1) % s.vertices.length]
    balance.textContent =
      'Sector ' +
      (focus + 1) +
      ' · outward ' +
      fmt(out) +
      '  +  boundary ' +
      fmt(e.line) +
      '  +  return ' +
      fmt(back) +
      '  =  ' +
      fmt(out + e.line + back) +
      '   ·   Next outward ' +
      fmt(-back) +
      ' cancels this return.'
    q('[data-edge]').textContent =
      'E' + (focus + 1) + ' · edge ' + fmt(e.line) + ' · fan sector ' + fmt(e.flux)
  }
  function update(next: Experiment, sync = false) {
    stop()
    try {
      const result = study(next)
      chart = result
      s = next
      focus %= s.vertices.length
      if (sync) inputs.forEach((el, i) => (el.value = s.field[i]))
      example.selectedIndex = fields.findIndex((a) => a.join() === s.field.join())
      line.textContent = fmt(chart.result.circulation)
      flux.textContent = fmt(chart.result.surface)
      gap.textContent = fmt(chart.result.gap)
      for (const [input, v] of [
        [bend, s.bend],
        [count, s.steps],
      ] as const) {
        input.value = String(v)
        input.nextElementSibling!.textContent = String(v)
      }
      q('[data-curl]').textContent =
        'curl F = (' +
        chart.curl.join(', ') +
        ') · ' +
        (chart.verified
          ? 'Symbolically checked   ♯(⋆dα) = curl F   ·   d²α = 0'
          : 'Symbolic check failed')
      q<HTMLTextAreaElement>('textarea').value = chart.source
      q('[data-undo]').disabled = !past.length
      q('[data-error]').textContent = ''
      paint()
    } catch (e) {
      q('[data-error]').textContent = (e as Error).message + ' Showing last applied field.'
    }
  }
  function load(i: number) {
    const next = startPatch()
    next.field = fields[i].slice()
    if (i === 1) {
      next.steps = 2
      next.vertices = [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1],
      ]
    }
    if (i === 3)
      next.vertices = [
        [0, 0],
        [1.5, 0],
        [1.5, 1.5],
        [0, 1.5],
      ]
    focus = 0
    tool.selectedIndex = 0
    mode(false)
    update(next, true)
  }
  example.onchange = () => {
    remember()
    load(example.selectedIndex)
  }
  q('[data-reset]').onclick = () => {
    remember()
    load(0)
  }
  q('[data-reverse]').onclick = () => {
    remember()
    update({ ...s, vertices: [s.vertices[0], ...s.vertices.slice(1).reverse()] })
  }
  q('[data-flat]').onclick = () => {
    remember()
    update({ ...s, bend: 0 })
  }
  q('[data-home]').onclick = () => {
    s.yaw = 0.5
    s.tilt = 0.57
    s.zoom = 1
    paint()
  }
  q('[data-apply]').onclick = () => {
    remember()
    update({ ...s, field: inputs.map((el) => el.value.trim()) }, true)
  }
  q('[data-tour]').onclick = () => {
    let elapsed = 0
    focus = 0
    seams.checked = true
    paint()
    play((dt) => {
      elapsed += dt
      if (elapsed < 0.8) return true
      elapsed = 0
      if (focus === s.vertices.length - 1) return false
      focus++
      paint()
      return true
    })
  }
  q('[data-next]').onclick = () => {
    stop()
    focus = (focus + 1) % s.vertices.length
    paint()
  }
  q('[data-undo]').onclick = () => {
    if (past.length) update(past.pop()!, true)
  }
  seams.onchange = paint
  for (const input of [bend, count]) {
    input.onpointerdown = remember
    input.onkeydown = (e) => {
      if (!e.repeat && e.key.startsWith('Arrow')) remember()
    }
    input.oninput = () => update({ ...s, bend: +bend.value, steps: +count.value })
  }
  q('[data-download]').onclick = () => {
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([chart.source], { type: 'text/plain' }))
    a.download = 'stokes.tsr'
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 4000)
  }
  const draw = q('[data-draw]')
  function mode(on: boolean) {
    drawing = on
    draw.classList.toggle('on', on)
    q('[data-tip]').textContent = on
      ? 'Press and drag to trace a new boundary. Release to close it.'
      : tool.selectedIndex
        ? 'Click to add a polynomial vortex. The entire field changes.'
        : 'Drag gold vertices or draw a loop. Arrows show the pulled-back one-form with compressed length.'
  }
  draw.onclick = () => {
    tool.selectedIndex = 0
    mode(!drawing)
  }
  tool.onchange = () => mode(false)
  let trace: Experiment['vertices'] = [],
    active = -1
  map.onpointerdown = (e) => {
    if (e.button !== 0 || !e.isPrimary) return
    stop()
    const p = locate(e)
    if (!drawing && tool.selectedIndex) {
      remember()
      update({ ...s, field: stamp(s.field, p, tool.selectedIndex === 1 ? 1 : -1) }, true)
      return
    }
    active = drawing ? -1 : s.vertices.findIndex((v) => Math.hypot(v[0] - p[0], v[1] - p[1]) < 0.18)
    if (!drawing && active < 0) return
    remember()
    map.setPointerCapture(e.pointerId)
    if (drawing) trace = [p]
    else focus = active
    paint()
  }
  map.onpointermove = (e) => {
    if (!map.hasPointerCapture(e.pointerId)) return
    const p = locate(e)
    if (active >= 0) update({ ...s, vertices: s.vertices.map((v, i) => (i === active ? p : v)) })
    else {
      const last = trace.at(-1)!
      if (Math.hypot(last[0] - p[0], last[1] - p[1]) < 0.09) return
      trace.push(p)
      const c = map.getContext('2d')!
      c.beginPath()
      c.moveTo(230 + 98 * last[0], 210 - 98 * last[1])
      c.lineTo(230 + 98 * p[0], 210 - 98 * p[1])
      c.strokeStyle = '#fff'
      c.lineWidth = 3
      c.stroke()
    }
  }
  map.onlostpointercapture = () => {
    if (active < 0) {
      if (trace.length >= 3) {
        const n = Math.min(24, trace.length)
        update({
          ...s,
          vertices: Array.from({ length: n }, (_, i) => trace[Math.floor((i * trace.length) / n)]),
        })
      } else paint()
      trace = []
      mode(false)
    }
    active = -1
  }
  const menu = contextActions()
  function magnify(factor: number) {
    s.zoom = Math.max(0.3, Math.min(5, s.zoom * factor))
    paint()
  }
  surface.onwheel = (e) => {
    e.preventDefault()
    magnify(Math.exp(-0.0015 * e.deltaY))
  }
  for (const canvas of [map, surface])
    canvas.oncontextmenu = (e) => {
      if (e.shiftKey) return
      e.preventDefault()
      stop()
      const items: Action[] = []
      if (canvas === map) {
        const p = locate(e),
          i = s.vertices.findIndex((v) => Math.hypot(v[0] - p[0], v[1] - p[1]) < 0.18)
        if (i >= 0) {
          focus = i
          paint()
          if (s.vertices.length > 3)
            items.push([
              'Remove vertex ' + (i + 1),
              () => {
                remember()
                update({ ...s, vertices: s.vertices.filter((_, j) => j !== i) })
              },
            ])
        } else if (s.vertices.length < 24) {
          items.push([
            'Split E' + (focus + 1) + ' here',
            () => {
              remember()
              const vertices = s.vertices.slice()
              vertices.splice(focus + 1, 0, p)
              update({ ...s, vertices })
            },
          ])
        }
        for (const sign of [1, -1])
          items.push([
            sign === 1 ? 'Stamp ↺ here' : 'Stamp ↻ here',
            () => {
              remember()
              update({ ...s, field: stamp(s.field, p, sign) }, true)
            },
          ])
      } else
        items.push(
          ['Zoom in', () => magnify(1.25)],
          ['Zoom out', () => magnify(0.8)],
          ['Fit surface', () => q('[data-home]').click()],
          ['Flatten', () => q('[data-flat]').click()],
        )
      items.push(
        ['Reverse orientation', () => q('[data-reverse]').click()],
        ['Trace boundary', () => q('[data-tour]').click()],
        ['Save TensorScript', () => q('[data-download]').click()],
      )
      menu.display(canvas === map ? 'Boundary & field' : 'Surface', items, e.clientX, e.clientY)
    }
  surface.onpointerdown = (e) => {
    if (!e.button && e.isPrimary) surface.setPointerCapture(e.pointerId)
  }
  surface.onpointermove = (e) => {
    if (!surface.hasPointerCapture(e.pointerId)) return
    s.yaw += e.movementX * 0.012
    s.tilt = Math.max(0.15, Math.min(1.5, s.tilt + e.movementY * 0.01))
    drawPatch(surface, s, chart, true, focus, seams.checked)
  }
  document.getElementById('bench')!.addEventListener('stokes-workshop', () => {
    remember()
    load(0)
    open()
  })
  inlineEditor(root, 'stokes', () => chart.source, stop)
  studioFile.register(
    'stokes',
    () => s,
    (raw) => {
      study(raw)
      return () => {
        past.length = 0
        mode(false)
        update(raw, true)
      }
    },
    startPatch,
  )
  update(s, true)
}
