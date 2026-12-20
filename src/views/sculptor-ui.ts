import { lab, type Insert } from './lab-kit.ts'
import type { atlasUI } from './atlas-ui.ts'
import { studioFile } from '../project/archive.ts'
import { inlineEditor } from './inline-code.ts'
import {
  home,
  styles,
  presets,
  net,
  newSculpt,
  inspectSurface,
  pull,
  surfaceOBJ,
  sampleCSV,
  type Sculpt,
} from '../geometry/sculptor.ts'
import { renderSurface, display, W, H } from './sculptor-plot.ts'
import { names } from '../geometry/atlas.ts'
import { comparison, drawComparison } from './surface-map.ts'

const html = `<div class="controls">
${presets.map((name, i) => '<button data-preset="' + i + '">' + name + '</button>').join('')}
<button data-invert>Invert</button><button data-undo>Undo</button><button data-redo>Redo</button><button data-fit>Reset view</button>
<select data-style aria-label="Color by">${styles.map((x) => '<option>' + x + '</option>').join('')}</select></div>
<div class="seamGrid"><div>
<div class="controls"><button data-pull>Pull</button><button data-probe>Probe</button><button data-orbit>Orbit</button>
<label><input type="checkbox" data-grid> Grid</label><label><input type="checkbox" data-axes> Normal & principal directions</label></div>
<canvas data-scene width="860" height="560" aria-label="Sculpted polynomial patch"></canvas>
<div class="surfaceLegend"></div><small data-key></small>
<small>Pull up or down on the surface. Drag the background or Shift-drag to orbit. Wheel to zoom. Click to probe. The outer rim stays flat for stitching.</small>
<div class="controls"><button data-inline>Edit here</button><button data-open>TensorScript</button><button data-insert>Insert sheets</button><button data-script>Save .tsr</button><button data-obj>Mesh .obj</button><button data-csv>Samples .csv</button></div>
</div><div class="seamSide">
<b>01　Sculpt</b>
<label>Radius <input data-radius type="range" min=".15" max="1" step=".05"><output data-r></output></label>
<label>Color range <input data-contrast type="range" min=".25" max="40" step=".25"><output data-c></output></label>
<label>u <input data-u type="range" min="-1" max="1" step=".01"></label><label>v <input data-v type="range" min="-1" max="1" step=".01"></label>
<b>02　Curvature at the probe</b><pre data-report></pre>
<small>White normal points upward. Gold and violet mark maximum and minimum principal curvature directions when distinct. K uses the intrinsic metric. det S uses the embedding.</small>
<b>03　Atlas patch</b>
<div class="controls"><select aria-label="Atlas tile" data-tile>${[...names].map((x) => '<option>' + x + '</option>').join('')}</select><button data-load>Load shape</button><button data-send>Apply to atlas</button></div>
<small>Apply switches this tile to its induced metric. Restore paint in the atlas to recover its previous metric. An unsculpted tile loads as a flat square.</small>
<div role="alert" data-warning></div>
</div></div>
${comparison}
<details><summary>Control net · 25 coefficients</summary><div class="shapeNet"></div>
<small>Rows increase in v, columns in u. These are Bernstein coefficients under a fixed boundary envelope. Changes are limited to ±3.</small></details>
<details open><summary>Experiment · Turn a hill into a well</summary><p>Choose Dome and note the values of H and K. Invert the patch. Mean curvature changes sign while Gaussian curvature stays fixed. Try Saddle and pull at the center until the principal curvatures agree in sign. Compare the intrinsic and extrinsic readings as you move.</p></details>`
const fmt = (v: number) => String(+v.toPrecision(6))
export function sculptorUI(
  insert: Insert,
  openGeometry: (source: string) => void,
  atlas: ReturnType<typeof atlasUI>,
  selected: () => number[] | undefined,
) {
  const { root, q, open } = lab('sculptorLab', 'Geometric surface sculptor', html, 1220)
  const el = (key: string) => q<HTMLInputElement>('[data-' + key + ']')
  const scene = q<HTMLCanvasElement>('[data-scene]'),
    style = q<HTMLSelectElement>('[data-style]')
  let s = newSculpt(),
    info = inspectSurface(s),
    image: ReturnType<typeof renderSurface>,
    mode = 'pull'
  const undo: Sculpt[] = [],
    redo: Sculpt[] = []
  const cells = s.h.map((_, i) => {
    const input = document.createElement('input')
    input.type = 'number'
    input.step = '.05'
    input.min = '-3'
    input.max = '3'
    input.setAttribute('aria-label', 'Coefficient ' + (i + 1))
    input.onchange = () => {
      const h = s.h.slice()
      h[i] = input.valueAsNumber
      attempt(() => apply({ ...s, h }))
    }
    q('.shapeNet').append(input)
    return input
  })
  const compare = drawComparison(root, selected, () => s)
  function paint(fast = false) {
    info = inspectSurface(s)
    image = renderSurface(s, fast ? 32 : 68)
    display(scene, s, image)
    compare.overlay(scene)
    const m = info.local
    el('report').textContent =
      '(u,v)  ' +
      s.uv.map(fmt).join('  ') +
      '\nHeight  ' +
      fmt(m.z) +
      '   Area × ' +
      fmt(m.w) +
      '\nK       ' +
      fmt(info.K) +
      '\nH       ' +
      fmt(m.H) +
      '\nκ₁      ' +
      fmt(m.high) +
      '\nκ₂      ' +
      fmt(m.low) +
      '\ndet S   ' +
      fmt(m.K) +
      '\n|K − det S|  ' +
      Math.abs(info.K - m.K).toExponential(2) +
      '\ng  [ ' +
      fmt(m.E) +
      '  ' +
      fmt(m.F) +
      ' ]\n   [ ' +
      fmt(m.F) +
      '  ' +
      fmt(m.G) +
      ' ]'
    el('u').value = String(s.uv[0])
    el('v').value = String(s.uv[1])
    el('r').textContent = fmt(s.radius)
    el('c').textContent = fmt(s.contrast)
    el('key').textContent =
      styles[s.style] +
      (s.style === 3
        ? ' · blue ×1 to teal above ×1'
        : ' · coral negative · blue zero · teal positive') +
      (s.style < 2 ? ' · soft scale ±' + s.contrast : '')
    if (!fast) {
      cells.forEach((input, i) => (input.value = String(+s.h[i].toPrecision(7))))
      compare.refresh()
    }
  }
  function refresh() {
    style.selectedIndex = s.style
    el('radius').value = String(s.radius)
    el('contrast').value = String(s.contrast)
    el('contrast').disabled = s.style > 1
    el('grid').checked = s.grid
    el('axes').checked = s.axes
    el('undo').disabled = !undo.length
    el('redo').disabled = !redo.length
    paint()
  }
  function remember(previous: Sculpt) {
    undo.push(previous)
    if (undo.length > 40) undo.shift()
    redo.length = 0
  }
  function apply(next: Sculpt) {
    inspectSurface(next)
    remember(structuredClone(s))
    s = next
    refresh()
  }
  function attempt(fn: () => void) {
    el('warning').textContent = ''
    try {
      fn()
    } catch (e) {
      el('warning').textContent = (e as Error).message
      refresh()
    }
  }
  for (const b of root.querySelectorAll<HTMLButtonElement>('[data-preset]'))
    b.onclick = () => apply({ ...s, h: net(Number(b.dataset.preset)), uv: [0, 0], ...home })
  el('invert').onclick = () => apply({ ...s, h: s.h.map((x) => -x) })
  el('undo').onclick = () => {
    if (undo.length) {
      redo.push(s)
      s = undo.pop()!
      refresh()
    }
  }
  el('redo').onclick = () => {
    if (redo.length) {
      undo.push(s)
      s = redo.pop()!
      refresh()
    }
  }
  el('fit').onclick = () => {
    Object.assign(s, home)
    refresh()
  }
  style.onchange = () => {
    s.style = style.selectedIndex
    refresh()
  }
  for (const k of ['grid', 'axes'] as const)
    el(k).onchange = () => {
      s[k] = el(k).checked
      paint()
    }
  for (const k of ['radius', 'contrast'] as const)
    el(k).oninput = () => {
      s[k] = +el(k).value
      paint()
    }
  for (const [i, k] of ['u', 'v'].entries())
    el(k).oninput = () => {
      s.uv[i] = +el(k).value
      paint()
    }
  function choose(key: string) {
    mode = key
    for (const t of ['pull', 'probe', 'orbit']) el(t).classList.toggle('on', key === t)
  }
  for (const k of ['pull', 'probe', 'orbit']) el(k).onclick = () => choose(k)
  const mouse = (e: PointerEvent) => {
    const b = scene.getBoundingClientRect()
    return { x: ((e.clientX - b.left) * W) / b.width, y: ((e.clientY - b.top) * H) / b.height }
  }
  let drag: { id: number; start: Sculpt; x: number; y: number; kind: string } | undefined
  scene.onpointerdown = (e) => {
    if (!e.isPrimary || e.button !== 0) return
    const { x, y } = mouse(e),
      point = image.pick(x, y),
      kind = e.shiftKey || !point ? 'orbit' : mode
    drag = { id: e.pointerId, start: structuredClone(s), x, y, kind }
    if (point && kind !== 'orbit') s.uv = point
    scene.setPointerCapture(e.pointerId)
    paint()
  }
  scene.onpointermove = (e) => {
    if (drag?.id !== e.pointerId) return
    const { x, y } = mouse(e),
      { start, kind } = drag
    if (kind === 'orbit') {
      s.yaw = start.yaw + (x - drag.x) * 0.009
      s.tilt = Math.max(-1.57, Math.min(1.57, start.tilt + (y - drag.y) * 0.008))
    } else if (kind === 'pull') s.h = pull(start.h, s.uv, s.radius, (drag.y - y) / (201 * s.zoom))
    else s.uv = image.pick(x, y) ?? s.uv
    paint(true)
  }
  scene.onlostpointercapture = (e) => {
    if (drag?.id !== e.pointerId) return
    if (drag.kind === 'pull' && s.h.some((x, i) => x !== drag!.start.h[i])) remember(drag.start)
    drag = undefined
    refresh()
  }
  scene.onwheel = (e) => {
    e.preventDefault()
    s.zoom = Math.max(0.35, Math.min(3, s.zoom * Math.exp(-e.deltaY * 0.001)))
    paint()
  }
  function load(id: string) {
    const a = atlas.read()
    if (!names.slice(0, a.tiles.length).includes(id))
      throw Error('Add patch ' + id + ' in the atlas first.')
    el('tile').value = id
    apply({ ...s, h: a.shapes?.[id] ?? net(3), uv: [0, 0], ...home })
  }
  el('load').onclick = () => attempt(() => load(el('tile').value))
  el('send').onclick = () =>
    attempt(() => {
      atlas.write(el('tile').value, s.h)
      atlas.open()
    })
  el('open').onclick = () => openGeometry(info.source)
  el('insert').onclick = () =>
    attempt(() => {
      q('[role=status]').textContent = insert(info.schematic)
    })
  function save(ext: string, content: string) {
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([content], { type: 'text/plain' }))
    a.download = 'surface.' + ext
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 4000)
  }
  el('script').onclick = () => save('tsr', info.source)
  el('obj').onclick = () => save('obj', surfaceOBJ(s))
  el('csv').onclick = () => save('csv', sampleCSV(s))
  inlineEditor(
    root,
    'sculptor',
    () => info.source,
    () => {},
  )
  studioFile.register(
    'surfaceSculptor',
    () => structuredClone(s),
    (raw) => {
      inspectSurface(raw)
      return () => {
        undo.length = redo.length = 0
        s = structuredClone(raw)
        refresh()
      }
    },
    newSculpt,
  )
  const bench = document.getElementById('bench')!
  bench.addEventListener('sculptor-workshop', () => {
    apply(newSculpt())
    open()
  })
  bench.addEventListener('edit-shape', (e) => {
    attempt(() => load((e as CustomEvent).detail))
    open()
  })
  compare.panel.addEventListener('toggle', () => paint())
  compare.panel.addEventListener('input', () => paint())
  compare.panel.querySelector('button')!.addEventListener('click', () => paint())
  choose('pull')
  refresh()
  return Object.assign(
    (map: number[]) => {
      open()
      compare.show(map)
      paint()
      compare.panel.scrollIntoView({ block: 'nearest' })
    },
    { shape: () => s.h.slice() },
  )
}
