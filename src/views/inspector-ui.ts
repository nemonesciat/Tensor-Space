import { lab } from './lab-kit.ts'
import { inspectField, inspectionSource } from '../tensorscript/fields/inspector.ts'
import { compareGrid, fmt } from './inspector-grid.ts'

const examples = [
  `inspect Wave(x,y,z)
shape = 2,2
field = sin(x+y)*exp(-z); x*y; x*y; cos(x-y)+z^2
component = 1
axes = x,y
order = 3
radius = 0.75
A = probe(0,0,0)
B = probe(1.5707963267948966,0,0)
C = probe(0,0,1)`,
  `inspect Mixed(x,y)
shape = scalar
field = x^2*y^2+x^3-y
component = 1
axes = x,y
order = 4
radius = 1
A = probe(0,0)
B = probe(1,-1)`,
  `inspect Lens(x,y,z)
shape = 2,2,2
field = 1/(1+x^2+y^2); x; y; z; sin(z); x*y; x*z; exp(-x^2-y^2)
component = 1
axes = x,y
order = 6
radius = 1
A = probe(0,0,0)
B = probe(1,0,0)`,
]
export function inspectorUI() {
  const { q, open } = lab(
    'geometryInspector',
    'Local Geometry Inspector · Taylor comparisons',
    `
 <div class="controls"><select data-case aria-label="Inspector example"><option>Wave · 2 × 2</option><option>Mixed quartic</option><option>Lens · 2 × 2 × 2</option></select>
 <button data-add>+ Probe</button><button data-restore>Restore</button><button data-save>Save .tsr</button></div>
 <details data-editor><summary>TensorScript · edit field and probes</summary>
 <textarea data-source aria-label="Inspector TensorScript" style="width:100%;box-sizing:border-box;height:190px;font:14px/1.45 Consolas,monospace" spellcheck="false"></textarea>
 <div class="controls"><button class="prep" data-run>Run</button><button data-revert>Revert draft</button><small>Ctrl + Enter · one expression per component, separated by semicolons</small></div></details>
 <p data-message role="alert"></p>
 <div data-toolbar class="controls">
 <label>Component <select data-component></select></label>
 <label>Horizontal <select data-x></select></label><label>Vertical <select data-y></select></label>
 <label>Order <select data-order></select></label>
 <button data-half>½</button><label>Radius <input data-radius type="number" min=".0001" max="10" step="any" style="width:90px"></label><button data-double>2×</button>
 </div>
 <pre data-formula style="white-space:pre-wrap;overflow-wrap:anywhere"></pre>
 <div class="controls"><span style="color:#55eed0">● Positive</span><span style="color:#ffa363">● Negative</span><strong data-scale></strong></div>
 <small>Hover for values · click a cell to move that probe · white marks the center. Each bar shows maximum absolute error on the 17 × 17 grid, scaled within its probe.</small>
 <div data-cards style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,440px),1fr));gap:14px;margin-top:12px"></div>
 <details><summary>Reading the coefficients</summary><p>Each term is a mixed partial divided by both factorials, in the two selected coordinates. Other coordinates stay fixed at each center. These are ordinary component derivatives in a fixed frame. Sampled residuals can miss singularities and do not prove convergence.</p></details>`,
    1280,
  )
  const sel = (key: string) => q<HTMLSelectElement>('[data-' + key + ']'),
    source = q<HTMLTextAreaElement>('[data-source]'),
    message = q('[data-message]'),
    cards = q<HTMLElement>('[data-cards]'),
    toolbar = q<HTMLElement>('[data-toolbar]'),
    radius = q<HTMLInputElement>('[data-radius]'),
    editor = q<HTMLDetailsElement>('[data-editor]')
  let current: ReturnType<typeof inspectField>,
    original = examples[0]
  function draft(on: boolean) {
    cards.inert = toolbar.inert = on
    q('[data-add]').disabled = on || current?.results.length === 4
    cards.style.opacity = on ? '.45' : '1'
  }
  function change(update: (plan: typeof current.plan) => void) {
    const plan = structuredClone(current.plan)
    update(plan)
    try {
      display(inspectField(inspectionSource(plan)))
    } catch (e) {
      display(current)
      message.textContent = String(e)
    }
  }
  function display(study: typeof current) {
    current = study
    const p = study.plan
    source.value = inspectionSource(p)
    message.textContent = ''
    draft(false)
    function options(key: string, values: string[], selected: number) {
      const s = sel(key)
      s.replaceChildren(...values.map((x) => new Option(x)))
      s.selectedIndex = selected
    }
    options(
      'component',
      p.components.map((_, i) => {
        let k = i
        const indices = p.shape
          .slice()
          .reverse()
          .map((n) => {
            const v = (k % n) + 1
            k = Math.floor(k / n)
            return v
          })
          .reverse()
        return p.shape.length ? i + 1 + ' · [' + indices.join(',') + ']' : 'Scalar'
      }),
      p.component - 1,
    )
    options('x', p.vars, p.axes[0])
    options('y', p.vars, p.axes[1])
    options('order', ['0', '1', '2', '3', '4', '5', '6'], p.order)
    radius.value = String(p.radius)
    q('[data-formula]').textContent =
      p.name +
      '   ·   ' +
      (p.shape.join(' × ') || 'scalar') +
      '   ·   ' +
      p.components[p.component - 1]
    const { peak, error } = compareGrid(
      cards,
      current,
      (i, point) =>
        change((a) => {
          a.probes[i].point = point
        }),
      (i) =>
        change((a) => {
          a.probes.splice(i, 1)
        }),
    )
    q('[data-scale]').textContent =
      'Field & Taylor ±' + fmt(peak) + '   ·   residual ±' + fmt(error)
  }
  function run(text: string) {
    try {
      display(inspectField(text))
    } catch (e) {
      editor.open = true
      source.value = text
      draft(true)
      message.textContent = String(e) + ' · Charts show the last valid run.'
    }
  }
  function load(text: string) {
    original = text
    editor.open = false
    run(text)
  }
  sel('case').onchange = () => load(examples[sel('case').selectedIndex])
  q('[data-restore]').onclick = () => run(original)
  q('[data-revert]').onclick = () => display(current)
  q('[data-add]').onclick = () =>
    change((p) => {
      const name = ['A', 'B', 'C', 'D'].find((x) => !p.probes.some((v) => v.name === x))!
      const point = p.probes[p.probes.length - 1].point.slice()
      point[p.axes[0]] += point[p.axes[0]] + p.radius > 1000 ? -p.radius : p.radius
      p.probes.push({ name, point })
    })
  ;['x', 'y'].forEach(
    (key, i) =>
      (sel(key).onchange = () =>
        change((p) => {
          const index = sel(key).selectedIndex
          if (index === p.axes[1 - i]) p.axes[1 - i] = p.axes[i]
          p.axes[i] = index
        })),
  )
  sel('order').onchange = () =>
    change((p) => {
      p.order = sel('order').selectedIndex
    })
  sel('component').onchange = () =>
    change((p) => {
      p.component = sel('component').selectedIndex + 1
    })
  radius.onchange = () =>
    change((p) => {
      p.radius = radius.valueAsNumber
    })
  q('[data-half]').onclick = () =>
    change((p) => {
      p.radius = Math.max(0.0001, p.radius / 2)
    })
  q('[data-double]').onclick = () =>
    change((p) => {
      p.radius = Math.min(10, p.radius * 2)
    })
  q('[data-save]').onclick = () => {
    const link = document.createElement('a')
    link.download = 'inspector.tsr'
    link.href = URL.createObjectURL(new Blob([source.value], { type: 'text/plain' }))
    link.click()
    setTimeout(() => URL.revokeObjectURL(link.href), 1000)
  }
  q('[data-run]').onclick = () => run(source.value)
  source.onkeydown = (e) => {
    if (e.ctrlKey && e.key === 'Enter') run(source.value)
  }
  source.oninput = () => {
    draft(true)
    message.textContent = 'Draft · run to update the comparison.'
  }
  document.getElementById('bench')!.addEventListener('inspector-workshop', (e) => {
    open()
    if (e instanceof CustomEvent && typeof e.detail === 'string') {
      sel('case').selectedIndex = -1
      load(e.detail)
    } else {
      sel('case').selectedIndex = 0
      load(examples[0])
    }
  })
  load(original)
}
