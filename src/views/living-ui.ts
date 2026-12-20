import { animateNetwork, type Animation } from '../geometry/living.ts'
import type { Diagram, Comparison } from '../geometry/diagram-environment.ts'
import { names } from '../geometry/atlas.ts'
import { camera, mesh, scene, overlay } from './living-plot.ts'

export const livePanel = `<div data-live hidden>
<div class="controls"><button data-back>← Edit patches</button><select data-surface aria-label="Animated metric"></select><button data-twist>Twisted sheet</button>
<label>Fold <input type="range" data-fold min="-75" max="75" value="28"></label><button data-home>Fit view</button><button data-drive>Drive metric</button><button data-export>Probe .tsr</button></div>
<div class="liveStage"><canvas data-screen width="2040" height="1080" aria-label="Orbiting atlas and transported tensors"></canvas>
<div><b data-title></b><pre data-sample></pre><output data-final></output><small data-note></small></div></div>
<div class="controls"><button data-play>▶ Play</button><button data-start>Restart</button><label>Speed <select data-speed><option>0.5</option><option selected>1</option><option>2</option></select></label><label><input type="checkbox" data-loop checked> Loop</label><input aria-label="Network progress" data-clock type="range" min="0" max="10000" value="0"><output data-stage></output></div>
<div class="controls"><label>Inspect <select data-edge></select></label><label><input type="checkbox" data-follow checked> Follow stage</label><button data-prev>← Sample</button><button data-next>Sample →</button><label>Component <input data-entry type="number" min="1" value="1"></label><output data-reading></output></div>
<small>Drag to orbit · wheel to zoom · click a wire to inspect. Each stage delivers inputs before the next layer runs. Gold marks the selected route. Arrows show normalized tangent components. Sheet markers show up to 16 entries in row order. Coral is negative. Dashed gold edges with matching numbers are identified across a cut.</small>
<div role="alert" data-issue></div></div>`
const fmt = (n: number) => String(+n.toPrecision(6))
export function livingUI(
  q: <T extends HTMLElement>(selector: string) => T,
  play: (f: (dt: number) => boolean) => void,
  stop: () => void,
  save: (name: string, code: string) => void,
  twist: () => void,
) {
  const el = (key: string) => q<HTMLInputElement>('[data-' + key + ']')
  const menu = (key: string) => q<HTMLSelectElement>('[data-' + key + ']')
  const canvas = q<HTMLCanvasElement>('[data-screen]'),
    bg = document.createElement('canvas')
  bg.width = canvas.width
  bg.height = canvas.height
  const ctx = canvas.getContext('2d')!,
    base = bg.getContext('2d')!
  base.setTransform(2, 0, 0, 2, 0, 0)
  let a: Animation,
    m: ReturnType<typeof mesh>,
    view: ReturnType<typeof scene>,
    cam = camera(),
    time = 0,
    selected = 0,
    running = false
  const wire = () => a.wires[selected]
  function pause() {
    stop()
    running = false
    el('play').textContent = '▶ Play'
  }
  function close() {
    pause()
    el('live').hidden = true
    q('.geometryPair').hidden = false
  }
  function draw() {
    ctx.setTransform(1, 0, 0, 1, 0, 0)
    ctx.clearRect(0, 0, canvas.width, canvas.height)
    ctx.drawImage(bg, 0, 0)
    ctx.setTransform(2, 0, 0, 2, 0, 0)
    const stage = Math.min(a.depth - 1, Math.floor(time * a.depth))
    if (el('follow').checked && wire() && wire().stage !== stage) {
      const next = a.wires.findIndex((w) => w.stage === stage)
      if (next >= 0) {
        selected = next
        menu('edge').selectedIndex = next
        view = scene(a, m, cam, base, wire().e.id)
        return draw()
      }
    }
    const w = wire()
    overlay(a, view, ctx, time, w?.e.id ?? '')
    el('clock').value = String(Math.round(time * 10000))
    el('stage').textContent =
      'Stage ' + Math.min(a.depth, 1 + Math.floor(time * a.depth)) + ' / ' + a.depth
    if (!w) {
      el('sample').textContent = 'Add a wire to see transport.'
      el('title').textContent = 'Atlas'
      el('reading').textContent = ''
      return
    }
    const { value, leg, index, part, site, t } = w.sample(time)
    const d = value.data
    const k = Math.min(d.length, Math.max(1, Math.floor(+el('entry').value || 1)))
    el('entry').max = String(d.length)
    if (+el('entry').value > d.length) el('entry').value = String(d.length)
    el('reading').textContent = '[' + k + '] = ' + fmt(d[k]) + ' · unit ' + value.unit
    el('title').textContent = menu('edge').selectedOptions[0].text
    el('sample').textContent = [
      'Patch ' + names[leg.tile] + ' · ' + (t === 0 ? 'ready' : t === 1 ? 'arrived' : 'in transit'),
      '(' + site.point.map(fmt).join(', ') + ')',
      'Leg ' + (part + 1) + ' / ' + w.legs.length + ' · ' + index + ' / ' + a.s.steps,
      'Rank ' + value.slots.length + ' · norm ' + fmt(Math.hypot(...d)),
      ...Array.from({ length: Math.ceil(Math.min(16, d.length) / 2) }, (_, i) =>
        d
          .slice(i * 2, i * 2 + 2)
          .map(fmt)
          .join('   '),
      ),
      d.length > 16 ? '… ' + d.length + ' entries' : '',
    ].join('\n')
  }
  function render() {
    view = scene(a, m, cam, base, wire()?.e.id ?? '')
    draw()
  }
  function reshape() {
    m = mesh(a, cam.fold)
    el('fold').disabled = m.model.loop || !m.model.tree.size
    el('note').textContent =
      (m.model.loop
        ? 'The ribbon shows the edge identification. '
        : 'Folds join a spanning tree of patches. ') +
      'Paint height shows log length scale. Sculpted tiles use graph height. Display folds and relief do not change transport.'
    render()
  }
  function choose(index: number, jump = true) {
    selected = index
    menu('edge').selectedIndex = index
    if (!wire()) return
    if (jump) {
      el('follow').checked = false
      pause()
      time = (wire().stage + 0.25) / a.depth
    }
    el('entry').value = String(
      Math.max(1, Math.min(+el('entry').value, a.c[a.side].values[wire().e.from].data.length)),
    )
    render()
  }
  function setup(s: Diagram, c: Comparison, side: 'left' | 'right', id: string) {
    a = animateNetwork(s, c, side)
    const focus = c[side].values[s.focus]
    el('final').textContent =
      'Result · ' +
      c.nodes[s.focus].name +
      ' · norm ' +
      fmt(Math.hypot(...focus.data)) +
      ' · unit ' +
      focus.unit
    const options = a.wires.map(
      (w) => new Option(c.nodes[w.e.from].name + ' → ' + c.nodes[w.e.to].name, w.e.id),
    )
    menu('edge').replaceChildren(...options)
    selected = Math.max(
      0,
      a.wires.findIndex((w) => w.e.id === id),
    )
    menu('edge').selectedIndex = selected
    for (const key of ['drive', 'prev', 'next', 'export', 'play', 'start', 'clock', 'entry'])
      el(key).disabled = !options.length
    reshape()
  }
  function run() {
    if (!wire()) return
    if (time >= 1) time = 0
    running = true
    el('play').textContent = 'Ⅱ Pause'
    play((dt) => {
      time += (dt * Number(menu('speed').value)) / (a.depth * 3.6)
      if (time >= 1) {
        if (el('loop').checked) time %= 1
        else {
          time = 1
          draw()
          pause()
          return false
        }
      }
      draw()
      return true
    })
  }
  function show(s: Diagram, c: Comparison, id: string, autoplay = false) {
    pause()
    el('issue').textContent = ''
    el('live').hidden = false
    q('.geometryPair').hidden = true
    const sides = (['right', 'left'] as const).filter((k) => s[k] >= 7)
    if (!sides.length) {
      close()
      return
    }
    el('follow').checked = true
    const side = sides.find((k) => s[k] === 7) ?? sides[0]
    menu('surface').replaceChildren(
      ...sides.map((k) => new Option((s[k] === 7 ? 'My atlas' : 'Flat atlas') + ' · ' + k, k)),
    )
    menu('surface').value = side
    time = 0
    try {
      setup(s, c, side, id)
      menu('surface').onchange = () => {
        pause()
        setup(s, c, menu('surface').value as 'left' | 'right', wire()?.e.id ?? '')
      }
      if (autoplay) run()
    } catch (e) {
      close()
      throw e
    }
  }
  el('back').onclick = close
  el('twist').onclick = () => {
    el('entry').value = '2'
    twist()
  }
  el('play').onclick = () => (running ? pause() : run())
  el('start').onclick = () => {
    pause()
    time = 0
    run()
  }
  el('clock').oninput = () => {
    pause()
    time = +el('clock').value / 10000
    draw()
  }
  el('entry').oninput = draw
  el('fold').oninput = () => {
    cam.fold = (+el('fold').value * Math.PI) / 180
    reshape()
  }
  el('home').onclick = () => {
    cam = camera()
    el('fold').value = '28'
    reshape()
  }
  menu('edge').onchange = () => choose(menu('edge').selectedIndex)
  for (const [key, delta] of [
    ['prev', -1],
    ['next', 1],
  ] as const)
    el(key).onclick = () => {
      pause()
      el('follow').checked = false
      const w = wire(),
        n = w.legs.length * (a.s.steps + 1) - 1
      const i = Math.round(w.sample(time).t * n)
      time = (w.stage + Math.min(n, Math.max(0, i + delta)) / n) / a.depth
      draw()
    }
  el('drive').onclick = () => {
    pause()
    const t = wire().sample(time).value
    if (!t.slots.length) {
      el('issue').textContent = 'Choose a tensor wire with at least one slot.'
      return
    }
    document.getElementById('bench')!.dispatchEvent(new CustomEvent('dynamic-seed', { detail: t }))
  }
  el('export').onclick = () => {
    pause()
    try {
      save('probe.tsr', wire().snapshot(time))
      el('issue').textContent = ''
    } catch (e) {
      el('issue').textContent = (e as Error).message
    }
  }
  let drag: { id: number; x: number; y: number; yaw: number; tilt: number } | undefined
  canvas.onpointerdown = (e) => {
    if (e.button !== 0 || !e.isPrimary) return
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, yaw: cam.yaw, tilt: cam.tilt }
    canvas.setPointerCapture(e.pointerId)
  }
  canvas.onpointermove = (e) => {
    if (drag?.id !== e.pointerId) return
    cam.yaw = drag.yaw + (e.clientX - drag.x) * 0.009
    cam.tilt = drag.tilt + (e.clientY - drag.y) * 0.009
    render()
  }
  canvas.onpointerup = (e) => {
    if (drag?.id !== e.pointerId) return
    if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 5) {
      const r = canvas.getBoundingClientRect(),
        x = ((e.clientX - r.left) * 1020) / r.width,
        y = ((e.clientY - r.top) * 540) / r.height
      let best = 16,
        idx = -1
      view.paths.forEach((legs, i) =>
        legs.forEach((path) =>
          path.forEach(([u, v]) => {
            const d = Math.hypot(u - x, v - y)
            if (d < best) {
              best = d
              idx = i
            }
          }),
        ),
      )
      if (idx >= 0) choose(idx)
    }
    drag = undefined
  }
  canvas.onlostpointercapture = () => {
    drag = undefined
  }
  canvas.onwheel = (e) => {
    e.preventDefault()
    cam.zoom = Math.min(5, Math.max(0.35, cam.zoom * Math.exp(-0.001 * e.deltaY)))
    render()
  }
  return {
    show,
    close,
    current: () => {
      pause()
      return wire().sample(time).value
    },
    visible: () => !el('live').hidden,
  }
}
