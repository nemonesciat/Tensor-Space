import { studioFile, text } from '../project/archive.ts'
import { travel, type relief } from '../tensorscript/fields/relief.ts'
import { tidalView } from './tides-ui.ts'
import { geometry, type Result } from '../tensorscript/fields/geometry.ts'
import { slotName } from '../tensorscript/fields/slots.ts'
import { geodesic, parallelLoop, type MetricField } from '../tensorscript/fields/manifold.ts'
import { geometryExamples } from '../tensorscript/experiments.ts'
import { geometrySheet } from '../schematic/typed.ts'
import { lab, type Insert } from './lab-kit.ts'
import {
  globeRadius,
  homeCamera,
  zoomAt,
  drawPath,
  numberText as fmt,
  type Path,
} from './manifold-plot.ts'

const titles: Record<keyof typeof geometryExamples, string> = {
  'typed-slots': 'Typed slots · oblique projection',
  'metric-round': 'Unit sphere',
  'metric-calculus': 'Sphere · height and Laplacian',
  'metric-polar': 'Flat plane · polar',
  'metric-hyperbolic': 'Hyperbolic half-plane',
  'metric-product': 'Sphere × line',
  mobius: 'Möbius · return map',
  stitched: 'Stitched charts · seam',
  'metric-overlap': 'Polar ↔ Cartesian',
  'metric-mixed': 'Mixed tides · changing axes',
  'metric-isotropic': 'Ricci · isotropic expansion',
  'metric-schwarzschild': 'Schwarzschild · exterior',
}
const html = `<div class="controls"><select aria-label="Geometry examples" data-ex></select>
<button class="prep">Run · Ctrl Enter</button><button data-open>Open .tsr</button><input hidden type="file" accept=".tsr,.txt">
<button data-focus aria-pressed="false">Plot only</button><button data-editor aria-pressed="false">Editor only</button>
<label class="geoSplit">Plot limit <select data-cap><option value="380px">380 px</option><option value="520px" selected>520 px</option><option value="800px">800 px</option><option value="100%">Fit width</option></select></label><button data-sculpt>Metric sculptor</button><button data-save>Save source</button><button data-report>Export sample</button></div>
<div class="geoCols"><div>
<textarea rows="12" aria-label="TensorScript geometry source" spellcheck="false"></textarea>
<div class="score"></div><div class="controls" data-nodes></div>
<div data-inspect><strong data-type></strong><div data-deps></div><div data-grid></div><output data-value></output>
<div class="controls"><button class="send">Insert typed snapshot</button><button data-line>Show definition</button></div></div>
</div><div data-lab>
<div class="controls"><select aria-label="Metric" data-field></select><select data-mode aria-label="Path type"><option>Geodesic</option><option>Transport around loop</option><option>Tidal cloud</option></select><select data-view aria-label="Path projection"></select></div>
<div class="controls"><label class="geoSplit">Plot width <input type="range" data-width min="38" max="68" value="54"></label>
</div><div data-path><div class="controls">
<button data-pan aria-pressed="false">Pan</button>
<button data-minus aria-label="Zoom out">−</button><span data-scale>100%</span><button data-plus aria-label="Zoom in">+</button>
<button data-follow aria-pressed="false">Follow point</button><button data-fit>Reset view</button></div>
<canvas tabindex="0" title="Drag to orbit the globe or pan a chart. Shift-drag to pan. Wheel or +/− to zoom. Home resets." width="1040" height="580" aria-label="Path and projected directions"></canvas>
<div class="legend">● path &nbsp; <span>↗ velocity</span> &nbsp; <b>↗ parallel vector</b> &nbsp; · unit arrows in view</div>
</div><div data-tides hidden></div><div class="controls"><button data-play>Play</button><input type="range" class="grow" aria-label="Path sample" min="0" max="96" value="0"><button data-end>End</button></div>
<pre data-point></pre>
<div class="geoParams"><label>Velocity<input data-v></label><label>Parallel vector<input data-w></label><label><span data-dur>Interval</span><input data-time type="number" step="any"></label><button data-trace>Trace path</button></div>
<div data-warning></div>
</div></div>
<details><summary>Reading this experiment</summary>
<p>Edit the point and metric in the middle and last groups of metric(…). Run to rebuild the graph. The selected tensor follows the path. Select any node to inspect its components or return to its definition. The source file records starting data. Export sample records the active point and numerical graph.</p>
<p>Drag the globe to rotate. The globe assumes unit spherical coordinates. The orbit view plots r against azimuth in a plane. Use coordinate pairs for general metrics. Faded segments mark the back of the globe or the remaining path. The pale arrow shows the initial parallel vector. Arrow lengths are for visibility.</p>
<p>Loop transport follows a circle in the first two chart coordinates. Compare the returning vector with its initial value. The geodesic integrator uses 96 fixed RK4 steps. Monitor changes in squared metric lengths. Stay in a regular chart. The Schwarzschild example assumes r &gt; 2 and 0 &lt; theta &lt; π. Calculations are numerical samples.</p></details>`
function save(name: string, text: string) {
  const link = document.createElement('a')
  link.href = URL.createObjectURL(new Blob([text], { type: 'text/plain' }))
  link.download = name
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 3000)
}

export function manifoldUI(insert: Insert) {
  const { q, open, play, stop } = lab('metricLab', 'Manifold laboratory · TensorScript', html, 1110)
  const src = q<HTMLTextAreaElement>('textarea'),
    ex = q<HTMLSelectElement>('[data-ex]'),
    metric = q<HTMLSelectElement>('[data-field]'),
    view = q<HTMLSelectElement>('[data-view]'),
    mode = q<HTMLSelectElement>('[data-mode]')
  const input = (key: string) => q<HTMLInputElement>('[' + key + ']')
  const slider = q<HTMLInputElement>('[aria-label="Path sample"]'),
    canvas = q<HTMLCanvasElement>('canvas'),
    status = q<HTMLElement>('[role=status]')
  const tides = tidalView(q('[data-tides]'), insert)
  const v = input('data-v'),
    w = input('data-w'),
    duration = input('data-time')
  let graph: ReturnType<typeof geometry>,
    node: Result,
    field: MetricField,
    path: Path = [],
    camera = homeCamera(),
    pan = false,
    yaw = 0.65,
    tilt = 0.38,
    selected = '',
    running = false,
    source = ''
  const launches = new Map<string, string>()
  const drafts = new Map<string, string>()
  for (const [key, title] of Object.entries(titles)) ex.add(new Option(title, key))
  ex.add(new Option('Weyl · radial free fall', 'fall'))
  ex.add(new Option('My source', 'custom'))
  function pause() {
    stop()
    running = false
    q('[data-play]').textContent = 'Play'
  }
  function clear() {
    pause()
    if (q('[data-editor]').disabled) {
      q('[data-editor]').disabled = false
      editorOnly(false)
    }
    focusPlot(false)
    tides.clear()
    path = []
    q('[data-inspect]').hidden = true
    q('[data-focus]').disabled = true
    q('[data-lab]').hidden = true
    q('[data-report]').disabled = true
    q('[data-nodes]').replaceChildren()
    status.textContent = ''
  }
  function inspect() {
    node = graph.nodes.find((x) => x.name === selected) ?? graph.nodes.at(-1)!
    selected = node.name
    q('[data-inspect]').hidden = false
    q('[data-report]').disabled = false
    const nodes = q('[data-nodes]')
    if (nodes.childElementCount === 0)
      for (const x of graph.nodes) {
        const btn = document.createElement('button')
        btn.textContent = x.name
        btn.title = x.op + '(' + x.inputs.join(', ') + ')'
        btn.onclick = () => {
          selected = x.name
          inspect()
        }
        nodes.append(btn)
      }
    for (const btn of nodes.querySelectorAll('button')) {
      btn.classList.toggle('on', btn.textContent === selected)
      btn.classList.toggle('upstream', node.inputs.includes(btn.textContent!))
    }
    const connection = ['connection', 'transformConnection'].includes(node.op)
    q('[data-type]').textContent =
      node.name +
      '  ·  ' +
      (connection ? 'connection coefficients' : node.slots.map(slotName).join(' ⊗ ') || 'scalar') +
      '  ·  unit ' +
      node.unit
    q('[data-deps]').textContent =
      'Line ' +
      node.line +
      '  ·  ' +
      node.op +
      (node.inputs.length ? '  ←  ' + node.inputs.join(', ') : '') +
      '  ·  max |entry| ' +
      fmt(Math.max(...node.data.map(Math.abs)))
    const grid = q('[data-grid]'),
      sizes = node.slots.map((s) => s.frame.coordinates.length),
      columns = sizes.at(-1) ?? 1
    grid.style.gridTemplateColumns = 'repeat(' + columns + ',minmax(0,1fr))'
    const peak = Math.max(1e-12, ...node.data.map(Math.abs))
    function label(i: number) {
      const indices = Array<string>(sizes.length)
      for (let j = sizes.length - 1; j >= 0; j--) {
        indices[j] = node.slots[j].frame.coordinates[i % sizes[j]]
        i = Math.floor(i / sizes[j])
      }
      return node.name + '[' + indices.join(', ') + ']'
    }
    const read = (i: number) => (q('[data-value]').textContent = label(i) + ' = ' + node.data[i])
    const strongest = node.data.reduce(
      (k, x, i) => (Math.abs(x) > Math.abs(node.data[k]) ? i : k),
      0,
    )
    read(strongest)
    const count = Math.min(node.data.length, 256)
    grid.replaceChildren()
    for (let i = 0; i < count; i++) {
      const b = document.createElement('button'),
        x = node.data[i]
      b.textContent = fmt(x)
      b.title = label(i)
      b.style.background =
        'rgba(' +
        (x < 0 ? '211,101,52' : '26,164,147') +
        ',' +
        (0.08 + (0.74 * Math.abs(x)) / peak) +
        ')'
      b.onpointerenter = b.onfocus = b.onclick = () => read(i)
      grid.append(b)
    }
    if (node.data.length > count) q('[data-deps]').textContent += ' · first 256 shown'
    q('.send').disabled = connection || sizes.length < 2
  }
  function paint() {
    if (!path.length) return
    try {
      const i = Number(slider.value),
        x = path[i]
      refresh()
      graph = geometry(source, { metric: metric.value, point: x.point })
      q('[data-warning]').textContent = ''
      inspect()
      const delta = x.vector.map((a, j) => a - path[0].vector[j])
      const list = (a: number[]) => a.map(fmt).join(', ')
      q('[data-point]').textContent =
        's = ' +
        fmt(x.s) +
        '    ' +
        field.frame.coordinates.join(' · ') +
        '\nPoint  ' +
        list(x.point) +
        '\nVector ' +
        list(x.vector) +
        '\nΔ g(w,w)  ' +
        fmt(x.parallel2 - path[0].parallel2) +
        (mode.selectedIndex === 1
          ? '\nVector change  ' + list(delta)
          : '    Δ g(v,v)  ' + fmt(x.speed2 - path[0].speed2))
    } catch (e) {
      pause()
      q('[data-nodes]').replaceChildren()
      q('[data-point]').textContent = 'No valid sample.'
      q('[data-inspect]').hidden = true
      q('[data-report]').disabled = true
      q('[data-warning]').textContent = (e as Error).message
    }
  }
  function trace() {
    pause()
    tides.clear()
    path = []
    slider.value = '0'
    q('[data-warning]').textContent = ''
    try {
      graph = geometry(source)
      inspect()
      const parse = (s: string) => s.split(',').map((a) => (a.trim() ? Number(a) : NaN))
      if (!duration.value) throw Error('Supply an interval or radius.')
      const cloud = mode.selectedIndex === 2
      q('[data-path]').hidden = cloud
      view.hidden = cloud
      const initial = parse(v.value)
      const samples =
        mode.selectedIndex === 1
          ? parallelLoop(field, parse(w.value), +duration.value, 96)
          : geodesic(field, initial, parse(w.value), +duration.value, cloud ? 192 : 96)
      if (cloud) tides.start(field, initial, +duration.value)
      path = cloud ? samples.filter((_, i) => i % 2 === 0) : samples
      paint()
    } catch (e) {
      canvas.getContext('2d')!.clearRect(-520, -290, 1560, 870)
      q('[data-point]').textContent = 'Showing the starting sample.'
      q('[data-warning]').textContent = (e as Error).message
    }
  }
  function setup() {
    path = []
    field = graph.nodes.find((x) => x.name === metric.value)!.field!
    const coords = field.frame.coordinates,
      n = coords.length
    view.replaceChildren()
    const round =
        String(coords) === 'theta,phi' && field.formulas.join(',') === '1,0,0,sin(theta)^2',
      orbit = String(coords) === 'r,theta,phi,t'
    if (round) view.add(new Option('Unit globe', 'sphere'))
    if (orbit) view.add(new Option('Orbit · r, phi', 'orbit'))
    coords.forEach((a, i) =>
      coords
        .slice(i + 1)
        .forEach((b, j) => view.add(new Option(a + ' × ' + b, i + ',' + (i + j + 1)))),
    )
    reset()
    v.value = orbit
      ? '0,0,0.096225,1.41421356'
      : Array.from({ length: n }, (_, i) => (i === 1 ? 0.85 : 0)).join(',')
    w.value = Array.from({ length: n }, (_, i) => Number(i === 0)).join(',')
    mode.options[2].disabled = n !== 4
    const cloud =
      n === 4 &&
      (launches.has(ex.value) || ['fall', 'metric-mixed', 'metric-isotropic'].includes(ex.value))
    mode.selectedIndex = cloud ? 2 : 0
    if (cloud)
      v.value =
        launches.get(ex.value) ?? (ex.value === 'fall' ? '0,0,0,' + Math.sqrt(1.5) : '0,0,0,1')
    lastMode = -1
    modeChange()
  }
  let lastMode = -1
  function modeChange() {
    const previous = lastMode
    lastMode = mode.selectedIndex
    if ((previous === 2 && lastMode === 0) || (previous === 0 && lastMode === 2)) {
      trace()
      return
    }
    v.disabled = mode.selectedIndex === 1
    q('[data-dur]').textContent = mode.selectedIndex === 1 ? 'Radius' : 'Interval'
    duration.value = field.heights
      ? '0.25'
      : mode.selectedIndex !== 1 && launches.has(ex.value)
        ? String(travel)
        : mode.selectedIndex !== 1 &&
            ['fall', 'metric-mixed', 'metric-isotropic'].includes(ex.value)
          ? ex.value === 'fall'
            ? '11'
            : '1'
          : mode.selectedIndex === 1
            ? '0.2'
            : view.value === 'orbit'
              ? '60'
              : view.value === 'sphere'
                ? '7.5'
                : '2'
    trace()
  }
  function run() {
    clear()
    try {
      source = src.value
      graph = geometry(source)
      const first =
        graph.nodes.find((x) => x.op === 'laplaceBeltrami') ??
        graph.nodes.find((x) => x.name === 'R') ??
        graph.nodes.find((x) => x.name === 'M') ??
        graph.nodes.at(-1)!
      selected = first.name
      metric.replaceChildren()
      for (const x of graph.nodes)
        if (x.field) metric.add(new Option(x.name + ' · ' + x.field.frame.name, x.name))
      q('.score').textContent =
        'Numerical · ' +
        graph.frames
          .map(
            (f) =>
              f.name + '(' + f.coordinates.join(',') + ') ' + (f.orientation === 1 ? '+' : '−'),
          )
          .join(' · ')
      inspect()
      const fixedPath = graph.nodes.some(
        (x) =>
          x.op === 'holonomy' || x.op === 'transport' || x.op === 'along' || x.op === 'vertex3',
      )
      q('[data-editor]').disabled = fixedPath
      if (fixedPath) {
        editorOnly(true)
        q('[data-editor]').textContent = 'Path in source'
        q('.score').textContent +=
          ' · Fixed path. Use the originating laboratory for interactive edits.'
      } else if (metric.options.length) {
        q('[data-focus]').disabled = false
        q('[data-lab]').hidden = false
        setup()
      }
    } catch (e) {
      q('.score').textContent = (e as Error).message
    }
  }
  function load(key: string, raw?: string) {
    ex.value = key
    src.value =
      raw ??
      drafts.get(key) ??
      geometryExamples[
        (key === 'fall' ? 'metric-schwarzschild' : key) as keyof typeof geometryExamples
      ] ??
      ''
    drafts.set(key, src.value)
    run()
  }
  studioFile.register(
    'manifold',
    () => src.value,
    (raw) => {
      text(raw)
      return () => {
        pause()
        drafts.clear()
        ex.value = 'custom'
        src.value = raw
        src.dispatchEvent(new Event('input'))
      }
    },
  )
  src.oninput = () => {
    drafts.set(ex.value, src.value)
    clear()
    q('.score').textContent = 'Run to update the numerical graph.'
  }
  src.onkeydown = (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault()
      run()
    }
  }
  q('.prep').onclick = run
  q('[data-save]').onclick = () => save('geometry.tsr', src.value)
  q('[data-report]').onclick = () =>
    save(
      'geometry-sample.json',
      JSON.stringify(
        {
          evidence: 'numerical sample',
          source,
          metric: metric.value,
          sample: path[+slider.value],
          tidal: tides.report(),
          graph,
        },
        null,
        2,
      ),
    )
  q('.send').onclick = () => {
    try {
      status.textContent = insert(geometrySheet(node))
    } catch (e) {
      status.textContent = (e as Error).message
    }
  }
  q('[data-line]').onclick = () => {
    pause()
    const lines = src.value.split('\n'),
      i = node.line - 1,
      start = lines.slice(0, i).reduce((a, x) => a + x.length + 1, 0)
    src.focus()
    src.setSelectionRange(start, start + lines[i].length)
  }
  const file = q<HTMLInputElement>('[type=file]')
  q('[data-open]').onclick = () => file.click()
  file.onchange = async () => {
    const f = file.files?.[0]
    file.value = ''
    if (!f) return
    if (f.size > 32000) {
      status.textContent = 'Choose a source file under 32 KB.'
      return
    }
    load('custom', await f.text())
  }
  ex.onchange = () => load(ex.value)
  metric.onchange = () => {
    graph = geometry(source)
    setup()
  }
  mode.onchange = modeChange
  q('[data-trace]').onclick = trace
  for (const el of [v, w, duration])
    el.oninput = () => {
      pause()
      tides.clear()
      path = []
      q('[data-warning]').textContent = 'Previous sample shown. Trace path to apply these inputs.'
      q('[data-report]').disabled = true
      q('.send').disabled = true
      q('[data-nodes]').replaceChildren()
      q('[data-inspect]').hidden = true
    }
  view.onchange = reset
  slider.oninput = () => {
    pause()
    paint()
  }
  q('[data-end]').onclick = () => {
    pause()
    slider.value = slider.max
    paint()
  }
  q('[data-play]').onclick = () => {
    if (running || !path.length) return pause()
    running = true
    q('[data-play]').textContent = 'Pause'
    let t = +slider.value >= 96 ? 0 : +slider.value
    play((dt) => {
      t = Math.min(96, t + dt / 80)
      if (Math.floor(t) !== +slider.value) {
        slider.value = String(Math.floor(t))
        paint()
      }
      if (t >= 96) pause()
      return running
    })
  }
  let x = 0,
    y = 0
  const cols = q<HTMLElement>('.geoCols')
  const cap = q<HTMLSelectElement>('[data-cap]')
  cap.onchange = () => cols.style.setProperty('--plot-cap', cap.value)
  function editorOnly(value: boolean) {
    cols.classList.toggle('editorOnly', value)
    q('[data-editor]').textContent = value ? 'Show plot' : 'Editor only'
    q('[data-editor]').setAttribute('aria-pressed', String(value))
    if (value) focusPlot(false)
  }
  q('[data-editor]').onclick = () => editorOnly(!cols.classList.contains('editorOnly'))
  const width = input('data-width')
  width.oninput = () => cols.style.setProperty('--plot-width', width.value + '%')
  function focusPlot(value: boolean) {
    if (value) editorOnly(false)
    cols.classList.toggle('plotOnly', value)
    q('[data-focus]').textContent = value ? 'Show editor' : 'Plot only'
    q('[data-focus]').setAttribute('aria-pressed', String(value))
  }
  q('[data-focus]').onclick = () => focusPlot(!cols.classList.contains('plotOnly'))
  function refresh() {
    q('[data-scale]').textContent = Math.round(camera.zoom * 100) + '%'
    q('[data-follow]').setAttribute('aria-pressed', String(camera.follow))
    q('[data-pan]').hidden = view.value !== 'sphere'
    q('[data-pan]').setAttribute('aria-pressed', String(pan))
    if (mode.selectedIndex === 2) {
      if (path.length) tides.paint(+slider.value)
      return
    }
    if (path.length) drawPath(canvas, path, +slider.value, view.value, yaw, tilt, camera)
  }
  function reset() {
    camera = homeCamera()
    yaw = 0.65
    tilt = 0.38
    pan = false
    refresh()
  }
  function zoom(factor: number, x = 0, y = 0) {
    camera = zoomAt(camera, factor, x, y)
    refresh()
  }
  q('[data-fit]').onclick = reset
  q('[data-plus]').onclick = () => zoom(1.25)
  q('[data-minus]').onclick = () => zoom(0.8)
  q('[data-pan]').onclick = () => {
    pan = !pan
    refresh()
  }
  q('[data-follow]').onclick = () => {
    camera = { ...camera, x: 0, y: 0, follow: !camera.follow }
    refresh()
  }
  canvas.onkeydown = (e) => {
    if (e.key === 'Home') reset()
    else if (e.key === '+' || e.key === '=') zoom(1.25)
    else if (e.key === '-') zoom(0.8)
    else return
    e.preventDefault()
  }
  canvas.addEventListener(
    'wheel',
    (e) => {
      if (e.ctrlKey || e.metaKey || !path.length) return
      e.preventDefault()
      const r = canvas.getBoundingClientRect()
      zoom(
        Math.exp(-Math.sign(e.deltaY) * 0.12),
        ((e.clientX - r.left) / r.width - 0.5) * 520,
        ((e.clientY - r.top) / r.height - 0.5) * 290,
      )
    },
    { passive: false },
  )
  canvas.onpointerdown = (e) => {
    if (!e.isPrimary || e.button !== 0) return
    canvas.setPointerCapture(e.pointerId)
    x = e.clientX
    y = e.clientY
  }
  canvas.onpointermove = (e) => {
    if (!canvas.hasPointerCapture(e.pointerId) || !path.length) return
    const dx = ((e.clientX - x) * 520) / canvas.clientWidth,
      dy = ((e.clientY - y) * 290) / canvas.clientHeight
    x = e.clientX
    y = e.clientY
    if (view.value === 'sphere' && !pan && !e.shiftKey) {
      if (camera.follow) {
        const [theta, phi] = path[+slider.value].point
        yaw = phi
        tilt = Math.PI / 2 - theta
        camera.follow = false
      }
      yaw -= dx / (globeRadius * camera.zoom)
      tilt += dy / (globeRadius * camera.zoom)
    } else {
      camera.x += dx
      camera.y += dy
    }
    refresh()
  }
  new ResizeObserver(() => {
    const scale = Math.min(6, Math.max(2, Math.ceil((canvas.clientWidth * devicePixelRatio) / 520)))
    if (canvas.clientWidth && canvas.width !== 520 * scale) {
      canvas.width = 520 * scale
      canvas.height = 290 * scale
      refresh()
    }
  }).observe(canvas)
  document.getElementById('bench')!.addEventListener('tidal-lesson', (event) => {
    editorOnly(false)
    load((event as CustomEvent<string>).detail)
    open()
  })
  q('[data-sculpt]').onclick = () =>
    document
      .getElementById('bench')!
      .dispatchEvent(new CustomEvent('metric-sculpt', { detail: -1 }))
  document.getElementById('bench')!.addEventListener('sculpted-field', (event) => {
    const { source, velocity } = (event as CustomEvent<ReturnType<typeof relief>>).detail
    const id = 'relief-' + (launches.size + 1)
    launches.set(id, velocity.join(','))
    ex.add(new Option('Sculpted metric ' + launches.size, id))
    editorOnly(false)
    load(id, source)
    open()
  })
  load('metric-round')
  let assemblies = 0
  return (raw?: string, assembly = false) => {
    focusPlot(false)
    if (raw) {
      editorOnly(false)
      if (assembly) {
        const id = 'assembly-' + ++assemblies
        ex.add(new Option('Lab calculation ' + assemblies, id))
        load(id, raw)
      } else load('custom', raw)
    }
    open()
  }
}
