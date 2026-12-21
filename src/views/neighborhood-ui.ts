import { lab } from './lab-kit.ts'
import {
  neighborhood,
  neighborhoodSource,
  logarithm,
  normalMetric,
  predict,
} from '../tensorscript/fields/neighborhood.ts'
import { neighborhoodExamples } from '../tensorscript/neighborhood-examples.ts'
import { neighborhoodPlot, fmt, type Run } from './neighborhood-plot.ts'

const html = `
<div class="row"><select data-example aria-label="Geometry"></select>
<button data-reset>Reset camera</button><button data-save>Save .tsr</button></div>
<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,435px),1fr));gap:16px">
<section style="min-width:0">
<canvas style="display:block;width:100%;height:auto;aspect-ratio:640/490;touch-action:none;border-radius:9px" aria-label="Geodesics, normal coordinates and signed Jacobi separation"></canvas>
<div class="row"><button data-play>▶ Play</button><button data-start>Center</button><button data-focus>First focus</button><button data-end>End</button></div>
<label>Distance <input data-clock type="range" min="0"><span data-r></span></label>
<label>Heading <input data-dir type="range" min="0"><span data-angle></span></label>
<pre data-exp></pre><button data-log>Check logarithm</button> <small data-inverse></small>
<p>Choose a vector in the tangent disk. Follow the gold ray to its endpoint. Click the graph to seek. The logarithm tries to recover your vector from the endpoint alone.</p>
</section>
<section style="min-width:0">
<h3>What does the center predict?</h3>
<label>Jacobi order <select data-order></select></label>
<pre data-gap></pre>
<small data-warning></small>
<h3>Metric in normal coordinates</h3>
<pre data-metric></pre>
<details><summary>How the reconstruction works</summary>
<p>J measures signed separation per radian along each unit-speed ray. Solve J″ = −KJ with J(0) = 0 and J′(0) = 1. Violet uses only derivatives at the center. Teal uses the metric along the ray. In polar coordinates the pulled-back metric is dr² + J² dθ². Its Cartesian area factor is |J/r|.</p>
<pre data-series></pre>
<p>Length sums |J| over directions, counting overlaps. A zero away from the center signals a singular exponential map. A sampled focus may miss earlier intersections. A local inverse cannot establish uniqueness.</p>
</details>
<h3>TensorScript</h3>
<textarea data-code aria-label="Neighborhood TensorScript" rows="7" spellcheck="false" style="width:100%;box-sizing:border-box;resize:vertical;height:11em"></textarea>
<div class="row"><button data-run>Run</button><button data-revert>Revert draft</button><small data-status aria-live="polite"></small></div>
<small>Use sphere (longitude, latitude in radians), disk, or enter g₁₁ ; g₁₂ ; g₂₂. Compare Quartic at orders 3 and 5, then Hidden at 7.</small>
</section></div>`
export function neighborhoodUI() {
  const { q, open, play, stop } = lab(
    'neighborhoodLab',
    'Geodesic Neighborhood Laboratory',
    html,
    1280,
  )
  const choice = q<HTMLSelectElement>('[data-example]'),
    order = q<HTMLSelectElement>('[data-order]'),
    code = q<HTMLTextAreaElement>('[data-code]'),
    clock = q<HTMLInputElement>('[data-clock]'),
    dir = q<HTMLInputElement>('[data-dir]')
  for (const source of neighborhoodExamples)
    choice.add(new Option(source.split('(')[0].split(' ')[1]))
  for (let j = 1; j <= 7; j++) order.add(new Option(String(j)))
  let run: Run,
    i = 0,
    k = 0,
    playing = false
  function pause() {
    stop()
    playing = false
    q('[data-play]').textContent = '▶ Play'
  }
  const view = neighborhoodPlot(q<HTMLCanvasElement>('canvas'), (a, b) => {
    pause()
    i = a
    k = b
    draw()
  })
  const vec = (p: number[]) => '(' + p.map(fmt).join(', ') + ')'
  function draw() {
    const { plan, fan, circles } = run,
      ray = fan[i],
      { angle, coefficients, focus } = ray,
      { r, j, point, K } = ray.samples[k]
    const predicted = predict(coefficients, r, plan.order)
    const values = fan.map((a) => predict(a.coefficients, r, plan.order))
    const estimate = (2 * Math.PI * values.reduce((sum, x) => sum + Math.abs(x), 0)) / fan.length
    const matrix = (z: number) => {
      const m = normalMetric(angle, r, z)
      return vec(m.slice(0, 2)) + '  ' + vec(m.slice(2))
    }
    view.draw(run, i, k)
    dir.value = String(i)
    clock.value = String(k)
    q('[data-angle]').textContent = fmt((angle * 180) / Math.PI) + '°'
    q('[data-r]').textContent = fmt(r)
    q('[data-focus]').disabled = focus === null
    q('[data-inverse]').textContent = ''
    q('[data-exp]').textContent =
      'v       ' + vec([r * Math.cos(angle), r * Math.sin(angle)]) + '\nexpₚ(v) ' + vec(point)
    q('[data-gap]').textContent = [
      'K center  ' + fmt(ray.curvature[0]) + '    K here  ' + fmt(K),
      'J traced  ' + fmt(j) + '    Taylor  ' + fmt(predicted),
      'Max |ΔJ|  ' + fmt(Math.max(...values.map((x, a) => Math.abs(x - fan[a].samples[k].j)))),
      '',
      'Wavefront length  ' + fmt(circles[k].length),
      'Center estimate   ' + fmt(estimate),
      'Flat reference    ' + fmt(2 * Math.PI * r),
    ].join('\n')
    q('[data-warning]').textContent =
      focus === null
        ? 'No focus detected on this sampled ray.'
        : 'First focus on this ray at r ≈ ' +
          fmt(focus) +
          (Math.abs(r - focus) < 1e-9
            ? ' · singular here'
            : r > focus
              ? ' · beyond focus, distances may no longer minimize'
              : ' · jump to nearest sample')
    q('[data-metric]').textContent =
      'Traced  ' +
      matrix(j) +
      '\nTaylor  ' +
      matrix(predicted) +
      '\nArea ×  ' +
      fmt(r ? Math.abs(j / r) : 1)
    q('[data-series]').textContent = coefficients
      .slice(1, plan.order + 1)
      .map((v, n) => 'r^' + (n + 1) + '   ' + fmt(v))
      .join('\n')
  }
  function restore() {
    code.value = neighborhoodSource(run.plan)
    order.value = String(run.plan.order)
    order.disabled = false
    q('[data-status]').textContent = run.plan.rays + ' rays · ' + run.plan.steps + ' steps'
  }
  function load(source: string) {
    pause()
    try {
      run = neighborhood(source)
      dir.max = String(run.plan.rays - 1)
      clock.max = String(run.plan.steps)
      i = Math.round(run.plan.rays / 4)
      k = run.plan.kind === 'sphere' ? Math.floor(run.plan.steps / 2) : run.plan.steps
      restore()
      draw()
    } catch (e) {
      code.value = source
      order.disabled = true
      q('[data-status]').textContent = 'Showing last valid run. ' + String(e)
    }
  }
  choice.onchange = () => load(neighborhoodExamples[choice.selectedIndex])
  order.onchange = () => {
    run.plan.order = Number(order.value)
    restore()
    draw()
  }
  code.oninput = () => {
    order.disabled = true
    q('[data-status]').textContent = 'Draft · Run to update the plots'
  }
  code.onkeydown = (e) => {
    if (e.ctrlKey && e.key === 'Enter') {
      e.preventDefault()
      q('[data-run]').click()
    }
  }
  q('[data-run]').onclick = () => {
    choice.selectedIndex = -1
    load(code.value)
  }
  q('[data-revert]').onclick = restore
  q('[data-save]').onclick = () => {
    const a = document.createElement('a')
    a.download = run.plan.name + '.tsr'
    a.href = URL.createObjectURL(new Blob([code.value], { type: 'text/plain' }))
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 1000)
  }
  q('[data-reset]').onclick = view.reset
  function seek(n: number) {
    pause()
    k = n
    draw()
  }
  q('[data-start]').onclick = () => seek(0)
  q('[data-end]').onclick = () => seek(run.plan.steps)
  q('[data-focus]').onclick = () =>
    seek(Math.round((run.fan[i].focus! * run.plan.steps) / run.plan.radius))
  clock.oninput = () => seek(Number(clock.value))
  dir.oninput = () => {
    i = Number(dir.value)
    draw()
  }
  q('[data-log]').onclick = () => {
    pause()
    const out = q('[data-inverse]'),
      ray = run.fan[i],
      s = ray.samples[k]
    try {
      const v = logarithm(run.plan, s.point)
      out.textContent = v
        ? 'logₚ = ' +
          vec(v) +
          ' · |Δv| = ' +
          fmt(Math.hypot(v[0] - s.r * Math.cos(ray.angle), v[1] - s.r * Math.sin(ray.angle)))
        : run.plan.kind === 'sphere'
          ? 'Ambiguous at the antipode.'
          : 'No local inverse found.'
    } catch (e) {
      out.textContent = String(e)
    }
  }
  q('[data-play]').onclick = () => {
    if (playing) {
      pause()
      return
    }
    if (k === run.plan.steps) seek(0)
    let t = k
    playing = true
    q('[data-play]').textContent = 'Pause'
    play((dt) => {
      t += (dt * run.plan.steps) / 7
      const n = Math.min(run.plan.steps, Math.floor(t))
      if (n !== k) {
        k = n
        draw()
      }
      if (k === run.plan.steps) pause()
      return playing
    })
  }
  document.getElementById('bench')!.addEventListener('neighborhood-workshop', (e) => {
    open()
    if (e instanceof CustomEvent && typeof e.detail === 'string') {
      choice.selectedIndex = -1
      load(e.detail)
    } else {
      choice.selectedIndex = 0
      load(neighborhoodExamples[0])
    }
  })
  load(neighborhoodExamples[0])
}
