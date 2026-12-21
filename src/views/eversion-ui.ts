import { localUI, localInset } from './local-ui.ts'
import type { Crossing } from '../tensorscript/fields/intersections.ts'
import { lab } from './lab-kit.ts'
import { eversionPlot } from './eversion-plot.ts'
import { topologyPlan, eversionStage, eversionProbe } from '../tensorscript/fields/eversion.ts'

const initial =
  'topology InsideOut\nsurface = eversion(0)\npoint = probe(15,22)\nv = tangent(1,0.5)'
const fmt = (x: number) => (Math.abs(x) < 1e-9 ? '0' : String(+x.toPrecision(5)))
export function eversionUI() {
  const { q, open, stop, play } = lab(
    'eversionLab',
    'Topology · Eversion and intersections',
    `
 <div class="controls"><button data-play class="prep">▶ Play</button><button data-start>Sphere</button><button data-mid>Halfway</button><button data-end>Inside out</button><select data-speed aria-label="Playback duration"><option value="20">20 s</option><option value="60">60 s</option><option value="10">10 s</option></select><strong data-phase></strong></div>
 <input style="width:100%;margin:14px 0" data-time type="range" aria-label="Eversion time" min="0" max="1" step=".001">
 <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,430px),1fr));gap:20px">
 <section style="min-width:0"><div class="controls"><button data-fit>Reset view</button><label><input data-curves type="checkbox" checked>Crossings</label><label><input type="checkbox" data-grid checked>Grid</label><label><input type="checkbox" data-bands>Cutaway</label><label><input type="checkbox" data-fixed>Fixed scale</label></div>
 <canvas data-globe aria-label="Immersed sphere with material vector and normal" style="width:100%;height:auto;aspect-ratio:4/3;touch-action:none;background:radial-gradient(ellipse,#19324a,#060d18);cursor:grab;border-radius:12px"></canvas>
 <div class="controls"><span style="color:#4ce4d9">● Original outside</span><span style="color:#fa927a">● Inside</span><span style="color:#ffdc70">↗ Normal</span><span style="color:#cfa7ff">↗ Vector</span></div>
 <small>Drag to orbit · wheel to zoom · click a sheet to track it. Unit directions and the probe stay visible through folds.</small>
 <div class="controls"><button data-switch disabled>Switch sheet</button><span data-gap></span></div><small>Gold curves show intersections through all layers. Click one to pause and inspect a sheet. Playback follows that material point.</small><p><strong>Four preimages · one crossing</strong></p>
 <div class="controls"><button data-cross>1 · 90°</button><button data-cross>2 · −90°</button><button data-cross>3 · 0°</button><button data-cross>4 · 180°</button></div>
 <p>Each button jumps to the same position at halfway. Compare the tangent vectors and normals. Cutaway hides latitude strips for inspection.</p>
 </section>
 <section style="min-width:0">
 <div data-inset>${localInset}</div><strong>01　Material point · degrees</strong>
 <div data-params></div>
 <pre data-position style="white-space:pre-wrap"></pre>
 <strong>02　Induced metric · Gram matrix</strong>
 <div data-metric></div><pre data-area style="white-space:pre-wrap"></pre>
 <strong>03　Pushed vector and dyad · w ⊗ w</strong>
 <pre data-vector style="white-space:pre-wrap"></pre><div data-dyad></div>
 <small>Teal is positive, coral is negative. The vector follows the surface differential. The dyad records its direction up to sign.</small>
 <div class="controls"><button data-run class="prep">Run TensorScript</button><button data-save>Save .tsr</button><button data-reset>Restore</button></div>
 <textarea data-code aria-label="Topology TensorScript" spellcheck="false" style="width:100%;box-sizing:border-box;height:115px;font:13px/1.55 Consolas,monospace"></textarea>
 <p data-note role="status"></p></section></div>
 <details><summary>Why can the sphere pass through itself?</summary><p>Separate material points can occupy the same position. What matters locally is whether two independent tangent directions stay independent. We estimate the east and north derivatives by centered differences in the unit sphere frame. Their Gram determinant equals squared area stretch. One positive sample cannot certify the complete path.</p><p>Bednorz &amp; Bednorz · Analytic sphere eversion using ruled surfaces · arXiv 1711.10466 · n = 2. The fixed scale shows size changes. Auto-fit rescales the view only.</p></details>`,
    1250,
  )
  const input = (k: string) => q<HTMLInputElement>('[data-' + k + ']'),
    canvas = q<HTMLCanvasElement>('[data-globe]'),
    code = q<HTMLTextAreaElement>('[data-code]'),
    note = q('[data-note]'),
    time = input('time'),
    button = q('[data-play]')
  let model = topologyPlan(initial),
    plot: ReturnType<typeof eversionPlot> | undefined,
    running = false,
    draft = false
  let pair: Crossing | undefined,
    second = false
  function selectSheet() {
    if (!pair || draft) return
    pause()
    Object.assign(model, second ? pair.second : pair.first)
    refresh(true)
  }
  q('[data-switch]').onclick = () => {
    second = !second
    selectSheet()
  }
  const local = localUI(q<HTMLElement>('[data-inset]'), (t, lon, lat) => {
    if (draft) throw Error('Run or restore the topology draft first.')
    pause()
    Object.assign(model, { time: t, lon, lat })
    pair = undefined
    refresh()
  })
  const adjust: (() => void)[] = []
  function pause() {
    stop()
    running = false
    button.textContent = '▶ Play'
  }
  function slider(key: 'lon' | 'lat' | 'a' | 'b', title: string, max: number, step: number) {
    const label = document.createElement('label'),
      s = document.createElement('input'),
      out = document.createElement('output')
    label.style.cssText = 'display:grid;grid-template-columns:95px 1fr 65px;gap:10px;margin:9px 0'
    s.type = 'range'
    s.max = String(max)
    s.min = String(-max)
    s.step = String(step)
    s.style.width = '100%'
    label.append(title, s, out)
    q('[data-params]').append(label)
    adjust.push(() => {
      s.value = String(model[key])
      out.textContent = fmt(model[key])
      s.disabled = draft
    })
    s.oninput = () => {
      model[key] = +s.value
      refresh()
    }
  }
  slider('lon', 'Longitude', 180, 0.1)
  slider('lat', 'Latitude', 89.9, 0.1)
  slider('a', 'East', 10, 0.05)
  slider('b', 'North', 10, 0.05)
  function matrix(key: string, n: number) {
    const target = q('[data-' + key + ']')
    target.style.cssText =
      'display:grid;gap:3px;margin:8px 0;grid-template-columns:repeat(' + n + ',1fr)'
    const cells = Array.from({ length: n * n }, () => {
      const el = document.createElement('div')
      el.style.cssText = 'text-align:center;padding:6px 0;border-radius:4px;font:13px monospace'
      target.append(el)
      return el
    })
    return (xs: number[]) => {
      const max = Math.max(1, ...xs.map(Math.abs))
      xs.forEach((x, i) => {
        cells[i].textContent = fmt(x)
        cells[i].style.background =
          'rgba(' +
          (x >= 0 ? '30,190,168' : '243,113,80') +
          ',' +
          (0.06 + (0.56 * Math.abs(x)) / max) +
          ')'
      })
    }
  }
  const metric = matrix('metric', 2),
    dyad = matrix('dyad', 3)
  const row = (xs: number[]) => '(' + xs.map(fmt).join(', ') + ')'
  function refresh(follow = false) {
    plot ??= eversionPlot(canvas)
    const { lon, lat, a, b } = model,
      stage = eversionStage(model.time),
      p = eversionProbe(stage, lon, lat, a, b)
    plot.draw({ ...p, stage }, input('curves').checked)
    local(model.time, lon, lat, follow)
    if (pair) {
      const current = second ? pair.second : pair.first
      if (current.lon !== lon || current.lat !== lat) pair = undefined
    }
    q('[data-switch]').disabled = !pair || draft
    q('[data-gap]').textContent = pair
      ? 'Sheet ' + (second ? 'B' : 'A') + ' · gap ' + pair.gap.toExponential(2)
      : ''
    time.value = String(model.time)
    time.disabled = draft
    adjust.forEach((f) => f())
    q('[data-phase]').textContent = fmt(model.time * 100) + '% · ' + stage.phase
    q('[data-position]').textContent =
      'X ' + row(p.point) + '\nn ' + row(p.normal) + '   X · n = ' + fmt(p.alignment)
    metric(p.metric)
    dyad(p.dyad)
    q('[data-area]').textContent = 'det g = ' + fmt(p.det) + '   ·   area × ' + fmt(p.area)
    q('[data-vector]').textContent = 'w ' + row(p.vector) + '   ‖w‖² = ' + fmt(p.norm2)
    if (!draft)
      code.value =
        'topology ' +
        model.name +
        '\nsurface = eversion(' +
        model.time +
        ')\npoint = probe(' +
        lon +
        ',' +
        lat +
        ')\nv = tangent(' +
        a +
        ',' +
        b +
        ')'
  }
  function jump(t: number) {
    if (draft) return
    pause()
    pair = undefined
    model.time = t
    refresh(true)
  }
  time.oninput = () => jump(+time.value)
  q('[data-start]').onclick = () => jump(0)
  q('[data-mid]').onclick = () => jump(0.5)
  q('[data-end]').onclick = () => jump(1)
  canvas
    .closest('section')!
    .querySelectorAll<HTMLButtonElement>('[data-cross]')
    .forEach(
      (b, i) =>
        (b.onclick = () => {
          if (draft) return
          model.lon = [90, -90, 0, 180][i]
          model.lat = (i < 2 ? 1 : -1) * 24.469800520702194
          jump(0.5)
        }),
    )
  button.onclick = () => {
    if (draft) return
    if (running) {
      pause()
      return
    }
    if (model.time >= 1) model.time = 0
    let t = model.time
    pair = undefined
    running = true
    button.textContent = 'Pause'
    play((dt) => {
      t = Math.min(1, t + dt / Number(q<HTMLSelectElement>('[data-speed]').value))
      model.time = Math.round(t * 1000) / 1000
      refresh()
      if (t >= 1) {
        pause()
        return false
      }
      return true
    })
  }
  function run(text: string) {
    pause()
    try {
      model = topologyPlan(text)
      pair = undefined
      draft = false
      note.textContent = ''
      refresh()
    } catch (e) {
      note.textContent = String(e)
    }
  }
  code.oninput = () => {
    pause()
    draft = true
    time.disabled = true
    adjust.forEach((f) => f())
    note.textContent = 'Draft · run to update the displayed state or restore to start over.'
  }
  code.onkeydown = (e) => {
    if (e.ctrlKey && e.key === 'Enter') run(code.value)
  }
  q('[data-run]').onclick = () => run(code.value)
  q('[data-reset]').onclick = () => run(initial)
  q('[data-save]').onclick = () => {
    const link = document.createElement('a')
    link.download = 'eversion.tsr'
    link.href = URL.createObjectURL(new Blob([code.value], { type: 'text/plain' }))
    link.click()
    setTimeout(() => URL.revokeObjectURL(link.href), 1000)
  }
  for (const key of ['fixed', 'bands', 'grid', 'curves'])
    input(key).onchange = () => {
      if (plot) {
        plot.view.fit = !input('fixed').checked
        plot.view.bands = input('bands').checked
        plot.view.grid = input('grid').checked
        refresh()
      }
    }
  q('[data-fit]').onclick = () => {
    if (plot) {
      Object.assign(plot.view, { yaw: -0.6, pitch: 0.34, zoom: 1 })
      refresh()
    }
  }
  let drag: number[] | undefined
  canvas.onpointerdown = (e) => {
    if (!plot) return
    drag = [e.clientX, e.clientY, plot.view.yaw, plot.view.pitch]
    canvas.setPointerCapture(e.pointerId)
  }
  canvas.onpointermove = (e) => {
    if (!drag || !plot) return
    plot.view.yaw = drag[2] - (e.clientX - drag[0]) * 0.009
    plot.view.pitch = drag[3] + (e.clientY - drag[1]) * 0.009
    refresh()
  }
  canvas.onpointercancel = () => {
    drag = undefined
  }
  canvas.onpointerup = (e) => {
    if (drag && !draft && Math.hypot(e.clientX - drag[0], e.clientY - drag[1]) < 4) {
      pair = plot?.crossing(e)
      second = false
      if (pair) {
        selectSheet()
        drag = undefined
        return
      }
      const p = plot?.hit(e)
      if (p) {
        Object.assign(model, p)
        refresh(true)
      }
    }
    drag = undefined
  }
  canvas.onwheel = (e) => {
    if (plot) {
      e.preventDefault()
      plot.view.zoom = Math.max(0.4, Math.min(5, plot.view.zoom * Math.exp(-e.deltaY * 0.001)))
      refresh()
    }
  }
  document.getElementById('bench')!.addEventListener('intersection-workshop', () => {
    open()
    if (!draft) {
      input('curves').checked = true
      model.lon = 90
      model.lat = 24.469800520702194
      jump(0.5)
    }
  })
  document.getElementById('bench')!.addEventListener('eversion-workshop', (e) => {
    open()
    if (e instanceof CustomEvent && typeof e.detail === 'string') run(e.detail)
    else refresh()
  })
  document.getElementById('labMenu')!.addEventListener('change', () => {
    if (!document.getElementById('eversionLab')!.hidden && !plot) refresh()
  })
}
