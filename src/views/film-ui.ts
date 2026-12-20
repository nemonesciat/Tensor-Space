import { inlineEditor } from './inline-code.ts'
import { lab } from './lab-kit.ts'
import { studioFile } from '../project/archive.ts'
import { drawFilm } from './film-plot.ts'
import { initialFilm, shapes, forms, studyFilm, type Film } from '../geometry/film.ts'
const fmt = (v: number) => String(+v.toPrecision(7))
const html = `
<div class="controls"><select data-shape aria-label="Wire shape">${shapes.map((x) => '<option>' + x + '</option>').join('')}</select>
<button data-flat>Flatten bulge</button><button data-turn>Reverse orientation</button><button data-fit>Fit view</button><button data-reset>Reset</button><button data-save>Save .tsr</button></div>
<div class="filmStats">${['∮ α  ·  circulation', '∫ dα  ·  flux', 'Area  ·  metric', 'Gap  ·  ∮ − ∫'].map((x) => '<div>' + x + '<strong></strong></div>').join('')}</div>
<div class="filmGrid"><div>
<canvas width="1440" height="1020" aria-label="Parametrized film with gold oriented rim and movable probe"></canvas>
<div class="controls"><select data-color aria-label="Color film by"><option value="density">Flux per metric area</option><option value="area">Metric area density</option><option value="flux">Signed flux per du dv</option></select><small>Teal + · copper − · relative to peak</small></div>
<small>Drag the gold center to sculpt. Drag elsewhere to orbit, wheel to zoom. Drag the violet point in the uv inset to sample both views.</small>
</div><div class="filmTools">
<b>01　Shape and resolution</b>
<label>Rise h <input type="range" min="-2" max="2" step="0.01" data-rise><output></output></label>
<label>Steps n <input type="range" min="2" max="32" step="1" data-n><output></output></label>
<div class="controls"><button data-pin>Pin values</button><button data-refine>Double n</button></div>
<small data-delta>Pin a baseline to compare area and flux.</small>
<b>02　One-form α and metric</b>
<select data-form aria-label="One-form preset"><option>Vortex with vertical variation</option><option>Uniform curl</option><option>Exact differential</option><option>Vertical flow</option></select>
<label>α <input data-alpha aria-label="One-form coefficients dx dy dz"></label>
<label>σ <input data-sigma aria-label="Log length scale"></label>
<div class="controls"><button data-apply>Apply formulas</button><button data-stamp>Lens at probe</button><button data-clear>Euclidean</button></div>
<small>α uses three integer polynomials in x,y,z. The ambient metric is exp(2σ) I. Lens replaces σ with a local Gaussian.</small>
<b>03　Induced geometry</b>
<pre data-read></pre>
</div></div>
<div role="alert" data-error></div>
<details><summary>Workshop · What stays fixed?</summary>
<p>1. Reset, flatten and pin. Raise the film into a dome, then pull it into a bowl. The gold wire stays put. On the round rim α = −y dx + x dy, so the positively oriented circulation is 2π. The film is a prescribed deformation, not a physical equilibrium.</p>
<p>2. Set steps to 4 and double repeatedly. Each integral uses independent midpoint samples. The gap is numerical disagreement, not an error bound. The display mesh stays fixed. Reverse orientation to change both signs.</p>
<p>3. Pin again. Add a lens at the violet probe. Compare area and flux per metric area. The one-form and its derivative are fixed. Choose the twisted ribbon to see the effect of a different boundary.</p></details>
<details><summary>TensorScript · last applied calculation</summary><button data-inline>Edit here</button><textarea rows="6" readonly aria-label="Film program"></textarea></details>`
export function filmUI() {
  const { q, root, open, transfer } = lab(
    'filmLab',
    'Geometric integration · Soap film',
    html,
    1110,
  )
  const canvas = q<HTMLCanvasElement>('canvas')
  const input = (key: string) => q<HTMLInputElement>('[data-' + key + ']')
  const shape = q<HTMLSelectElement>('[data-shape]'),
    form = q<HTMLSelectElement>('[data-form]'),
    color = q<HTMLSelectElement>('[data-color]')
  const stats = root.querySelectorAll('strong')
  let s = initialFilm(),
    study = studyFilm(s),
    handle: number[] = [],
    pinned: number[] | undefined
  const numbers = () => {
    const r = study.result
    return [r.circulation, r.surface, r.area, r.gap]
  }
  transfer('Film probe · induced metric and determinant with a unit normal axis', () => {
    const [e, f, , g] = study.probe(s.u, s.v).metric
    return (
      'FilmMetric = matrix(' +
      [e, f, 0, f, g, 0, 0, 0, 1].join(',') +
      ')\nAreaSquared = det(FilmMetric)'
    )
  })
  function draw() {
    handle = drawFilm(canvas, s, study, color.value as 'area' | 'density' | 'flux')
    const a = study.probe(s.u, s.v),
      [E, F, , G] = a.metric
    const pair = (x: number[]) => x.map(fmt).join('  ')
    q('[data-read]').textContent = [
      '(u,v)  ' + pair([s.u, s.v]),
      'g   [ ' + pair([E, F]) + ' ]',
      '    [ ' + pair([F, G]) + ' ]',
      '√det g   ' + fmt(a.area),
      'X*α     ' + pair(a.pull),
      '⋆ X*α   ' + pair(a.star),
      'flux / area   ' + fmt(a.density),
    ].join('\n')
  }
  function refresh() {
    shape.selectedIndex = s.shape
    for (const [name, v] of [
      ['rise', s.h],
      ['n', s.n],
    ] as const) {
      const el = input(name)
      el.value = String(v)
      el.nextElementSibling!.textContent = el.value
    }
    q('[data-refine]').disabled = s.n >= 32
    q('[data-refine]').textContent = s.n > 16 ? 'Refine to 32' : 'Double n'
    numbers().forEach((v, i) => (stats[i].textContent = fmt(v)))
    q('[data-delta]').textContent = pinned
      ? 'Δ area ' +
        fmt(study.result.area - pinned[2]) +
        ' · Δ flux ' +
        fmt(study.result.surface - pinned[1]) +
        ' · Δ ∮ ' +
        fmt(study.result.circulation - pinned[0])
      : 'Pin a baseline to compare area and flux.'
    q<HTMLTextAreaElement>('textarea').value = study.source
    draw()
  }
  function sync() {
    input('alpha').value = s.alpha
    input('sigma').value = s.sigma
    form.selectedIndex = forms.indexOf(s.alpha)
  }
  function change(patch: Partial<Film>) {
    const next = { ...s, ...patch }
    try {
      const result = studyFilm(next)
      result.probe(next.u, next.v)
      study = result
      s = next
      if (patch.alpha !== undefined || patch.sigma !== undefined) sync()
      q('[data-error]').textContent = ''
    } catch (e) {
      q('[data-error]').textContent = (e as Error).message + ' Keeping the last valid calculation.'
    }
    refresh()
  }
  function reset() {
    pinned = undefined
    color.selectedIndex = 0
    change(initialFilm())
  }
  shape.onchange = () => change({ shape: shape.selectedIndex, u: 0.35, v: 0.2 })
  form.onchange = () => {
    input('alpha').value = forms[form.selectedIndex]
    change({ alpha: input('alpha').value })
  }
  color.onchange = draw
  input('rise').oninput = () => change({ h: +input('rise').value })
  input('n').oninput = () => change({ n: +input('n').value })
  q('[data-refine]').onclick = () => change({ n: Math.min(32, s.n * 2) })
  q('[data-pin]').onclick = () => {
    pinned = numbers()
    refresh()
  }
  q('[data-flat]').onclick = () => change({ h: 0 })
  q('[data-fit]').onclick = () => {
    s.yaw = -0.65
    s.tilt = 0.55
    s.zoom = 1
    draw()
  }
  q('[data-turn]').onclick = () => change({ sign: -s.sign })
  q('[data-apply]').onclick = () =>
    change({ alpha: input('alpha').value.trim(), sigma: input('sigma').value.trim() })
  q('[data-clear]').onclick = () => change({ sigma: '0' })
  q('[data-stamp]').onclick = () => {
    const p = study.probe(s.u, s.v).point
    change({
      sigma:
        '0.65*exp(-5*(' +
        p.map((x, i) => '(' + 'xyz'[i] + '-(' + x.toFixed(4) + '))^2').join('+') +
        '))',
    })
  }
  q('[data-reset]').onclick = reset
  q('[data-save]').onclick = () => {
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([study.source], { type: 'text/plain' }))
    a.download = 'film.tsr'
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 4000)
  }
  function locate(e: PointerEvent) {
    const r = canvas.getBoundingClientRect()
    return [((e.clientX - r.left) * 720) / r.width, ((e.clientY - r.top) * 510) / r.height]
  }
  let mode = '',
    y0 = 0,
    h0 = 0
  canvas.onpointerdown = (e) => {
    if (e.button || !e.isPrimary) return
    const [x, y] = locate(e)
    mode =
      x < 145 && y > 365
        ? 'probe'
        : Math.hypot(x - handle[0], y - handle[1]) < 22
          ? 'lift'
          : 'orbit'
    y0 = y
    h0 = s.h
    canvas.setPointerCapture(e.pointerId)
    if (mode === 'probe') move(e)
  }
  function move(e: PointerEvent) {
    if (!canvas.hasPointerCapture(e.pointerId)) return
    const [x, y] = locate(e)
    if (mode === 'lift') {
      change({
        h: Math.max(
          -2,
          Math.min(
            2,
            +(h0 + (y0 - y) / (116 * s.zoom * Math.max(0.2, Math.cos(s.tilt)))).toFixed(2),
          ),
        ),
      })
      return
    }
    if (mode === 'probe') {
      const u = (x - 76) / 59,
        v = (434 - y) / 59,
        r = Math.max(1, s.shape < 2 ? Math.hypot(u, v) : Math.max(Math.abs(u), Math.abs(v)))
      try {
        study.probe(u / r, v / r)
        s.u = u / r
        s.v = v / r
      } catch {
        return
      }
    } else {
      s.yaw += e.movementX * 0.01
      s.tilt = Math.max(-1.5, Math.min(1.5, s.tilt + e.movementY * 0.01))
    }
    draw()
  }
  canvas.onpointermove = move
  canvas.onwheel = (e) => {
    e.preventDefault()
    s.zoom = Math.min(5, Math.max(0.3, s.zoom * Math.exp(-e.deltaY * 0.001)))
    draw()
  }
  document.getElementById('bench')!.addEventListener('film-workshop', () => {
    reset()
    open()
  })
  inlineEditor(
    root,
    'film',
    () => study.source,
    () => {},
  )
  studioFile.register(
    'film',
    () => ({ ...s }),
    (raw) => {
      const restored = studyFilm(raw)
      restored.probe(raw.u, raw.v)
      return () => {
        pinned = undefined
        s = { ...raw }
        study = restored
        sync()
        refresh()
        q('[data-error]').textContent = ''
      }
    },
    initialFilm,
  )
  sync()
  refresh()
}
