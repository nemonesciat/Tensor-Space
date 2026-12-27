import { studioElement } from './lab-window.ts'
import { lab, type Insert } from './lab-kit.ts'
import { plate } from './feedback-plate.ts'
import { inspectStep, sampledLift } from '../tensorscript/fields/feedback.ts'
import { experiments } from '../tensorscript/experiments.ts'
import { journeys } from '../library/journeys.ts'
export function feedbackUI(insert: Insert) {
  const code = experiments['memory-angle']

  const { q, open, panel, play, stop, transfer } = lab(
    'paperXIV',
    'ATG · Paper XIV   /   Memory and angle',
    `
<div class="controls"><select data-tour aria-label="Workshop"></select><span data-hint>Compare two histories. Advance Future, then switch to the recorder.</span></div><div class="controls"><select data-b aria-label="Feedback coefficient"><option value="16">XIV · b = 16</option><option value="0">XIII · recorder</option><option value="8">XIV · b = 8</option><option value="4">XIV · b = 4</option></select>
<label>Present angle <input type="range" min="0" max="359" value="20" data-angle></label>
<label>Depth <input type="range" min="1" max="6" value="5" data-depth></label>
<label>Future <input type="range" min="0" max="10" value="1" data-step></label>
<label>Zoom into A <input type="range" min="0" max="4" value="0" data-zoom></label><button data-play>▶ Play</button><button data-pause>Pause</button><button data-reset>Reset</button></div>
<div data-plate style="touch-action: none;cursor:crosshair"></div>
<div class="controls">Choose a dot in the middle to move <select data-target aria-label="Active history"><option>A</option><option selected>B</option></select> or edit a ternary address.
<label>A <input data-a value="00000" maxlength="6" style="width:86px"></label>
<label>B <input data-c value="11111" maxlength="6" style="width:86px"></label>
<button data-swap>Change last digit only</button></div>
<output data-summary></output>
<div style="display:flex;align-items:center;gap:16px;flex-wrap:wrap;background:#102538;padding:12px;border-radius:8px">
<div style="flex:1;min-width:220px"><strong>Local response · θ (rad), Re w, Im w</strong><p data-reading></p><div class="controls"><button data-send>Insert Jacobian</button><button data-lift>Inspect rounded ray · XIV</button></div></div>
<pre data-matrix style="color:#59ebd0"></pre></div>
<div class="controls"><button data-svg>Save figure · SVG</button><button data-data>Save sampled histories</button><button data-code>Save exact example · .tsr</button><button data-run class="prep">Open integer lift in TensorScript</button></div>
<details><summary>How to read this experiment</summary>
<p>The big ring is a drawing of S¹ × D. The same angle selects a disk of possible memories. Drag across the ring to orbit. The center samples one past per address. Zoom into A to hold its newest choices fixed. Color then marks the next choice. The short amber hand is B and the long turquoise hand is A. Hand lengths only separate the marks.</p>
<p>Set Future to zero, then advance to 1. Select recorder to disable the return arrow. At fixed u only the component of w parallel to u changes the next angle. The initial state of each comparison is recomputed when you switch models. The recorder is XIII on its attracting radius.</p>
<p>Paper XIV §3 uses h₀ = 0. Here the raw histories continue with zeros to depth 22 and memory starts at zero there. The displayed residual estimates the finite fixed-point solve only. The picture samples the fibers and does not prove their topology. The right panel follows normalized orbits in double precision.</p>
<p>The exact script is a separate b = 16 test on z = y = 1. It tests the homogeneous lift before normalization. It does not assert that sample lies on the attractor.</p></details>`,
    1190,
  )
  const input = (s: string) => q<HTMLInputElement>('[data-' + s + ']')
  const target = q<HTMLSelectElement>('[data-target]')
  let yaw = 0,
    result: ReturnType<typeof plate>,
    dirty = false
  const options = () => ({
    zoom: +input('zoom').value,
    angle: +input('angle').value,
    b: +input('b').value,
    depth: +input('depth').value,
    first: input('a').value,
    second: input('c').value,
    step: +input('step').value,
    yaw,
  })
  const view = q<HTMLElement>('[data-plate]')
  function render() {
    const opts = options(),
      k = opts.depth
    if ([opts.first, opts.second].some((s) => s.length !== k || !/^[012]+$/.test(s))) {
      dirty = true
      q('[data-summary]').textContent =
        'Enter exactly ' + k + ' digits from 0, 1, 2 for each past. Showing previous sample.'
      return
    }
    dirty = false
    result = plate(opts)
    details()
    view.innerHTML = result.svg
    view.querySelector('svg')!.style.cssText = 'width:100%;display:block'
    const { points } = result
    q('[data-summary]').textContent =
      'At least ' +
      Math.ceil(k * Math.log2(3)) +
      ' bits to label all prefixes. ' +
      (opts.b === 16
        ? 'At b = 16, uncertainty diameter < ' + (8 ** -k / 10).toPrecision(4) + ' suffices. '
        : '') +
      'Max finite iteration residual ' +
      Math.max(...points.map((p) => p.residual)).toExponential(1) +
      '.'
  }
  for (const s of ['a', 'c', 'angle', 'step', 'b', 'zoom']) input(s).oninput = render
  input('depth').oninput = () => {
    input('zoom').max = String(+input('depth').value - 1)
    for (const s of ['a', 'c'])
      input(s).value = input(s)
        .value.slice(0, options().depth)
        .padEnd(options().depth, s === 'a' ? '0' : '1')
    render()
  }
  q('[data-play]').onclick = () => {
    if (dirty) return
    if (+input('step').value === 10) input('step').value = '0'
    render()
    let elapsed = 0
    play((dt) => {
      if (dirty) return false
      elapsed += dt
      if (elapsed >= 900) {
        elapsed = 0
        input('step').value = String(+input('step').value + 1)
        render()
      }
      return +input('step').value < 10
    })
  }
  q('[data-pause]').onclick = stop
  q('[data-reset]').onclick = () => {
    stop()
    for (const [k, v] of Object.entries({
      zoom: '0',
      angle: '20',
      depth: '5',
      a: '00000',
      c: '11111',
      b: '16',
      step: '1',
    }))
      input(k).value = v
    input('zoom').max = '4'
    select.selectedIndex = 0
    q('[data-hint]').textContent = 'Advance Future and compare hands.'
    yaw = 0
    render()
  }
  q('[data-swap]').onclick = () => {
    if (dirty) return
    const a = input('a').value
    input('c').value = a.slice(0, -1) + ((Number(a.at(-1)) + 1) % 3)
    render()
  }
  let start = 0
  view.onpointerdown = (e) => {
    const box = view.getBoundingClientRect(),
      x = ((e.clientX - box.left) * 1200) / box.width,
      y = ((e.clientY - box.top) * 566) / box.height
    if (x < 485) {
      view.setPointerCapture(e.pointerId)
      start = e.clientX
      return
    }
    if (x > 850 || dirty) return
    const distance = (p: { x: number; y: number }) =>
      Math.hypot(result.pos(p)[0] - x, result.pos(p)[1] - y)
    input(target.selectedIndex ? 'c' : 'a').value = result.visible.reduce((a, b) =>
      distance(a) < distance(b) ? a : b,
    ).word
    render()
  }
  view.onpointermove = (e) => {
    if (!view.hasPointerCapture(e.pointerId)) return
    yaw += (e.clientX - start) * 0.012
    start = e.clientX
    render()
  }
  function save(name: string, text: string, type: string) {
    const link = document.createElement('a')
    link.href = URL.createObjectURL(new Blob([text], { type }))
    link.download = name
    link.click()
    setTimeout(() => URL.revokeObjectURL(link.href), 4000)
  }
  q('[data-svg]').onclick = () => {
    if (!dirty) save('memory-and-angle.svg', result.svg, 'image/svg+xml')
  }
  q('[data-data]').onclick = () => {
    if (!dirty)
      save(
        'histories.json',
        JSON.stringify(
          {
            settings: options(),
            angleUnit: 'settings in degrees, t and gap in radians',
            pastSteps: 22,
            sweeps: 21,
            points: result.points,
            selected: target.value,
            tangent: selected(),
            future: result.future,
          },
          null,
          2,
        ),
        'application/json',
      )
  }
  q('[data-code]').onclick = () => save('memory-angle.tsr', code, 'text/plain')
  function editor(text: string) {
    stop()
    if (text === experiments.recurrent || text === code) {
      const menu = document.getElementById('labMenu') as HTMLSelectElement
      menu.value = 'tsrLab'
      menu.dispatchEvent(new Event('change'))
      const choose = studioElement('tsrLab').querySelector<HTMLSelectElement>('select.experiment')!
      choose.value = text === code ? 'memory-angle' : 'recurrent'
      choose.dispatchEvent(new Event('change'))
      return
    }
    const source = studioElement('tsrLab').querySelector<HTMLTextAreaElement>('textarea')!
    if (
      source.value !== text &&
      source.value.trim() &&
      !confirm('Replace the current TensorScript source? Save any edits first.')
    )
      return
    const menu = document.getElementById('labMenu') as HTMLSelectElement
    menu.value = 'tsrLab'
    menu.dispatchEvent(new Event('change'))
    source.value = text
    source.dispatchEvent(new Event('input'))
    studioElement('tsrLab').querySelector<HTMLButtonElement>('.prep')!.click()
  }
  q('[data-run]').onclick = () => editor(code)
  const selected = () =>
    inspectStep(target.selectedIndex ? result.future.b : result.future.a, options().b)
  transfer(
    'Live feedback · selected history as seed · one further step',
    () => {
      if (dirty) throw Error('Apply the history settings first.')
      stop()
      const { t, x, y } = selected().state
      return (
        'LiveSeed = vector(' +
        [t, x, y].join(',') +
        ')\nLiveHeading = feedbackLab(LiveSeed,' +
        options().b +
        ',1)'
      )
    },
    true,
  )
  function details() {
    const fmt = (n: number) => Number(n.toPrecision(5))
    const { parallel, gain, turn, jacobian, next } = selected()
    q('[data-reading]').textContent =
      target.value +
      ' at tick ' +
      options().step +
      '   ·   parallel memory ' +
      fmt(parallel) +
      '   ·   turn ' +
      fmt((turn * 180) / Math.PI) +
      '°   ·   gain ' +
      fmt(gain) +
      ' rad/unit   ·   next memory (' +
      fmt(next.x) +
      ', ' +
      fmt(next.y) +
      ')'
    q('[data-matrix]').textContent = [0, 3, 6]
      .map((i) =>
        jacobian
          .slice(i, i + 3)
          .map((n) => String(fmt(n)).padStart(11))
          .join(' '),
      )
      .join('\n')
    q('[data-lift]').disabled = !options().b
    q('[role=status]').textContent = ''
  }
  target.onchange = () => {
    if (!dirty) details()
  }
  q('[data-lift]').onclick = () => {
    if (!dirty && options().b) editor(sampledLift(code, selected().state, options().b))
  }
  q('[data-send]').onclick = () => {
    if (!dirty)
      q('[role=status]').textContent = insert(
        'Tangent = matrix(' +
          selected()
            .jacobian.map((x) => +x.toFixed(12))
            .join(',') +
          ')',
      )
  }
  const select = q<HTMLSelectElement>('[data-tour]')
  journeys.forEach(([, name], i) => select.add(new Option(name, String(i))))
  function startTour(i: number) {
    if (i === 3) {
      editor(experiments.recurrent)
      return
    }
    q('[data-reset]').click()
    select.selectedIndex = i
    target.selectedIndex = 0
    if (i === 0) input('step').value = '0'
    if (i === 1) input('c').value = '00001'
    q('[data-hint]').textContent = journeys[i][2] + ' ' + journeys[i][3]
    render()
  }
  select.onchange = () => {
    const i = select.selectedIndex
    select.selectedIndex = 0
    startTour(i)
  }
  document.getElementById('bench')!.addEventListener('feedback-workshop', (event) => {
    const i = (event as CustomEvent<number>).detail
    if (i !== 3) open()
    startTour(i)
  })
  if (!panel.hidden) render()
  document.getElementById('labMenu')!.addEventListener('change', () => {
    if (!result && !panel.hidden) render()
  })
}
