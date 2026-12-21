import { lab } from './lab-kit.ts'
import { covariantTaylor, covariantSource } from '../tensorscript/fields/covariant-taylor.ts'
import { covariantExamples } from '../tensorscript/covariant-examples.ts'
import { covariantPlot, fmt } from './covariant-plot.ts'

export function covariantUI() {
  const { q, open, play, stop } = lab(
    'covariantLab',
    'Covariant Taylor laboratory · Parallel transport',
    `
 <div class="controls"><select data-example aria-label="Transport example"></select><button data-reset>Restore</button><button data-save>Save .tsr</button><button data-camera>Reset camera</button></div>
 <p data-status role="status"></p>
 <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,440px),1fr));gap:22px">
 <section style="min-width:0">
 <canvas data-plot aria-label="Route, transported field at the start and component history" style="width:100%;height:auto;aspect-ratio:640/462;touch-action:none;border-radius:12px;background:radial-gradient(#13283f,#060e1a)"></canvas>
 <div class="controls"><span style="color:#61eed1">● Direct return</span><span style="color:#ffc76e">╌ Taylor</span><span data-key style="color:#bc9dff">● Detour · pink dashed prediction</span></div>
 <div class="controls"><button data-play class="prep">▶ Play</button><button data-start>Start</button><input type="range" data-clock min="0" step="1" aria-label="Path sample" style="flex:1;min-width:70px"><button data-end>End</button></div>
 <div data-options class="controls">
 <label>Order <select data-order></select></label>
 <label>Component <select data-component></select></label>
 <label>Range <input data-range type="number" min=".00001" max="20" step="any" style="width:78px"></label>
 <label>Detour <input data-bend type="number" min="-2" max="2" step=".05" style="width:65px"></label></div>
 <p data-gap></p>
 <small>Detour shifts the first coordinate midway and preserves both endpoints. Set it to zero for a single route. The gray arrow is the initial value. Chart views show coordinates, with distances measured by the metric.</small>
 </section>
 <section style="min-width:0">
 <strong>01　Compare in the starting tangent space</strong>
 <pre data-sample style="white-space:pre-wrap;line-height:1.5"></pre>
 <div data-errors style="display:grid;grid-template-columns:1.4fr 1fr 1fr;gap:7px;margin-bottom:12px;font:13px monospace"></div>
 <small>Change measures distance from the starting tensor. Both errors use the starting metric. The chart baseline expands raw components before bringing its prediction back.</small>
 <details style="margin:12px 0"><summary>Transport matrix and Taylor coefficients</summary><pre data-terms style="white-space:pre-wrap"></pre></details>
 <strong>02　Metric, path and field</strong>
 <textarea data-code aria-label="Covariant Taylor TensorScript" spellcheck="false" style="width:100%;height:205px;box-sizing:border-box;font:13px/1.55 Consolas,monospace"></textarea>
 <div class="controls"><button data-run class="prep">Run TensorScript</button><button data-revert>Revert edits</button></div>
 <small>Metric entries g₁₁, g₁₂, g₂₂ · u upper and d lower · row-major field components. Use positive definite metrics on one regular chart. Ctrl + Enter runs edits.</small>
 <details><summary>How to read the experiment</summary><p>P transports vectors forward. Return upper indices by P⁻¹ and lower indices by Pᵀ. Each Taylor coefficient is the repeated covariant derivative along the path at zero divided by its factorial. At intermediate times the routes can visit different points. Compare route dependence at the endpoint.</p><p>Numerical RK4 transport can accumulate drift. Increase steps and shorten the interval to test convergence. Higher orders can be worse far from the starting point.</p></details>
 </section></div>`,
    1300,
  )
  const select = (s: string) => q<HTMLSelectElement>('[data-' + s + ']'),
    input = (s: string) => q<HTMLInputElement>('[data-' + s + ']')
  const choice = select('example'),
    order = select('order'),
    component = select('component'),
    range = input('range'),
    bend = input('bend'),
    clock = input('clock'),
    button = q('[data-play]'),
    code = q<HTMLTextAreaElement>('[data-code]'),
    status = q('[data-status]'),
    errors = q('[data-errors]'),
    scene = covariantPlot(q<HTMLCanvasElement>('[data-plot]'))
  ;[
    'Latitude · sphere',
    'Parallel meridian · sphere',
    'Metric compatibility · sphere',
    'Covector · hyperbolic plane',
    'Identity · polar plane',
    'Vector wave · sphere',
  ].forEach((s) => choice.add(new Option(s)))
  for (let i = 0; i <= 6; i++) order.add(new Option(String(i)))
  let run: ReturnType<typeof covariantTaylor>,
    running = false,
    original = covariantExamples[0]
  const row = (v: number[]) => '(' + v.map(fmt).join(', ') + ')'
  function pause() {
    stop()
    running = false
    button.textContent = '▶ Play'
  }
  function draw() {
    const i = +clock.value,
      j = component.selectedIndex,
      s = run.samples[i],
      o = run.alternate?.samples[i]
    scene.draw(run, i, j)
    q('[data-sample]').textContent =
      't = ' +
      fmt(s.t) +
      '    ' +
      run.plan.vars.join(', ') +
      ' = ' +
      row(s.point) +
      '\nStart      ' +
      row(run.samples[0].value) +
      '\nAt sample  ' +
      row(s.value) +
      '\nReturned   ' +
      row(s.returned) +
      '\nTaylor     ' +
      row(s.prediction) +
      (o
        ? '\nDetour at  ' +
          row(o.point) +
          '\nReturned   ' +
          row(o.returned) +
          '\nTaylor     ' +
          row(o.prediction)
        : '')
    errors.replaceChildren()
    for (const [label, key] of [
      ['Base norm', ''],
      ['Change', 'change'],
      ['Taylor error', 'error'],
      ['Chart error', 'chartError'],
    ] as const) {
      for (const value of [
        label,
        key ? fmt(s[key]) : 'Direct',
        key ? (o ? fmt(o[key]) : '—') : o ? 'Detour' : '',
      ]) {
        const cell = document.createElement('span')
        cell.textContent = value
        errors.append(cell)
      }
    }
    q('[data-gap]').textContent =
      (run.gap === null ? 'Single route' : 'Endpoint gap · ' + fmt(run.gap)) +
      '　 Max metric drift · ' +
      Math.max(run.drift, run.alternate?.drift ?? 0).toExponential(2)
    const table = (r: typeof run | NonNullable<typeof run.alternate>) =>
      'P = ' +
      row(r.samples[i].P) +
      '\n' +
      r.coefficients.map((v, k) => 'D^' + k + ' / ' + k + '!   ' + row(v)).join('\n')
    q('[data-terms]').textContent =
      'Direct\n' + table(run) + (run.alternate ? '\nDetour\n' + table(run.alternate) : '')
  }
  function show(result: typeof run, fraction = 1) {
    run = result
    const p = result.plan
    code.value = covariantSource(p)
    order.selectedIndex = p.order
    const k = Math.max(0, component.selectedIndex)
    component.replaceChildren(...p.field.map((_, i) => new Option(String(i + 1))))
    component.selectedIndex = Math.min(k, p.field.length - 1)
    clock.max = String(p.steps)
    clock.value = String(Math.round(fraction * p.steps))
    range.value = String(p.range)
    bend.value = String(p.detour)
    q('[data-options]').inert = false
    q('[data-key]').hidden = !p.detour
    status.textContent =
      p.name + ' · ' + p.slots + ' · order ' + p.order + ' · ' + p.steps + ' steps'
    draw()
  }
  function apply(text: string) {
    pause()
    try {
      show(covariantTaylor(text))
    } catch (e) {
      status.textContent = String(e) + ' · Showing last valid run.'
      code.value = text
      q('[data-options]').inert = true
    }
  }
  function load(text: string) {
    original = text
    apply(text)
  }
  function update() {
    pause()
    const fraction = Number(clock.value) / run.plan.steps
    try {
      show(
        covariantTaylor(
          covariantSource({
            ...run.plan,
            order: order.selectedIndex,
            range: range.valueAsNumber,
            detour: bend.valueAsNumber,
          }),
        ),
        fraction,
      )
    } catch (e) {
      show(run, fraction)
      status.textContent = String(e) + ' · Previous settings restored.'
    }
  }
  choice.onchange = () => load(covariantExamples[choice.selectedIndex])
  order.onchange = range.onchange = bend.onchange = update
  component.onchange = draw
  clock.oninput = () => {
    pause()
    draw()
  }
  q('[data-start]').onclick = () => {
    pause()
    clock.value = '0'
    draw()
  }
  q('[data-end]').onclick = () => {
    pause()
    clock.value = clock.max
    draw()
  }
  q('[data-camera]').onclick = scene.reset
  button.onclick = () => {
    if (running) {
      pause()
      return
    }
    let i = +clock.value === run.plan.steps ? 0 : +clock.value
    running = true
    button.textContent = 'Pause'
    play((dt) => {
      i += (dt * run.plan.steps) / 10
      clock.value = String(Math.round(i))
      draw()
      if (i >= run.plan.steps) {
        pause()
        return false
      }
      return true
    })
  }
  code.oninput = () => {
    pause()
    status.textContent = 'Draft · charts show the last applied field.'
    q('[data-options]').inert = true
  }
  code.onkeydown = (e) => {
    if (e.ctrlKey && e.key === 'Enter') apply(code.value)
  }
  q('[data-run]').onclick = () => apply(code.value)
  q('[data-reset]').onclick = () => apply(original)
  q('[data-revert]').onclick = () => {
    pause()
    show(run)
  }
  q('[data-save]').onclick = () => {
    const link = document.createElement('a')
    link.download = 'covariant.tsr'
    link.href = URL.createObjectURL(new Blob([code.value], { type: 'text/plain' }))
    link.click()
    setTimeout(() => URL.revokeObjectURL(link.href), 1000)
  }
  document.getElementById('bench')!.addEventListener('covariant-workshop', (e) => {
    open()
    if (e instanceof CustomEvent && typeof e.detail === 'string') {
      choice.selectedIndex = -1
      load(e.detail)
    } else {
      choice.selectedIndex = 0
      load(covariantExamples[0])
    }
  })
  load(original)
}
