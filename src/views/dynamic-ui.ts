import { labTensor } from '../schematic/typed.ts'
import { lab } from './lab-kit.ts'
import { camera } from './living-plot.ts'
import { stage, markers, timeline } from './dynamic-plot.ts'
import { simulate, dynamicSeed, defaults, csv, type Config } from '../geometry/dynamic.ts'
import { studioFile } from '../project/archive.ts'
import type { Tensor } from '../tensorscript/fields/slots.ts'
import type { UV } from '../tensorscript/fields/paths.ts'
import { gaussian } from '../tensorscript/fields/paths.ts'

const html = `<div class="controls"><button data-reset>Paper XIV · loop</button><button data-eight>Figure eight</button><button data-sheet>Mixed tensor</button><button data-fit>Fit</button><button data-editor>Open TensorScript</button><button data-save>Save .tsr</button><button data-csv>CSV</button></div>
<div role="alert" data-warning></div>
<div class="dgGrid"><div>
<canvas data-view width="2040" height="1080" aria-label="Evolving metric and travelling tensor"></canvas>
<div class="controls"><button data-start>▶ Play</button><button data-prev>←</button><button data-next>→</button><input type="range" data-time min="0" max="12000" aria-label="Leg and progress"><output data-count></output><label>Speed <select data-rate><option>0.5</option><option selected>1</option><option>2</option></select></label></div>
<canvas data-strip width="2040" height="252" aria-label="Signed deposits and relative tensor gap"></canvas>
<small>Bars · signed strength ±0.6　 Violet · relative norm of difference 0–2. Click to seek. Drag the surface to orbit. Wheel to zoom.</small>
</div><div class="dgPanel">
<b>01　Read the travelling tensor</b>
<pre data-current></pre><label>Compare with <select data-control><option>Frozen metric</option><option>No memory turn</option></select></label>
<b>02　Metric response</b>
<label>Gain <input data-gain type="range" min="-0.6" max=".6" step=".01"><output data-gshow></output></label>
<label>Retention <input data-retention type="range" min="0" max="1" step=".01"><output data-rshow></output></label>
<label>Radius <input data-radius type="range" min=".2" max="1" step=".01"><output data-hshow></output></label>
<b>03　Paper XIV driver</b>
<label>Denominator <select data-b><option value="0">No turn</option><option>4</option><option>8</option><option>16</option><option>32</option><option>64</option></select></label>
<label>Angle · radians <input type="number" step=".1" data-angle></label>
<label>Memory x, y <input type="number" step=".1" data-x><input type="number" step=".1" data-y></label>
<label>Legs <input data-ticks type="number" min="1" max="20"> Steps <select data-steps><option>12</option><option>24</option><option>48</option><option>96</option></select></label>
<label>Final-slot row <input data-row type="number" min="1"></label>
<details><summary>Route · one u,v pair per line</summary><textarea data-route rows="5"></textarea></details>
<button data-apply>Recompute</button></div></div>
<details open><summary>Workshop · Can a tensor change its next journey?</summary><p>Pause after leg 1. The tensor writes a stamp at its arrival. On the next leg the mint arrow follows transport in the changed metric. The dashed control arrow shows components on the same display axes. Try zero gain, then restore the Paper XIV loop and switch the control to No memory turn.</p>
<p>The autonomous phase triples with correction 2 atan(Re(w ū)/b), then memory becomes u + w/4 using the old u. This experiment couples that driver to a separate numerical rule. The selected row’s first two components are projected onto u and divided by the full tensor norm. Gain sets the signed stamp strength. Up to five stamps decay and change the next metric. Heights show log length scale. K is intrinsic Gaussian curvature at the traveller.</p>
<p>Each segment has equal playback time. Coordinates follow a prescribed path on one initially flat square. Metric changes happen at arrivals. The coupling is experimental and frame dependent. Paper XIV’s theorem applies to its driver under the stated assumptions. It does not establish dynamics for the metric.</p></details>`
const fmt = (x: number) => String(+x.toPrecision(5))
export function dynamicUI(editor: (source: string) => void) {
  const { q, open, play, stop, transfer } = lab(
    'dynamicLab',
    'Dynamic geometry · Paper XIV',
    html,
    1270,
  )
  const el = (id: string) => q<HTMLInputElement>('[data-' + id + ']')
  const screen = q<HTMLCanvasElement>('[data-view]'),
    strip = q<HTMLCanvasElement>('[data-strip]')
  const bg = document.createElement('canvas')
  bg.width = screen.width
  bg.height = screen.height
  const ctx = screen.getContext('2d')!,
    back = bg.getContext('2d')!,
    chart = strip.getContext('2d')!
  back.setTransform(2, 0, 0, 2, 0, 0)
  chart.setTransform(2, 0, 0, 2, 0, 0)
  let s = defaults(),
    r: ReturnType<typeof simulate>,
    ref: typeof r,
    time = 0,
    running = false,
    cam = camera(),
    cached = -1,
    view: ReturnType<typeof stage>
  function pause() {
    stop()
    running = false
    el('start').textContent = '▶ Play'
  }
  transfer('Current traveller and control · local components, vectors padded to 3D', () => {
    pause()
    return (
      labTensor(r.read(time).value, 'Traveller') + '\n' + labTensor(ref.read(time).value, 'Control')
    )
  })
  function draw() {
    if (!r) return
    const a = r.read(time),
      b = ref.read(time)
    if (cached !== a.done) {
      view = stage(r, a.done, cam, back)
      cached = a.done
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0)
    ctx.clearRect(0, 0, bg.width, bg.height)
    ctx.drawImage(bg, 0, 0)
    ctx.setTransform(2, 0, 0, 2, 0, 0)
    const offset = (s.row - 1) * s.seed.sizes.at(-1)!
    markers(ctx, view, a, b, offset)
    timeline(chart, r, ref, time)
    el('time').value = String(Math.round(time * 1000))
    el('count').textContent = a.done + ' / ' + s.ticks + ' arrivals'
    const value = a.value.data
    const gap = Math.hypot(...value.map((x, i) => x - b.value.data[i]))
    const last = r.legs[a.done - 1]?.info
    const state = last?.next ?? a.leg.info.state
    const K = gaussian({ ...a.metric.field!, point: a.site.point })
    el('current').textContent = [
      'Rank ' + s.seed.sizes.length + ' · unit ' + s.seed.unit,
      'Row → ' +
        value
          .slice(offset, offset + 2)
          .map(fmt)
          .join('  '),
      '‖T‖ ' + fmt(Math.hypot(...value)) + ' · gap ' + fmt(gap),
      'K ' + fmt(K) + ' · stamps ' + a.metric.stamps!.length,
      'Last strength ' + fmt(last?.strength ?? 0),
      'θ ' + fmt(state.t) + ' · turn ' + fmt(last?.turn ?? 0),
      'w (' + [state.x, state.y].map(fmt).join(', ') + ')',
    ].join('\n')
  }
  function seek(t: number) {
    pause()
    time = Math.max(0, Math.min(s.ticks, t))
    draw()
  }
  function run() {
    if (!r) load(s)
    if (time >= s.ticks) time = 0
    running = true
    el('start').textContent = 'Ⅱ Pause'
    play((dt) => {
      time = Math.min(s.ticks, time + dt * Number(el('rate').value) * 0.74)
      draw()
      if (time >= s.ticks) {
        pause()
        return false
      }
      return true
    })
  }
  const keys = [
    'b',
    'angle',
    'x',
    'y',
    'steps',
    'gain',
    'retention',
    'radius',
    'ticks',
    'row',
  ] as const
  function values() {
    for (const [key, target] of [
      ['gain', 'gshow'],
      ['retention', 'rshow'],
      ['radius', 'hshow'],
    ])
      el(target).textContent = el(key).value
  }
  function load(next: Config, t = 0) {
    pause()
    const run = simulate(next)
    const control = simulate(
      el('control').value === 'No memory turn'
        ? { ...next, b: 0 }
        : { ...next, gain: 0, retention: 1 },
    )
    s = next
    r = run
    ref = control
    time = Math.min(t, s.ticks)
    cached = -1
    el('warning').textContent = ''
    for (const key of keys) el(key).value = String(s[key])
    el('route').value = s.path.join('\n')
    el('row').max = String(s.seed.data.length / s.seed.sizes.at(-1)!)
    el('time').max = String(s.ticks * 1000)
    values()
    draw()
  }
  function attempt(f: () => void) {
    try {
      f()
    } catch (e) {
      pause()
      el('warning').textContent = (e as Error).message + ' Showing the last successful run.'
    }
  }
  function apply() {
    attempt(() => {
      const n = structuredClone(s)
      for (const key of keys) n[key] = el(key).value === '' ? NaN : Number(el(key).value)
      n.path = el('route')
        .value.trim()
        .split('\n')
        .map((row) => row.split(',').map((x) => (x.trim() ? Number(x) : NaN)) as UV)
      load(n, time)
    })
  }
  for (const key of ['gain', 'retention', 'radius']) {
    el(key).oninput = values
    el(key).onchange = apply
  }
  el('control').onchange = apply
  el('b').onchange = apply
  el('apply').onclick = apply
  el('reset').onclick = () => {
    el('control').value = 'Frozen metric'
    load(defaults())
    run()
  }
  el('eight').onclick = () => {
    load({
      ...defaults(),
      ticks: 16,
      path: Array.from(
        { length: 8 },
        (_, i) => [0.54 * Math.sin((i * Math.PI) / 4), 0.32 * Math.sin((i * Math.PI) / 2)] as UV,
      ),
    })
    run()
  }
  el('sheet').onclick = () => {
    load({
      ...defaults(),
      seed: { sizes: [2, 2], dual: [false, true], unit: 'Pa', data: [1, 0.4, -0.2, -0.7] },
    })
    run()
  }
  el('start').onclick = () => (running ? pause() : run())
  el('prev').onclick = () => seek(Math.ceil(time) - 1)
  el('next').onclick = () => seek(Math.floor(time) + 1)
  el('time').oninput = () => seek(+el('time').value / 1000)
  strip.onclick = (e) => {
    const box = strip.getBoundingClientRect()
    seek((s.ticks * (((e.clientX - box.left) / box.width) * 1020 - 22)) / 976)
  }
  el('fit').onclick = () => {
    cam = camera()
    cached = -1
    draw()
  }
  screen.onwheel = (e) => {
    e.preventDefault()
    cam.zoom = Math.max(0.4, Math.min(4, cam.zoom * Math.exp(-0.001 * e.deltaY)))
    cached = -1
    draw()
  }
  screen.onpointerdown = (e) => {
    if (e.button === 0) screen.setPointerCapture(e.pointerId)
  }
  screen.onpointermove = (e) => {
    if (screen.hasPointerCapture(e.pointerId)) {
      cam.yaw += e.movementX * 0.01
      cam.tilt += e.movementY * 0.01
      cached = -1
      draw()
    }
  }
  function save(file: string, src: string) {
    const a = document.createElement('a')
    a.download = file
    a.href = URL.createObjectURL(new Blob([src], { type: 'text/plain' }))
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 3000)
  }
  el('save').onclick = () => save('dynamic.tsr', r.source)
  el('csv').onclick = () => save('dynamic.csv', csv(r))
  el('editor').onclick = () => {
    pause()
    editor(r.source)
  }
  studioFile.register(
    'dynamicGeometry',
    () => structuredClone(s),
    (raw) => {
      programCheck(raw)
      return () => load(structuredClone(raw))
    },
    defaults,
  )
  function programCheck(n: Config) {
    simulate(n)
  }
  document.getElementById('bench')!.addEventListener('dynamic-workshop', () => {
    open()
    el('reset').click()
  })
  document.getElementById('bench')!.addEventListener('dynamic-seed', (e) => {
    open()
    attempt(() => {
      load({ ...defaults(), seed: dynamicSeed((e as CustomEvent<Tensor>).detail) })
      run()
    })
  })
  load(s)
}
