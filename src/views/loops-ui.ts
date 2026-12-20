import { lab, type Insert } from './lab-kit.ts'
import { studioFile } from '../project/archive.ts'
import { inlineEditor, literalEdits } from './inline-code.ts'
import { models, initialLoop, moving, studyLoop, type Loop } from '../geometry/loops.ts'
import { drawLoop } from './loops-plot.ts'
const fmt = (x: number) => String(+x.toFixed(6))
const pair = (v: number[]) => v.map(fmt).join('   ')
const matrix = (v: number[]) => '[ ' + pair(v.slice(0, 2)) + ' ]\n[ ' + pair(v.slice(2)) + ' ]'
const html = `<div class="controls"><select data-model aria-label="Surface">${models.map((x) => '<option>' + x + '</option>').join('')}</select>
<button data-reset>Reset</button><button data-fit>Fit</button><button data-editloop>Edit here</button><button data-open>Open TensorScript</button><button data-insert>Insert schematic</button><button data-download>Save .tsr</button></div>
<div class="seamGrid"><div><canvas width="1480" height="1036" aria-label="Parallel transport around a highlighted closed path"></canvas>
<div class="controls"><button data-go>▶ Travel</button><button data-zero>Start</button><button data-one>1 lap</button><button data-two>2 laps</button>
<input type="range" aria-label="Laps" min="0" max="2" data-time></div>
<small>Drag to orbit · wheel to zoom. The route and markers remain visible through the surface. Coral shows the image of the tangent unit circle under T, scaled for display.</small>
<pre data-now></pre></div>
<div class="seamSide"><b>01　Path and inputs</b>
<label>Angle <input type="range" min="-70" max="70" step="1" data-lat><output></output></label>
<label>Steps per lap <select data-steps><option>64</option><option>128</option><option>256</option><option>512</option></select></label>
<label>Vector <input data-x></label><label>T <input data-tensor></label>
<div class="controls"><button data-apply>Apply</button><button data-cross>Transverse</button><button data-diag>Diagonal T</button></div>
<small>Use coordinate components and row-major entries. Angle sets sphere latitude or torus meridional angle.</small>
<b>02　One lap · H = D P</b><pre data-return></pre>
<b>03　Compare returns</b><pre data-compare></pre></div></div>
<div role="alert" data-error></div>
<details open><summary>Workshop · What comes back?</summary>
<p data-lesson></p>
<p>Try Diagonal T. On the Möbius centerline a mixed tensor changes by H T H⁻¹. Each transverse index contributes a minus sign, so only the off-diagonal entries change sign. The vector and tensor are independent inputs.</p>
<p>These are numerical Levi-Civita calculations along a prescribed coordinate path. P transports a basis on the cut chart. D identifies the end with the start. H is expressed in the starting chart. Drift measures one-lap metric disagreement at sampled points. Increase resolution to compare.</p></details>
<button data-inline>Edit here · TensorScript</button>`
export function loopsUI(insert: Insert, openGeometry: (raw: string) => void) {
  const { q, root, open, play, stop } = lab(
    'loopsLab',
    'Holonomy · Around a Möbius band',
    html,
    1160,
  )
  const canvas = q<HTMLCanvasElement>('canvas'),
    model = q<HTMLSelectElement>('[data-model]'),
    steps = q<HTMLSelectElement>('[data-steps]')
  const el = (key: string) => q<HTMLInputElement>('[data-' + key + ']')
  let s = initialLoop(),
    study = studyLoop(s),
    running = false
  function pause() {
    running = false
    stop()
    q('[data-go]').textContent = '▶ Travel'
  }
  function paint() {
    const current = moving(s, study)
    drawLoop(canvas, s, study)
    el('time').value = String(s.phase)
    q('[data-now]').textContent = [
      'Current vector   (' + pair(current.v) + ')',
      'Current T\n' + matrix(current.T),
    ].join('\n')
  }
  function update(next: Loop) {
    pause()
    const result = studyLoop(next)
    study = result
    s = next
    const get = (n: string) => study.get(n).data
    model.selectedIndex = s.model
    steps.value = String(s.steps)
    el('lat').disabled = s.model < 2
    el('lat').value = String(s.latitude)
    el('lat').nextElementSibling!.textContent = s.model < 2 ? '—' : s.latitude + '°'
    el('time').step = String(1 / s.steps)
    el('x').value = s.x.join(', ')
    el('tensor').value = s.T.join(', ')
    q('[data-return]').textContent = [
      'P  ·  before seam',
      matrix(get('P')),
      'D  ·  diag(1, ' + (s.model === 0 ? '−1' : '1') + ')',
      'H  ·  after seam',
      matrix(get('H')),
      'det H   ' + fmt(get('orientation')[0]),
      'drift   ' + study.drift.toExponential(2),
    ].join('\n')
    q('[data-compare]').textContent = [
      'Start    ' + pair(s.x),
      '1 lap    ' + pair(get('once')),
      '2 laps   ' + pair(get('twice')),
      'T after one lap',
      matrix(get('after')),
    ].join('\n')
    q('[data-lesson]').textContent = [
      'Play to the first stop. The transverse vector reverses while its length stays fixed. Play again to restore it. This band has a boundary and a closed centerline.',
      'No twist at the join. Despite the bend in space, parallel transport on the cylinder returns the original tensor.',
      'On the sphere try 0°, then 30°. In an orthonormal basis the return angle is −360° sin(latitude) modulo 360°. The equator returns the vector unchanged. At 30° it reverses with determinant +1.',
      'A torus has no boundary. Vary the meridional angle to move the marked parallel. Compare its rotation with the sphere at the same angle.',
    ][s.model]
    q('[data-error]').textContent = ''
    paint()
  }
  function change(patch: Partial<Loop>) {
    try {
      update({ ...s, ...patch })
    } catch (e) {
      q('[data-error]').textContent = (e as Error).message
    }
  }
  function seek(p: number) {
    pause()
    s.phase = p
    paint()
  }
  q('[data-go]').onclick = () => {
    if (running) {
      pause()
      return
    }
    if (s.phase >= 2) s.phase = 0
    const goal = s.phase < 1 ? 1 : 2
    running = true
    q('[data-go]').textContent = 'Ⅱ Pause'
    play((dt) => {
      s.phase = Math.min(goal, s.phase + dt / 7)
      paint()
      if (s.phase >= goal) {
        pause()
        return false
      }
      return true
    })
  }
  for (const [i, key] of ['zero', 'one', 'two'].entries())
    q('[data-' + key + ']').onclick = () => seek(i)
  el('time').oninput = () => seek(+el('time').value)
  model.onchange = () => change({ model: model.selectedIndex, phase: 0 })
  el('lat').onchange = () => change({ latitude: +el('lat').value })
  el('lat').oninput = () => (el('lat').nextElementSibling!.textContent = el('lat').value + '°')
  steps.onchange = () => change({ steps: +steps.value })
  q('[data-reset]').onclick = () => update(initialLoop())
  q('[data-fit]').onclick = () => {
    s.yaw = 0.48
    s.tilt = 0.72
    s.zoom = 1
    paint()
  }
  q('[data-diag]').onclick = () => change({ T: [1, 0, 0, 2] })
  q('[data-cross]').onclick = () => change({ x: [0, 1] })
  const parse = (key: string) =>
    el(key)
      .value.split(',')
      .map((t) => (t.trim() ? Number(t) : NaN))
  q('[data-apply]').onclick = () => change({ x: parse('x'), T: parse('tensor') })
  canvas.onpointerdown = (e) => {
    if (!e.button && e.isPrimary) canvas.setPointerCapture(e.pointerId)
  }
  canvas.onpointermove = (e) => {
    if (!canvas.hasPointerCapture(e.pointerId)) return
    s.yaw += e.movementX * 0.009
    s.tilt = Math.min(1.5, Math.max(-1.5, s.tilt + e.movementY * 0.009))
    paint()
  }
  canvas.onwheel = (e) => {
    e.preventDefault()
    s.zoom = Math.max(0.3, Math.min(4, s.zoom * Math.exp(-e.deltaY * 0.001)))
    paint()
  }
  q('[data-open]').onclick = () => {
    pause()
    openGeometry(study.source)
  }
  q('[data-insert]').onclick = () => {
    pause()
    try {
      q('[role=status]').textContent = insert(study.schematic)
    } catch (e) {
      q('[data-error]').textContent = (e as Error).message
    }
  }
  q('[data-download]').onclick = () => {
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([study.source], { type: 'text/plain' }))
    a.download = 'holonomy.tsr'
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 4000)
  }
  q('[data-editloop]').onclick = () => q('[data-inline]').click()
  inlineEditor(
    root,
    'loops',
    () => study.source,
    pause,
    (code) => {
      const [x, T] = literalEdits(code, study.source, ['x', 'T'])
      update({ ...s, x, T })
    },
  )
  studioFile.register(
    'loops',
    () => ({ ...s }),
    (raw) => {
      studyLoop(raw)
      return () => update({ ...raw })
    },
    initialLoop,
  )
  document.getElementById('bench')!.addEventListener('loops-workshop', () => {
    update(initialLoop())
    open()
  })
  update(s)
}
