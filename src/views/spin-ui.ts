import { labTransfer } from './lab-kit.ts'
import { studioFile, check } from '../project/archive.ts'
import { experiments, duration, evolve, inverse, snapshot } from '../physics/spin.ts'
import { spinPlot } from './spin-plot.ts'
import { toolbox } from './toolboxes.ts'
export function spinUI(insert: (code: string) => string) {
  const panel = document.createElement('div')
  panel.id = 'spinLab'
  panel.hidden = true
  panel.innerHTML = `<div class="kit">
 <select aria-label="Spin experiment"></select><div class="spinTip"></div>
 <canvas aria-label="Bloch sphere, excited state probability and interference signal"></canvas>
 <div class="spinRow"><button id="spinPlay">▶ Play</button><button id="spinReset">↤</button><input type="range" id="spinTime" min="0" step="any" aria-label="Evolution time"><output></output><button id="spinEnd">End</button></div>
 <div class="amplitudes"></div><small>Drag the sphere to orbit or scrub the plots. Select a pulse to inspect its endpoint.</small>
 <div class="spinRow" id="pulseList"></div>
 <strong>H = (X σₓ + Y σᵧ + Z σ_z) / 2</strong><div id="spinField"></div>
 <div class="spinRow"><button id="spinAdd">＋ Pulse</button><button id="spinSwap">Swap with next</button><button id="spinDrop">Remove</button><button id="spinReverse">Append inverse</button><button id="spinRestore">Restore preset</button></div>
 <details><summary>What does the reference port measure?</summary>Start in |0⟩ with ℏ = 1. Each pulse applies H = (X σₓ + Y σᵧ + Z σ_z)/2 for the selected duration. The amber trace is |β|². The violet trace is (1 + Re α)/2 for an ideal balanced interferometer with U in one arm and identity in the other. A phase shared by both arms cancels. The model assumes coherent evolution without noise.</details>
 <button id="spinInsert">＋ Insert current rotation and spinor operator</button><small role="status">SpinR is a 3D rotation. SpinU stores the complex operator in real coordinates (Re₀, Re₁, Im₀, Im₁).</small></div>`
  document.getElementById('bench')!.append(panel)
  const get = (id: string) => panel.querySelector<HTMLButtonElement>('#' + id)!
  const select = panel.querySelector('select')!,
    canvas = panel.querySelector('canvas')!,
    plot = spinPlot(canvas),
    slider = panel.querySelector<HTMLInputElement>('#spinTime')!
  const opener = document.getElementById('spinOpen')!
  toolbox(panel, 'Spin lab  ·  SU(2) → SO(3)', opener, 680, 865, true)
  labTransfer(panel, panel.querySelector('.kit')!, 'Rotation and spinor at current time', () =>
    get('spinInsert').click(),
  )
  experiments.forEach((e, i) => select.add(new Option(e.title, String(i))))
  let ps = structuredClone(experiments[0].pulses),
    current = 0,
    t = 0,
    frame = 0
  const fmt = (n: number) => String(+n.toFixed(3))
  function draw() {
    const {
      state: [a, b, c, d],
      vector,
      port,
      excited,
    } = evolve(ps, t)
    const complex = (r: number, i: number) =>
      fmt(r) + (i < -0.0005 ? ' − ' : ' + ') + fmt(Math.abs(i)) + 'i'
    slider.value = String(t)
    panel.querySelector('output')!.textContent = fmt(t) + 'π'
    panel.querySelector('.amplitudes')!.textContent =
      'α = ' +
      complex(a, b) +
      '    β = ' +
      complex(c, d) +
      '    r = (' +
      vector.map(fmt).join(', ') +
      ')'
    canvas.setAttribute('aria-label', 'P(1) ' + fmt(excited) + ', reference + ' + fmt(port))
    plot.draw(t)
  }
  function stop() {
    cancelAnimationFrame(frame)
    frame = 0
    get('spinPlay').textContent = '▶ Play'
  }
  function seek(time: number) {
    stop()
    t = Math.max(0, Math.min(time, duration(ps)))
    draw()
  }
  get('spinPlay').onclick = () => {
    if (frame) {
      stop()
      return
    }
    if (t >= duration(ps)) t = 0
    let last = performance.now()
    function tick(now: number) {
      if (panel.hidden || !panel.getClientRects().length) {
        stop()
        return
      }
      t = Math.min(duration(ps), t + Math.min(100, Math.max(0, now - last)) / 2000)
      last = now
      draw()
      if (t >= duration(ps)) stop()
      else frame = requestAnimationFrame(tick)
    }
    get('spinPlay').textContent = 'Pause'
    frame = requestAnimationFrame(tick)
  }
  slider.oninput = () => seek(+slider.value)
  get('spinReset').title = 'Return to |0⟩'
  get('spinReset').onclick = () => seek(0)
  get('spinEnd').onclick = () => seek(duration(ps))
  canvas.onpointerdown = (e) => {
    const rect = canvas.getBoundingClientRect(),
      scrub = e.clientX - rect.left > rect.width * 0.49
    canvas.setPointerCapture(e.pointerId)
    let x = e.clientX,
      y = e.clientY
    canvas.onpointermove = (m) => {
      if (!canvas.hasPointerCapture(m.pointerId)) return
      if (scrub) seek(((((m.clientX - rect.left) * 620) / rect.width - 334) / 260) * duration(ps))
      else {
        plot.orbit(m.clientX - x, m.clientY - y)
        draw()
      }
      x = m.clientX
      y = m.clientY
    }
    if (scrub) seek(((((x - rect.left) * 620) / rect.width - 334) / 260) * duration(ps))
  }
  function refresh(time: number) {
    plot.update(ps)
    slider.max = String(duration(ps))
    const list = get('pulseList')
    list.replaceChildren()
    ps.forEach((p, i) => {
      const b = document.createElement('button')
      b.textContent = i + 1 + ' · ' + fmt(p.duration) + 'π'
      b.title = '(X,Y,Z) = ' + p.field.join(', ')
      b.setAttribute('aria-pressed', String(i === current))
      b.onclick = () => {
        current = i
        edit(duration(ps.slice(0, i + 1)))
      }
      list.append(b)
    })
    seek(time)
  }
  function edit(time = duration(ps)) {
    const field = get('spinField'),
      p = ps[current]
    field.replaceChildren()
    ;['X', 'Y', 'Z', 'Δt / π'].forEach((name, i) => {
      const label = document.createElement('label'),
        s = document.createElement('input'),
        val = document.createElement('span')
      label.append(name, s, val)
      field.append(label)
      s.type = 'range'
      s.min = i === 3 ? '0.05' : '-2'
      s.max = '2'
      s.step = '0.05'
      val.textContent = s.value = String(i === 3 ? p.duration : p.field[i])
      s.oninput = () => {
        val.textContent = s.value
        if (i === 3) p.duration = +s.value
        else p.field[i] = +s.value
        refresh(duration(ps))
      }
    })
    get('spinDrop').disabled = ps.length === 1
    get('spinAdd').disabled = ps.length >= 12
    get('spinReverse').disabled = ps.length > 6
    get('spinSwap').disabled = current === ps.length - 1
    refresh(time)
  }
  get('spinAdd').onclick = () => {
    ps.push({ field: [1, 0, 0], duration: 0.5 })
    current = ps.length - 1
    edit()
  }
  get('spinDrop').onclick = () => {
    ps.splice(current, 1)
    current = Math.min(current, ps.length - 1)
    edit()
  }
  get('spinReverse').onclick = () => {
    const before = duration(ps)
    current = ps.length
    ps.push(...inverse(ps))
    edit(before)
  }
  get('spinSwap').onclick = () => {
    ps.splice(current, 0, ps.splice(current + 1, 1)[0])
    edit()
  }
  get('spinInsert').onclick = () => {
    stop()
    panel.querySelector('[role=status]')!.textContent =
      'At ' + fmt(t) + 'π · ' + insert(snapshot(ps, t))
  }
  function restore() {
    const preset = experiments[+select.value]
    ps = structuredClone(preset.pulses)
    current = 0
    panel.querySelector('.spinTip')!.textContent = preset.tip
    edit(0)
  }
  select.onchange = get('spinRestore').onclick = restore
  studioFile.register(
    'spin',
    () => ({ ps, current, t, preset: select.selectedIndex }),
    (v) => {
      check(
        Array.isArray(v.ps) &&
          v.ps.length > 0 &&
          v.ps.length <= 12 &&
          v.ps.every(
            (p) =>
              Number.isFinite(p.duration) &&
              p.duration > 0 &&
              p.duration <= 2 &&
              Array.isArray(p.field) &&
              p.field.length === 3 &&
              p.field.every((n) => Number.isFinite(n) && Math.abs(n) <= 2),
          ),
      )
      check(
        Number.isInteger(v.preset) &&
          !!experiments[v.preset] &&
          Number.isInteger(v.current) &&
          !!v.ps[v.current] &&
          Number.isFinite(v.t) &&
          v.t >= 0 &&
          v.t <= duration(v.ps) + 1e-8,
      )
      return () => {
        stop()
        ps = v.ps
        current = v.current
        select.selectedIndex = v.preset
        panel.querySelector('.spinTip')!.textContent = experiments[v.preset].tip
        edit(v.t)
      }
    },
  )
  restore()
}
