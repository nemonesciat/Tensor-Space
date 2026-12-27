import { graphComplex } from './cohomology-bridge.ts'
import { balanceSheet } from './feynman-sheet.ts'
import { lab, type Insert } from './lab-kit.ts'
import { atlas } from '../tensorscript/feynman-atlas.ts'
import {
  particles,
  analyze,
  graphSource,
  readGraph,
  gammaTrace,
  vacuumShift,
  type Graph,
  type Particle,
} from '../tensorscript/feynman.ts'
import { camera, drawing, displacement, ink } from './feynman-plot.ts'
import { tabs, readout } from './feynman-readout.ts'

const html = `<style>
#qedLab [hidden]{display:none!important}
#qedLab .qAtlas{display:flex;gap:7px;overflow:auto;padding-bottom:5px}
#qedLab .qAtlas button{flex:0 0 139px;padding:3px;font-size:12px}
#qedLab svg{width:100%;display:block;border-radius:7px}
#qedLab .qAtlas svg{height:65px;margin-bottom:4px}
#qedLab .qGrid{display:grid;grid-template-columns:minmax(0,1.65fr) minmax(355px,1fr);gap:14px}
#qedLab .experiment{container-type:inline-size}
@container(max-width:800px){#qedLab .qGrid{grid-template-columns:minmax(0,1fr)}}
#qedLab .qGrid>div{min-width:0}
#qedLab .qInfo{border:1px solid #28425a;padding:12px;border-radius:9px;max-height:520px;overflow:auto}
#qedLab [data-board]{touch-action:none;cursor:crosshair;border:1px solid #28425a;margin:8px 0}
#qedLab [aria-pressed=true]{border-color:#5edacb;color:#84f8ea;background:#163942}
#qedLab [data-line]{display:block;text-align:left;width:100%;font:13px monospace}
#qedLab pre{white-space:pre-wrap;overflow-wrap:anywhere;font:14px/1.6 monospace}
#qedLab textarea{width:100%;height:165px}
#qedLab summary{cursor:pointer;color:#80dfd4}
#qedLab [data-info]{margin-top:10px}
#qedLab input{max-width:145px}
</style>
<div class="controls"><strong>QED atlas</strong><button data-blank>New drawing</button><button data-undo>Undo</button><button data-load>Open .qed</button><input hidden type="file" data-file accept=".qed"><button data-save>Save .qed</button><button data-svg>SVG</button><button data-json>Report</button><button data-c1>Loop cohomology →</button><button data-bench>Balance → schematic</button></div>
<div class="qAtlas" data-gallery></div>
<div class="qGrid"><div>
<div class="controls"><button data-space>3D geometry</button><button data-minus>−</button><button data-plus>+</button><button data-reset>Reset view</button><strong data-summary></strong></div>
<svg viewBox="0 0 800 460" xmlns="http://www.w3.org/2000/svg" data-board aria-label="Editable Feynman diagram"></svg>
<div class="controls"><select aria-label="Drawing tool" data-tool><option value="move">Select / move</option><option value="vertex">+ Interaction</option><option value="leg">+ External leg</option><option value="line">Connect points</option></select>
<select aria-label="Particle" data-particle>${particles.map((p) => '<option>' + p + '</option>').join('')}</select>
<button data-reverse>Reverse</button><button data-remove>Delete</button></div>
<p data-hint></p>
<div class="controls"><label data-slider><span data-caption></span><input type="range" data-value min="-350" max="350"></label><button data-arc>+ Radiative loop</button></div>
<p>${particles.map((p) => '<span style="color:' + ink[p] + '">' + p + '</span>').join('　')}</p>
</div>
<div class="qInfo"><div class="controls">${tabs.map((t) => '<button data-tab="' + t + '">' + t + '</button>').join('')}</div><div data-info></div>
<div data-trace hidden><p data-bubble hidden>Bubble numerator before the propagator factors, with fermion momenta a and b</p><pre data-expanded hidden>tr[γ^μ (γ·a + m) γ^ν (γ·b + m)] = 4(a^μ b^ν + b^μ a^ν + η^μν(m² − a·b))</pre><label>4D γ trace · labels<input data-labels value="μ ν ρ σ"></label><pre data-result></pre></div>
<div data-numeric hidden><h3>Vacuum polarization</h3>Spacelike · subtracted at zero · α ≈ 1/137.036<label>Q²/m²<input type="number" min="0" max="1000000" data-ratio value="1"></label><pre data-shift></pre></div>
</div></div>
<details><summary>TensorScript · edit diagram source</summary><textarea data-code aria-label="QED source" spellcheck="false"></textarea><div class="controls"><button data-apply>Apply source</button><button data-revert>Revert</button><small>Coordinates x y z · lines from to bend · one-based points · exports use applied drawing</small></div></details>`

export function feynmanUI(insert: Insert, send: (s: string) => void) {
  const { root, q, open } = lab('qedLab', 'Feynman diagrams · QED', html, 1170)
  const el = (s: string) => q('[data-' + s + ']')
  const board = root.querySelector<SVGSVGElement>('[data-board]')!
  const status = q('[role=status]'),
    code = q<HTMLTextAreaElement>('[data-code]')
  const history: Graph[] = []
  let g = structuredClone(atlas[2].graph),
    cam = camera(),
    point = -1,
    edge = -1,
    first = -1,
    tab = tabs[0]
  const tool = el('tool'),
    particle = el('particle'),
    slider = el('value')
  const dirty = () => code.value !== graphSource(g)
  function blocked() {
    if (!dirty()) return false
    status.textContent = 'Apply or revert your source draft first.'
    return true
  }
  function draw() {
    const r = analyze(g),
      d = r.qed
    board.innerHTML = drawing(g, cam, point, edge, tab === 'Topology' ? d?.routing.chords : [])
    el('summary').textContent =
      r.loops + ' loop' + (r.loops === 1 ? '' : 's') + (d ? ' · e^' + d.coupling : ' · draft')
    el('info').innerHTML = readout(g, r, tab, edge, point)
    el('numeric').hidden = !(d?.polarization && tab === 'Algebra')
    el('trace').hidden = tab !== 'Tensor'
    el('bubble').hidden = el('expanded').hidden = !d?.polarization
    el('c1').disabled = !d
    el('bench').disabled = !d
    el('bench').textContent =
      Math.max(r.vertices.length, r.legs.length - 1 + r.loops) > 12
        ? 'Counts → schematic'
        : 'Balance → schematic'
    el('space').textContent = cam.space ? '2D diagram' : '3D geometry'
    el('undo').disabled = !history.length
    el('reverse').disabled = edge < 0
    el('remove').disabled = edge < 0 && point < 0
    el('arc').hidden = g.edges[edge]?.type !== 'fermion'
    el('slider').hidden = edge < 0 && point < 0
    const val = g.edges[edge]?.bend ?? g.points[point]?.z ?? 0
    slider.value = String(val)
    el('caption').textContent = (edge >= 0 ? 'Bend ' : 'Depth ') + val
    if (edge >= 0) particle.value = g.edges[edge].type
    el('hint').textContent =
      tool.value === 'line'
        ? first < 0
          ? 'Choose start point, then end point.'
          : 'Choose end point from ' + (first + 1) + '.'
        : tool.value !== 'move'
          ? 'Click the drawing to add points.'
          : (cam.space ? 'Drag background to orbit. ' : '') +
            'Drag points · select a line to edit · wheel to zoom.'
    root
      .querySelectorAll<HTMLButtonElement>('[data-tab]')
      .forEach((b) => b.setAttribute('aria-pressed', String(tab === b.dataset.tab)))
  }
  function sync() {
    code.value = graphSource(g)
    status.textContent = ''
    draw()
  }
  function remember() {
    history.push(structuredClone(g))
    if (history.length > 64) history.shift()
  }
  function clear() {
    first = edge = point = -1
    tool.value = 'move'
  }
  function load(next: Graph) {
    remember()
    clear()
    g = structuredClone(next)
    cam = camera()
    sync()
  }
  function selectEdge(i: number) {
    clear()
    edge = i
    draw()
  }
  function room(points: number, edges: number) {
    if (g.points.length + points <= 64 && g.edges.length + edges <= 96) return true
    status.textContent = 'Limit of 64 points and 96 lines.'
    return false
  }
  el('gallery').innerHTML = atlas
    .map(
      ({ name, graph }, i) =>
        '<button data-example="' +
        i +
        '"><svg viewBox="0 0 800 460">' +
        drawing(graph, camera(), -1, -1, [], true) +
        '</svg>' +
        name +
        '</button>',
    )
    .join('')
  root.addEventListener('click', (ev) => {
    const b = (ev.target as Element).closest('button')?.dataset
    if (!b) return
    if (b.tab) {
      tab = b.tab
      draw()
    }
    if (b.example && !blocked()) load(atlas[+b.example].graph)
    if (b.line) selectEdge(+b.line)
  })
  el('blank').onclick = () => {
    if (!blocked()) load({ points: [], edges: [] })
  }
  el('undo').onclick = () => {
    if (!blocked() && history.length) {
      clear()
      g = history.pop()!
      sync()
    }
  }
  el('space').onclick = () => {
    cam = camera(!cam.space)
    draw()
  }
  el('reset').onclick = () => {
    cam = camera(cam.space)
    draw()
  }
  function zoom(k: number) {
    cam.zoom = Math.min(6, Math.max(0.1, cam.zoom * k))
    draw()
  }
  el('minus').onclick = () => zoom(0.8)
  el('plus').onclick = () => zoom(1.25)
  board.onwheel = (ev) => {
    ev.preventDefault()
    zoom(ev.deltaY > 0 ? 0.9 : 1 / 0.9)
  }
  tool.onchange = () => {
    point = edge = first = -1
    draw()
  }
  particle.onchange = () => {
    if (edge < 0) return
    if (blocked()) return draw()
    remember()
    g.edges[edge].type = particle.value as Particle
    sync()
  }
  el('reverse').onclick = () => {
    if (blocked()) return
    remember()
    const e = g.edges[edge]
    ;[e.a, e.b] = [e.b, e.a]
    e.bend *= -1
    sync()
  }
  el('remove').onclick = () => {
    if (blocked()) return
    remember()
    if (edge >= 0) g.edges.splice(edge, 1)
    else {
      g.points.splice(point, 1)
      g.edges = g.edges.filter((e) => e.a !== point && e.b !== point)
      for (const e of g.edges) {
        if (e.a > point) e.a--
        if (e.b > point) e.b--
      }
    }
    clear()
    sync()
  }
  slider.onpointerdown = () => {
    if (!blocked()) remember()
  }
  slider.onkeydown = () => {
    if (!blocked()) remember()
  }
  slider.oninput = () => {
    if (blocked()) return
    if (edge >= 0) g.edges[edge].bend = +slider.value
    else g.points[point].z = +slider.value
    sync()
  }
  el('arc').onclick = () => {
    if (blocked() || !room(2, 3)) return
    remember()
    const { a, b, bend } = g.edges[edge],
      p = g.points[a],
      q = g.points[b],
      u = g.points.length
    for (const t of [0.25, 0.75])
      g.points.push({
        leg: false,
        x: Math.round(p.x + (q.x - p.x) * t),
        y: Math.round(p.y + (q.y - p.y) * t),
        z: Math.round(p.z + (q.z - p.z) * t),
      })
    g.edges.splice(
      edge,
      1,
      { a, b: u, bend: 0, type: 'fermion' },
      { a: u, b: u + 1, bend: bend * 0.4, type: 'fermion' },
      { a: u + 1, b, bend: 0, type: 'fermion' },
      { a: u, b: u + 1, bend: bend > 0 ? 100 : -100, type: 'photon' },
    )
    edge += 3
    sync()
  }
  function xy(e: PointerEvent) {
    return new DOMPoint(e.clientX, e.clientY).matrixTransform(board.getScreenCTM()!.inverse())
  }
  const clip = (v: number) => Math.round(Math.max(-5000, Math.min(5000, v)))
  board.onpointerdown = (ev) => {
    if (ev.button !== 0 || blocked() || board.hasPointerCapture(ev.pointerId)) return
    const at = xy(ev),
      target = (ev.target as Element).closest<SVGGElement>('g')?.dataset
    const i = Number(target?.point ?? -1)
    if (tool.value === 'line') {
      if (i < 0 || i === first) return
      if (first < 0) {
        first = point = i
        draw()
        return
      }
      if (!room(0, 1)) return
      remember()
      g.edges.push({ a: first, b: i, type: particle.value as Particle, bend: 0 })
      first = point = -1
      edge = -1
      sync()
      return
    }
    if (tool.value !== 'move') {
      if (!room(1, 0)) return
      remember()
      const [x, y, z] = displacement(cam, at.x - 400, at.y - 230)
      g.points.push({ x: clip(x + 400), y: clip(y + 230), z: clip(z), leg: tool.value === 'leg' })
      point = g.points.length - 1
      sync()
      return
    }
    if (target?.edge) return selectEdge(+target.edge)
    edge = -1
    point = i
    draw()
    if (i < 0 && !cam.space) return
    const p = { ...g.points[i] },
      start = { ...cam }
    let moved = false
    board.setPointerCapture(ev.pointerId)
    board.onpointermove = (e) => {
      if (e.pointerId !== ev.pointerId) return
      const pos = xy(e),
        u = pos.x - at.x,
        v = pos.y - at.y
      if (i < 0) {
        cam.yaw = start.yaw + u * 0.009
        cam.pitch = start.pitch + v * 0.009
        draw()
        return
      }
      if (!moved) remember()
      moved = true
      const [x, y, z] = displacement(start, u, v)
      g.points[i] = { leg: p.leg, x: clip(p.x + x), y: clip(p.y + y), z: clip(p.z + z) }
      sync()
    }
    board.onlostpointercapture = () => {
      board.onpointermove = null
    }
  }
  el('apply').onclick = () => {
    try {
      load(readGraph(code.value))
    } catch (e) {
      status.textContent = String(e)
    }
  }
  el('revert').onclick = sync
  const file = q<HTMLInputElement>('[data-file]')
  el('load').onclick = () => {
    if (!blocked()) file.click()
  }
  file.onchange = async () => {
    const f = file.files?.[0]
    file.value = ''
    if (!f) return
    try {
      if (f.size > 32768) throw Error('File exceeds 32 KiB.')
      const next = readGraph(await f.text())
      if (!blocked()) load(next)
    } catch (e) {
      status.textContent = String(e)
    }
  }
  function download(ext: string, data: string) {
    const a = document.createElement('a')
    a.download = 'diagram.' + ext
    a.href = URL.createObjectURL(
      new Blob([data], { type: ext === 'svg' ? 'image/svg+xml' : 'text/plain' }),
    )
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 1000)
  }
  el('save').onclick = () => download('qed', graphSource(g))
  el('json').onclick = () =>
    download('json', JSON.stringify({ source: graphSource(g), ...analyze(g) }, null, 2))
  el('svg').onclick = () => download('svg', board.outerHTML)
  el('c1').onclick = () => {
    if (!blocked())
      try {
        send(graphComplex(g))
      } catch (e) {
        status.textContent = String(e)
      }
  }
  el('bench').onclick = () => {
    if (!blocked()) status.textContent = insert(balanceSheet(g))
  }
  function trace() {
    try {
      el('result').textContent = gammaTrace(el('labels').value.trim().split(/\s+/).filter(Boolean))
    } catch (e) {
      el('result').textContent = String(e)
    }
  }
  function shift() {
    const value = el('ratio').value,
      r = value === '' ? NaN : Number(value)
    try {
      const s = vacuumShift(r)
      el('shift').textContent =
        'Δα = ' +
        s.toPrecision(7) +
        '\nSimpson |256 − 128| = ' +
        Math.abs(s - vacuumShift(r, 128)).toExponential(2)
    } catch (e) {
      el('shift').textContent = String(e)
    }
  }
  el('labels').oninput = trace
  el('ratio').oninput = shift
  trace()
  shift()
  sync()
  return open
}
