import { inlineEditor, literalEdits } from './inline-code.ts'
import katex from 'katex'
import { lab, type Insert } from './lab-kit.ts'
import { studioFile } from '../project/archive.ts'
import { startSeams, letters, notation, stitch, type Assembly } from '../geometry/seams.ts'
import { drawSeams } from './seams-plot.ts'
const fmt = (x: number) => String(+x.toPrecision(5))
const html = `
<div class="controls"><button data-add>+ Join strip</button><button data-drop>Remove last</button><button data-home>Fit</button><button data-reset>Reset</button><button data-inline>Edit here</button><button data-open>Open TensorScript</button><button data-insert>Insert schematic</button></div>
<div class="seamGrid"><div>
<canvas width="1800" height="1020" aria-label="Joined strips and local vector and dual components"></canvas>
<div class="controls"><button data-play>▶ Travel</button><button data-prev>← Seam</button><input aria-label="Path distance" type="range" min="0" step=".001" data-time><button data-next>Seam →</button></div>
<small>Drag to orbit · wheel to zoom · click a chart below the strip to edit it. Cyan and violet arrows below plot vector and dual coefficients on a common component scale.</small>
<pre data-current></pre>
</div><div class="seamSide"><b>01　Patch settings</b>
<select aria-label="Edit patch" data-edit></select>
<label>Bend <input type="range" min="-1.5" max="1.5" step=".05" data-bend><output></output></label>
<label>Scale <input type="range" min=".5" max="3" step=".05" data-k><output></output></label>
<label>Shear <input type="range" min="-2" max="2" step=".05" data-b><output></output></label>
<label><input type="checkbox" data-flip> Reverse transverse coordinate</label>
<small data-hint></small>
<b>02　Inputs on A</b>
<label>v <input data-v></label><label>α <input data-a></label><label>T <input data-T></label><button data-apply>Apply components</button>
<small>Comma-separated pairs and a 2 × 2 mixed tensor in row order. Use values from −20 to 20.</small>
<b>03　Compare across a seam</b><pre data-cross></pre>
</div></div>
<div data-warning role="alert"></div>
<div class="controls"><select data-export aria-label="Output format"><option>TensorScript · whole chain</option><option>Schematic · mixed tensor</option><option>Schematic · vector and dual</option><option>LaTeX · Einstein notation</option></select><button data-save>Download</button><button data-inline>Edit here</button><button data-source>Show source</button></div>
<small>Insert schematic uses the chosen schematic or defaults to the mixed tensor. The vector diagram uses the xy plane with an identity z axis. Save Project for the editable assembly.</small>
<div data-math hidden></div><textarea hidden readonly aria-label="Export preview" rows="9"></textarea>
<details><summary>Workshop · What actually changes?</summary>
<p>1. Press Travel. At each gold line the numerical components jump. The white point carries the same vector on the unfolded strip. The violet lines are level sets of α. The coral arrow shows T(v). Arrow lengths in the surface view share a display scale.</p>
<p>2. Select B and reverse its transverse coordinate. Watch the rows for α(v), squared length and trace. Change shear, then bend. Shear changes the chart. Bend changes only the embedding. A is the reference grid.</p>
<p>3. Join another strip. Each right edge meets the next left edge at equal transverse distance. These are intrinsically flat strips with a continuous tangent plane. A visual self-crossing creates no extra join. The metric gap and round-trip error are maximum absolute component differences.</p>
<p>4. Insert the mixed schematic. Edit a typed Jacobian or the initial tensor. Follow the resulting components downstream. The schematic is an independent calculation after insertion.</p></details>`
export function seamsUI(insert: Insert, openGeometry: (src: string) => void) {
  const { q, root, open, play, stop } = lab(
    'seamsLab',
    'Stitched manifolds · Crossing a seam',
    html,
    1190,
  )
  const el = (key: string) => q<HTMLInputElement>('[data-' + key + ']')
  const canvas = q<HTMLCanvasElement>('canvas'),
    edit = q<HTMLSelectElement>('[data-edit]'),
    format = q<HTMLSelectElement>('[data-export]'),
    preview = q<HTMLTextAreaElement>('textarea')
  let s = startSeams(),
    study = stitch(s),
    index = 1,
    running = false
  const pair = (x: number[]) => x.map(fmt).join('  ')
  const mat = (x: number[]) => '[' + pair(x.slice(0, 2)) + ' ]\n    [' + pair(x.slice(2)) + ' ]'
  const out = () => [study.source, study.mixed, study.pair, notation(study)][format.selectedIndex]
  function paint() {
    const active = Math.min(s.patches.length - 1, Math.floor(s.position)),
      p = study.stages[active]
    drawSeams(canvas, s, study, index)
    el('time').value = String(s.position)
    q('[data-current]').textContent = [
      p.n + '   v (' + pair(p.v) + ')   α (' + pair(p.a) + ')',
      'T   ' + mat(p.T),
      'α(v) = ' + fmt(p.read) + '    ‖v‖² = ' + fmt(p.size) + '    tr T = ' + fmt(p.trace),
    ].join('\n')
  }
  function update() {
    study = stitch(s)
    const p = s.patches[index]
    edit.replaceChildren(...s.patches.map((_, i) => new Option('Patch ' + letters[i], String(i))))
    edit.selectedIndex = index
    for (const key of ['k', 'b', 'bend'] as const) {
      const slider = el(key)
      slider.value = String(p[key])
      slider.disabled = !index && key !== 'bend'
      slider.nextElementSibling!.textContent = fmt(p[key])
    }
    el('flip').checked = p.o === -1
    el('flip').disabled = !index
    el('time').max = String(s.patches.length)
    q('[data-add]').disabled = s.patches.length >= 5
    q('[data-drop]').disabled = s.patches.length <= 2
    q('[data-hint]').textContent = index
      ? 'The selected patch sets its own local coordinates.'
      : 'A fixes the original coordinates. Select B or later to change scale, shear or sign.'
    const j = Math.max(index, 1),
      a = study.stages[j - 1],
      b = study.stages[j]
    q('[data-cross]').textContent = [
      a.n + ' → ' + b.n,
      'J   ' + mat(b.J),
      'v   ' + pair(a.v) + ' → ' + pair(b.v),
      'α   ' + pair(a.a) + ' → ' + pair(b.a),
      'metric gap  ' + fmt(b.gap),
      'round trip  ' + fmt(b.error),
    ].join('\n')
    show()
    paint()
  }
  function pause() {
    running = false
    stop()
    q('[data-play]').textContent = '▶ Travel'
  }
  function restore(next: Assembly) {
    pause()
    s = structuredClone(next)
    index = 1
    for (const key of ['v', 'a', 'T'] as const) el(key).value = s[key].join(', ')
    q('[data-warning]').textContent = ''
    update()
  }
  function seek(x: number) {
    const i = Math.min(s.patches.length - 1, Math.floor(x))
    s.position = x
    if (i && i !== index) {
      index = i
      update()
    } else paint()
  }
  q('[data-play]').onclick = () => {
    if (running) {
      pause()
      return
    }
    if (s.position >= s.patches.length) seek(0)
    running = true
    q('[data-play]').textContent = 'Ⅱ Pause'
    play((dt) => {
      seek(Math.min(s.patches.length, s.position + 0.45 * dt))
      if (s.position === s.patches.length) {
        pause()
        return false
      }
      return true
    })
  }
  el('time').oninput = () => {
    pause()
    seek(+el('time').value)
  }
  q('[data-next]').onclick = () => {
    pause()
    seek(Math.min(s.patches.length, Math.floor(s.position) + 1))
  }
  q('[data-prev]').onclick = () => {
    pause()
    seek(Math.max(0, Math.ceil(s.position) - 1))
  }
  edit.onchange = () => {
    pause()
    index = edit.selectedIndex
    update()
  }
  for (const key of ['bend', 'k', 'b'] as const)
    el(key).oninput = () => {
      pause()
      s.patches[index][key] = +el(key).value
      update()
    }
  el('flip').onchange = () => {
    pause()
    s.patches[index].o = el('flip').checked ? -1 : 1
    update()
  }
  q('[data-add]').onclick = () => {
    pause()
    index = s.patches.length
    s.patches.push({ k: 1.5, b: 0.4, o: 1, bend: -0.65 })
    update()
  }
  q('[data-drop]').onclick = () => {
    pause()
    s.patches.pop()
    s.position = Math.min(s.position, s.patches.length)
    index = s.patches.length - 1
    update()
  }
  q('[data-apply]').onclick = () => {
    pause()
    try {
      const next = structuredClone(s)
      for (const key of ['v', 'a', 'T'] as const)
        next[key] = el(key)
          .value.split(',')
          .map((t) => (t.trim() ? Number(t) : NaN))
      stitch(next)
      s = next
      update()
      q('[data-warning]').textContent = ''
    } catch (e) {
      q('[data-warning]').textContent = (e as Error).message + ' Keeping the last applied values.'
    }
  }
  q('[data-reset]').onclick = () => restore(startSeams())
  q('[data-home]').onclick = () => {
    s.yaw = -0.28
    s.tilt = 0.72
    s.zoom = 1
    paint()
  }
  canvas.onpointerdown = (e) => {
    if (e.button || !e.isPrimary) return
    const r = canvas.getBoundingClientRect()
    if (((e.clientY - r.top) * 510) / r.height >= 365) {
      pause()
      index = Math.max(
        0,
        Math.min(
          s.patches.length - 1,
          Math.floor(((e.clientX - r.left) * s.patches.length) / r.width),
        ),
      )
      update()
    } else canvas.setPointerCapture(e.pointerId)
  }
  canvas.onpointermove = (e) => {
    if (canvas.hasPointerCapture(e.pointerId)) {
      s.yaw += e.movementX * 0.009
      s.tilt = Math.max(-1.5, Math.min(1.5, s.tilt + e.movementY * 0.01))
      paint()
    }
  }
  canvas.onwheel = (e) => {
    e.preventDefault()
    s.zoom = Math.min(4, Math.max(0.3, s.zoom * Math.exp(-e.deltaY * 0.001)))
    paint()
  }
  q('[data-insert]').onclick = () => {
    pause()
    try {
      q('[role=status]').textContent = insert(format.selectedIndex === 2 ? study.pair : study.mixed)
    } catch (e) {
      q('[role=status]').textContent = (e as Error).message
    }
  }
  q('[data-open]').onclick = () => {
    pause()
    openGeometry(study.source)
  }
  function show() {
    preview.value = out()
    const math = q<HTMLElement>('[data-math]')
    math.hidden = preview.hidden || format.selectedIndex !== 3
    math.replaceChildren()
    if (!math.hidden)
      for (const block of preview.value.split('\\]\n\\[')) {
        const box = document.createElement('div')
        katex.render(block.replace('\\[', '').replace('\\]', ''), box, {
          displayMode: true,
          trust: false,
          throwOnError: false,
        })
        math.append(box)
      }
    q('[data-source]').textContent = preview.hidden ? 'Show source' : 'Hide source'
  }
  format.onchange = () => {
    preview.hidden = false
    show()
  }
  q('[data-source]').onclick = () => {
    preview.hidden = !preview.hidden
    show()
  }
  q('[data-save]').onclick = () => {
    const link = document.createElement('a')
    link.href = URL.createObjectURL(new Blob([out()], { type: 'text/plain' }))
    link.download = ['seams.tsr', 'mixed.txt', 'pairing.txt', 'seams.tex'][format.selectedIndex]
    link.click()
    setTimeout(() => URL.revokeObjectURL(link.href), 4000)
  }
  document.getElementById('bench')!.addEventListener('seams-workshop', () => {
    restore(startSeams())
    open()
  })
  studioFile.register(
    'seams',
    () => structuredClone(s),
    (raw) => {
      stitch(raw)
      return () => restore(raw)
    },
    startSeams,
  )
  inlineEditor(
    root,
    'seams',
    () => study.source,
    pause,
    (code) => {
      const [v, a, T] = literalEdits(code, study.source, ['vA', 'aA', 'TA'])
      const next = { ...s, v, a, T }
      stitch(next)
      restore(next)
    },
  )
  restore(s)
}
