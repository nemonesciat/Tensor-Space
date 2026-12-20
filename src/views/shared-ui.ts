import { lab } from './lab-kit.ts'
import { studioFile } from '../project/archive.ts'
import { initial, experiment, type Settings, type Experiment } from '../geometry/shared.ts'
import { camera } from './living-plot.ts'
import { ground, paint } from './shared-plot.ts'

const tools = `<div class="controls"><button data-pair>Encounter</button><button data-trio>Three travellers</button><button data-fit>Fit view</button><button data-edit>Open TensorScript</button><button data-save>Save .tsr</button><button data-ref>Control .tsr</button><button data-csv>CSV</button></div>
<div data-warning role="alert"></div><div class="dgGrid"><div>
<canvas data-view width="2040" height="1080" aria-label="Shared metric and tensor paths"></canvas>
<div class="controls"><button data-go>▶ Play</button><button data-back>←</button><button data-next>→</button><input type="range" min="0" max="12000" data-time aria-label="Round"></div>
<small>Drag to orbit · wheel to zoom · signed deposits at upper left · dashed paths show the control</small>
<canvas data-strip width="2040" height="252" aria-label="Position gap by round"></canvas>
<small>Distance from the control in chart coordinates at each arrival. Click to seek.</small></div>
<div class="dgPanel"><b>01　Who shapes the metric?</b>
<label>Control<select data-control><option value="1">Mute B</option><option value="0">Mute A</option><option value="2">Mute C</option><option value="3">Frozen metric</option><option value="4">No memory turn</option></select></label>
<pre data-read></pre>
<b>02　Heading (°) / signed influence</b>
${['A', 'B', 'C'].map((id, j) => '<label data-agent' + j + '>' + id + ' <input aria-label="' + id + ' heading" data-h' + j + ' type="number"><input aria-label="' + id + ' weight" data-w' + j + ' type="number" min="-1" max="1" step=".1"></label>').join('')}
<b>03　Field and steering</b>
${['stride', 'gain', 'radius', 'retention', 'angle', 'x', 'y'].map((id, j) => '<label>' + ['Stride', 'Gain', 'Radius', 'Retention', 'Initial phase (rad)', 'Memory x', 'Memory y'][j] + ' <input type="number" step=".01" data-' + id + '></label>').join('')}
<label>Paper XIV denominator<select data-b><option value="0">No turn</option><option>4</option><option>8</option><option>16</option><option>32</option></select></label>
<label>Steps<select data-steps><option>24</option><option>48</option><option>96</option></select></label>
<button data-apply>Recompute</button></div></div>
<details open><summary>Workshop · Can B steer A without touching it?</summary>
<p>In Encounter, step to round 2. The two replays still share positions, but the transported directions can already differ. Advance again and watch A separate from its dashed path. Set B’s influence to 0 and recompute. Both runs should coincide. Try −1, or compare against No memory turn.</p>
<p>Every traveller advances along its components with a stride that tapers at the square’s edges. All arrivals then write to one conformal metric together. Height shows log length scale. The five stamp slots hold the current round and the strongest remaining older contributions. The dashed control uses its own field, plotted on the live relief.</p>
<p>Paper XIV drives phase and memory once per round. The steering and field response are experimental chart-dependent rules. The paths are not geodesics. Stride 0–0.5, gain ±0.6, radius 0.2–1, retention 0–1, memory modulus ≤1.5.</p></details>`
export function sharedUI(editor: (src: string) => void) {
  const { q, open, play, stop, panel, transfer } = lab(
    'sharedLab',
    'Self-organizing geometry · Paper XIV',
    tools,
    1280,
  )
  const el = (id: string) => q<HTMLInputElement>('[data-' + id + ']')
  const screen = q<HTMLCanvasElement>('[data-view]'),
    strip = q<HTMLCanvasElement>('[data-strip]')
  const ctx = screen.getContext('2d')!,
    chart = strip.getContext('2d')!
  const bg = document.createElement('canvas')
  bg.width = screen.width
  bg.height = screen.height
  const back = bg.getContext('2d')!
  for (const c of [ctx, chart, back]) c.scale(2, 2)
  let s = initial(),
    r: Experiment | undefined,
    t = 0,
    running = false,
    cam = camera(),
    view: ReturnType<typeof ground>,
    cached = -1
  transfer('Current round · traveller vectors in the xy plane and their Euclidean lengths', () => {
    pause()
    if (!r) throw Error('Load a replay first.')
    const rows = r.rows[Math.floor(t)]
    return [
      ...rows.map((a, i) => 'Agent' + i + ' = vector(' + [a.x, a.y, 0].join(',') + ')'),
      ...rows.map((a, i) => 'Length' + i + ' = norm(Agent' + i + ')'),
    ].join('\n')
  })
  const keys = [
    'stride',
    'gain',
    'radius',
    'retention',
    'angle',
    'x',
    'y',
    'steps',
    'b',
    'control',
  ] as const
  function draw() {
    if (!r) return
    const i = Math.floor(t)
    if (i !== cached) {
      view = ground(back, r, i, cam)
      cached = i
    }
    ctx.clearRect(0, 0, 1020, 540)
    ctx.drawImage(bg, 0, 0, 1020, 540)
    paint(ctx, chart, r, t, view)
    el('time').value = String(Math.round(t * 1000))
    const rows = r.rows[i],
      p = rows[0]
    el('read').textContent = [
      'Round ' + i + '    position gap',
      ...rows.map((a) => a.id + '          ' + a.gap.toFixed(5)),
      'θ ' +
        p.theta.toFixed(3) +
        '   w (' +
        p.memoryX.toFixed(2) +
        ', ' +
        p.memoryY.toFixed(2) +
        ')',
    ].join('\n')
  }
  function pause() {
    stop()
    running = false
    el('go').textContent = '▶ Play'
  }
  function seek(x: number) {
    pause()
    t = Math.min(r!.live.rounds, Math.max(0, x))
    draw()
  }
  function start() {
    if (t >= r!.live.rounds) t = 0
    running = true
    el('go').textContent = 'Ⅱ Pause'
    play((dt) => {
      t = Math.min(t + dt * 0.85, r!.live.rounds)
      draw()
      if (t === r!.live.rounds) pause()
      return running
    })
  }
  function load(n: Settings, time = 0, run = experiment(n)) {
    pause()
    s = n
    r = run
    cached = -1
    t = time
    el('warning').textContent = ''
    for (const key of keys) el(key).value = String(s[key])
    s.weights.forEach((w, j) => {
      el('h' + j).value = String(s.headings[j])
      el('w' + j).value = String(w)
    })
    el('agent2').style.display = s.count === 2 ? 'none' : 'flex'
    q<HTMLOptionElement>('[value="2"]').disabled = s.count === 2
    el('time').max = String(r.live.rounds * 1000)
    draw()
  }
  function apply() {
    pause()
    try {
      const n = structuredClone(s)
      for (const key of keys) n[key] = el(key).value === '' ? NaN : Number(el(key).value)
      n.weights = n.weights.map((_, j) => el('w' + j).valueAsNumber)
      n.headings = n.headings.map((_, j) => el('h' + j).valueAsNumber)
      load(n, t)
    } catch (e) {
      el('warning').textContent = (e as Error).message + ' Showing the last successful run.'
    }
  }
  el('control').onchange = el('apply').onclick = apply
  el('pair').onclick = () => {
    load(initial())
    start()
  }
  el('trio').onclick = () => {
    load({ ...initial(), count: 3, stride: 0.22, headings: [14, 200, 78] })
    start()
  }
  el('go').onclick = () => (running ? pause() : start())
  el('time').oninput = () => seek(+el('time').value / 1000)
  el('back').onclick = () => seek(Math.ceil(t) - 1)
  el('next').onclick = () => seek(Math.floor(t) + 1)
  strip.onclick = (e) => {
    const box = strip.getBoundingClientRect()
    seek(Math.round((r!.live.rounds * (((e.clientX - box.left) * 1020) / box.width - 70)) / 922))
  }
  el('fit').onclick = () => {
    cam = camera()
    cached = -1
    draw()
  }
  screen.onwheel = (e) => {
    e.preventDefault()
    cam.zoom = Math.min(4, Math.max(0.4, cam.zoom * Math.exp(-e.deltaY * 0.001)))
    cached = -1
    draw()
  }
  screen.onpointerdown = (e) => screen.setPointerCapture(e.pointerId)
  screen.onpointermove = (e) => {
    if (screen.hasPointerCapture(e.pointerId)) {
      cam.yaw += e.movementX * 0.01
      cam.tilt += e.movementY * 0.01
      cached = -1
      draw()
    }
  }
  el('edit').onclick = () => {
    pause()
    editor(r!.live.source)
  }
  function save(file: string, text: string) {
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([text], { type: 'text/plain' }))
    a.download = file
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 3000)
  }
  el('save').onclick = () => save('shared.tsr', r!.live.source)
  el('ref').onclick = () => save('control.tsr', r!.ref.source)
  el('csv').onclick = () => save('shared.csv', r!.csv)
  studioFile.register(
    'sharedGeometry',
    () => structuredClone(s),
    (raw) => {
      const n = structuredClone(raw),
        run = experiment(n)
      return () => load(n, 0, run)
    },
    initial,
  )
  new MutationObserver(() => {
    if (panel.hidden) pause()
    else if (!r) load(s)
  }).observe(panel, { attributes: true, attributeFilter: ['hidden'] })
  document.getElementById('bench')!.addEventListener('shared-workshop', () => {
    open()
    el('pair').click()
  })
}
