import { lab } from './lab-kit.ts'
import { spacetime } from '../tensorscript/fields/spacetime.ts'
import { spacetimeExamples } from '../tensorscript/spacetime-examples.ts'
import { drawCones, drawOrbit, num } from './spacetime-plot.ts'

export function spacetimeUI() {
  const { q, open, stop, play } = lab(
    'spacetimeLab',
    'Spacetime · Light cones and geodesics',
    `
 <div class="controls"><select data-case aria-label="Orbit"></select><button data-reset>Restore</button><button class="prep" data-run>Run TensorScript</button><button data-save>Save .tsr</button></div>
 <p data-note role="alert"></p>
 <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,410px),1fr));gap:20px">
 <section style="min-width:0" data-scene>
 <div data-orbit></div>
 <div class="controls"><button data-play>▶ Play</button><button data-home>↤</button><input aria-label="Trajectory sample" data-time type="range" min="0" style="flex:1;min-width:80px"><label>Zoom <input data-zoom type="range" min="1" max="8" step=".1" value="1"></label></div>
 <pre data-read style="white-space:pre-wrap"></pre>
 <div class="controls"><strong>Radial light cones</strong><select data-chart aria-label="Cone coordinates"><option>Ingoing time T</option><option>Static time t</option></select></div>
 <div data-cones></div>
 <small>Teal follows the particle. Switch time coordinates to see the same null directions. The equatorial plot uses coordinate distances.</small></section>
 <section style="min-width:0"><strong>01　Static spherical metric · G = c = 1</strong>
 <p>ds² = −F dt² + dr²/F + r²(dθ² + sin²θ dφ²)</p>
 <textarea data-code aria-label="Spacetime TensorScript" spellcheck="false" style="box-sizing:border-box;width:100%;height:145px;font:14px/1.6 Consolas,monospace"></textarea>
 <div data-controls></div>
 <p data-info></p>
 <strong>02　Exact radial calculation</strong>
 <pre data-curvature style="white-space:pre-wrap;overflow-wrap:anywhere"></pre>
 <small>A = (rF′ + F − 1)/r²　·　B = F′/r + F″/2<br>Mixed Einstein tensor diag(A,A,B,B). Vacuum can still have nonzero tidal curvature K = Rᵃᵇᶜᵈ R_abcd.</small>
 <details><summary>Reading the experiment</summary><p>Launch angle is measured from outward radial by a static observer. Choose 90° for tangential motion. Light uses affine parameter λ and matter uses proper time τ. The orbit uses fixed-step RK4 and stops near F = 0. Changing the cone chart leaves this integration unchanged. Increase the step count to test convergence.</p><p>Static slopes dr/dt = ±F. With dT = dt + (1/F − 1)dr the rays point along (dr,dT) = (−1,1) and (F,2−F). Only the cones extend through the Schwarzschild horizon here.</p></details></section></div>`,
    1280,
  )
  const choice = q<HTMLSelectElement>('[data-case]'),
    code = q<HTMLTextAreaElement>('[data-code]'),
    note = q('[data-note]'),
    controls = q('[data-controls]'),
    chart = q<HTMLSelectElement>('[data-chart]'),
    time = q<HTMLInputElement>('[data-time]'),
    zoom = q<HTMLInputElement>('[data-zoom]'),
    button = q('[data-play]')
  ;[
    'Deflection · Schwarzschild',
    'Capture · Schwarzschild',
    'Photon orbit · 3M',
    'Massive orbit · 8M',
    'Flat · M = 0',
    'Charged · extremal',
    'Formal · arbitrary function',
  ].forEach((s) => choice.add(new Option(s)))
  let data: ReturnType<typeof spacetime>,
    move: ReturnType<typeof drawOrbit>,
    running = false
  function pause() {
    stop()
    running = false
    button.textContent = '▶ Play'
  }
  function draw() {
    const o = data.orbit
    if (!o) return
    const i = +time.value,
      s = o.samples[i]
    move?.(i)
    drawCones(q('[data-cones]'), data, i, chart.selectedIndex === 0)
    q('[data-read]').textContent =
      (data.launch?.massive ? 'τ ' : 'λ ') +
      num(s.lambda) +
      '   r ' +
      num(s.r) +
      '   φ ' +
      num(s.phi) +
      '   F ' +
      num(s.f) +
      '\nK ' +
      num(s.kretschmann) +
      '   E ' +
      num(o.E) +
      '   L ' +
      num(o.L)
  }
  function plot() {
    move = drawOrbit(q('[data-orbit]'), data, +zoom.value)
    draw()
  }
  function run(rebuild = true) {
    pause()
    try {
      data = spacetime(code.value)
      const { symbolic: g, launch: a, orbit: o } = data
      note.textContent = g.vacuum
        ? 'Vacuum · G = 0 on the regular domain'
        : 'Vacuum identity not established for symbolic M'
      q('[data-curvature]').textContent = [
        'F = ' + g.F,
        'F′ = ' + g.first,
        'F″ = ' + g.second,
        'A = ' + g.radial,
        'B = ' + g.angular,
        'R = ' + g.scalar,
        'div G = ' + g.divergence,
      ].join('\n')
      q('[data-scene]').hidden = !o
      if (rebuild) controls.replaceChildren()
      q('[data-info]').textContent = o
        ? 'Trace end · ' + o.stop + ' · max energy residual ' + o.drift.toExponential(2)
        : 'Formal calculation only. Supply a numerical function and launch for playback.'
      if (!a || !o) return
      if (rebuild) {
        function slider(
          key: 'mass' | 'radius' | 'angle' | 'speed',
          title: string,
          min: number,
          max: number,
          step: number,
        ) {
          const label = document.createElement('label'),
            input = document.createElement('input'),
            out = document.createElement('output')
          input.type = 'range'
          input.min = String(min)
          input.max = String(max)
          input.step = String(step)
          input.value = String(a![key])
          input.dataset[key] = ''
          label.style.cssText =
            'display:grid;grid-template-columns:105px 1fr 70px;gap:10px;margin:12px 0'
          input.style.width = '100%'
          label.append(title, input, out)
          controls.append(label)
          out.textContent = num(a![key])
          input.oninput = () => {
            a![key] = Number(input.value)
            out.textContent = input.value
            code.value =
              'spacetime ' +
              data.name +
              '\nF = ' +
              data.formula +
              '\nmass = ' +
              a!.mass +
              '\nlaunch = ' +
              (a!.massive ? 'massive' : 'light') +
              '(' +
              a!.radius +
              ',' +
              a!.angle +
              (a!.massive ? ',' + a!.speed : '') +
              ')\ntrace = geodesic(' +
              a!.duration +
              ',' +
              a!.steps +
              ')'
            run(false)
          }
        }
        slider('mass', 'Mass M', 0, 3, 0.01)
        slider('radius', 'Launch r', 0.1, 40, 0.1)
        slider('angle', 'Angle °', 0, 180, 0.1)
        if (a.massive) slider('speed', 'Speed', 0, 0.999, 0.001)
      }
      time.max = String(o.samples.length - 1)
      time.value = String(rebuild ? 0 : Math.min(+time.value, +time.max))
      plot()
    } catch (e) {
      note.textContent = String(e)
      q('[data-scene]').hidden = true
      q('[data-curvature]').textContent = ''
      q('[data-info]').textContent = ''
    }
  }
  function load() {
    code.value = spacetimeExamples[Math.max(0, choice.selectedIndex)]
    zoom.value = '1'
    run()
  }
  choice.onchange = load
  q('[data-reset]').onclick = load
  q('[data-run]').onclick = () => run()
  code.oninput = () => {
    pause()
    controls.replaceChildren()
    q('[data-scene]').hidden = true
    q('[data-curvature]').textContent = ''
    q('[data-info]').textContent = ''
    note.textContent = 'Draft · Run TensorScript to update.'
  }
  code.onkeydown = (e) => {
    if (e.ctrlKey && e.key === 'Enter') run()
  }
  q('[data-save]').onclick = () => {
    const link = document.createElement('a')
    link.href = URL.createObjectURL(new Blob([code.value], { type: 'text/plain' }))
    link.download = 'spacetime.tsr'
    link.click()
    setTimeout(() => URL.revokeObjectURL(link.href), 1000)
  }
  time.oninput = () => {
    pause()
    draw()
  }
  chart.onchange = draw
  zoom.oninput = plot
  q('[data-home]').onclick = () => {
    pause()
    time.value = '0'
    zoom.value = '1'
    plot()
  }
  button.onclick = () => {
    if (running) {
      pause()
      return
    }
    let i = +time.value === +time.max ? 0 : +time.value
    running = true
    button.textContent = 'Pause'
    play((dt) => {
      i += (dt * +time.max) / 10
      time.value = String(Math.round(i))
      draw()
      if (i >= +time.max) {
        pause()
        return false
      }
      return true
    })
  }
  document.getElementById('bench')!.addEventListener('spacetime-workshop', (e) => {
    open()
    if (e instanceof CustomEvent && typeof e.detail === 'string') {
      code.value = e.detail
      choice.selectedIndex = -1
      run()
    }
  })
  load()
}
