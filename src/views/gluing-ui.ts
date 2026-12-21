import { lab } from './lab-kit.ts'
import { gluingExamples } from '../tensorscript/gluing-examples.ts'
import {
  glueFields,
  gluingProbe,
  gluingSource,
  resolvedField,
} from '../tensorscript/fields/gluing.ts'
import { gluingPlot, type Region } from './gluing-plot.ts'

const html = `
<div class="controls">
<select data-example aria-label="Field example"><option>Equator · hidden conflict</option><option>Equivalent formulas</option><option>Torus · smooth blend</option></select>
<button data-max>Largest sampled gap</button><button data-zero>Equator</button>
<button data-fix>Copy A to C</button><button data-blend>Blend</button><button data-undo>Undo</button>
</div>
<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,455px),1fr));gap:16px">
<section style="min-width:0">
<canvas aria-label="Chart overlaps, component gaps and output tensor ellipses"></canvas>
<label>Disk radius <input type="range" data-radius min="0.001" max="3.141592653589793" step="any"><span data-r></span></label>
<label><input type="checkbox" data-glyph checked> Show output ellipses</label>
<h3>At the white probe · common orthonormal frame</h3>
<pre data-local style="white-space:pre-wrap"></pre>
<small>The map stretches coordinates to fit. Colour shows sampled disagreement. A narrow region can fall between cells.</small>
</section>
<section style="min-width:0">
<h3>Across the chart union</h3>
<div data-state class="score" aria-live="polite"></div>
<pre data-pairs style="white-space:pre-wrap"></pre>
<details><summary>Derivation · compare every open overlap</summary>
<p>Let z = sin(y), V = grad z, P = V ⊗ V♭ and R a quarter turn. The perpendicular dyad H equals (1 − z²)I − P. Reduce H and RH, then subtract each pair in the basis I, R, P, RP.</p>
<pre data-proof style="white-space:pre-wrap"></pre>
<p>These four generators are independent for |z| &lt; 1. Every open overlap contains an interval of z values. A polynomial vanishing on that interval has all coefficients zero. Disk intersection uses numerical center distances. This check covers the specified field family on the union.</p>
</details>
<h3>TensorScript · local fields</h3>
<small>I:1,0,2 means (1 + 2z²)I. Combine I, R, P, RP, H and RH with integer coefficients.</small>
<textarea data-code aria-label="Tensor gluing source" spellcheck="false" style="width:100%;height:16em;box-sizing:border-box;resize:vertical"></textarea>
<div class="controls"><button class="prep" data-run>Run</button><button data-revert>Revert</button><button data-save>Save .tsr</button><button data-report>Export derivation</button></div>
<small data-note role="alert"></small>
</section></div>`
const fmt = (x: number) => String(+x.toPrecision(5))
const matrix = (v: number[] | null) =>
  v ? '[' + v.slice(0, 2).map(fmt).join('  ') + '] [' + v.slice(2).map(fmt).join('  ') + ']' : '—'
function proof(run: Region) {
  return run.pairs
    .map((a) => {
      const terms = a.difference.flatMap((poly, j) =>
        poly
          .map((v, k) => (v ? v + '·z^' + k + ' ' + ['I', 'R', 'P', 'RP'][j] : ''))
          .filter(Boolean),
      )
      return a.edge + '   ' + (terms.join(' + ') || '0') + '  (' + a.relation + ')'
    })
    .join('\n')
}
export function gluingUI() {
  const { q, open, transfer } = lab('gluingLab', 'Tensor Gluing Laboratory', html, 1320)
  const code = q<HTMLTextAreaElement>('[data-code]'),
    choice = q<HTMLSelectElement>('[data-example]'),
    slider = q<HTMLInputElement>('[data-radius]'),
    glyph = q<HTMLInputElement>('[data-glyph]')
  let run: Region,
    point = [0, 0],
    dirty = false
  const steps: { action: string; source: string; status: string }[] = []
  const draw = gluingPlot(
    q<HTMLCanvasElement>('canvas'),
    (p) => {
      point = p
      probe()
    },
    (id, p) =>
      edit('Move ' + 'ABC'[id], (plan) => {
        plan.centers[id] = p
      }),
  )
  function probe() {
    draw(run, point, glyph.checked)
    const s = gluingProbe(run.plan, point)
    const gaps = s.gaps.filter((g) => g !== null)
    q('[data-local]').textContent = [
      'Point  (' +
        point.map(fmt).join(', ') +
        ')   Gap  ' +
        (gaps.length ? fmt(Math.max(...gaps)) : 'no overlap'),
      ...s.values.map((v, i) => 'ABC'[i] + '   ' + matrix(v)),
      ...(run.plan.mode === 'blend' ? ['Weights   ' + s.weights.map(fmt).join('  ')] : []),
      'Output   ' + matrix(resolvedField(run, point)),
    ].join('\n')
  }
  function show() {
    const { plan, status, pairs, output } = run
    code.value = gluingSource(plan)
    dirty = false
    slider.value = String(plan.radius)
    q('[data-r]').textContent = fmt(plan.radius)
    q('[data-state]').textContent =
      'Restrictions ' + status + ' · ' + (output ?? 'strict output blocked')
    q('[data-state]').style.color = status === 'compatible' ? '#69edd1' : '#ffb775'
    q('[data-pairs]').textContent = [
      'Pair   Coefficients   Region      Samples / max gap',
      ...pairs.map(
        (p) =>
          p.edge +
          '     ' +
          (p.equal ? 'equal' : 'different').padEnd(15) +
          p.relation.padEnd(12) +
          p.samples +
          ' / ' +
          (p.samples ? fmt(p.maximum) : '—'),
      ),
      'Triple samples ' + run.triple + '   Covered ' + run.covered + ' / ' + run.cells.length,
    ].join('\n')
    q('[data-proof]').textContent = proof(run)
    q('[data-blend]').textContent = plan.mode === 'strict' ? 'Blend' : 'Return to strict'
    q('[data-undo]').disabled = steps.length < 2
    q('[data-max]').disabled = !pairs.some((a) => a.witness)
    q('[data-note]').textContent =
      plan.mode === 'blend'
        ? 'Blend constructs a new field. Input discrepancies remain visible.'
        : 'Strict output requires compatible restrictions on every overlapping pair.'
    probe()
  }
  function load(source: string, action: string, reset = false) {
    try {
      const next = glueFields(source)
      if (reset) {
        steps.length = 0
        point = next.plan.surface === 'sphere' ? [0, 0] : [Math.PI, 0.5]
      }
      run = next
      const record = { action, source: gluingSource(run.plan), status: run.status }
      if (action !== 'Undo') {
        if ((action === 'Radius' || action.startsWith('Move ')) && steps.at(-1)?.action === action)
          steps.pop()
        steps.push(record)
      }
      show()
    } catch (e) {
      dirty = true
      q('[data-note]').textContent = 'Last valid run retained. ' + String(e)
    }
  }
  function ready() {
    if (dirty)
      q('[data-note]').textContent =
        'Run or revert your draft first. The map and derivation use the last valid run.'
    return !dirty
  }
  function edit(action: string, modify: (p: Region['plan']) => void) {
    if (!ready()) {
      slider.value = String(run.plan.radius)
      return
    }
    const p = { ...run.plan, centers: run.plan.centers.slice(), fields: run.plan.fields.slice() }
    modify(p)
    load(gluingSource(p), action)
  }
  q('[data-max]').onclick = () => {
    const best = run.pairs.reduce((a, b) => (a.maximum > b.maximum ? a : b))
    if (best.witness) {
      point = best.witness
      probe()
    }
  }
  q('[data-zero]').onclick = () => {
    point = [run.plan.surface === 'sphere' ? 0 : Math.PI, 0]
    probe()
  }
  slider.oninput = () =>
    edit('Radius', (p) => {
      p.radius = Number(slider.value)
    })
  glyph.onchange = probe
  q('[data-fix]').onclick = () =>
    edit('Copy A to C', (p) => {
      p.fields[2] = p.fields[0]
    })
  q('[data-blend]').onclick = () =>
    edit('Toggle blend', (p) => {
      p.mode = p.mode === 'strict' ? 'blend' : 'strict'
    })
  q('[data-undo]').onclick = () => {
    if (ready() && steps.length > 1) {
      steps.pop()
      load(steps.at(-1)!.source, 'Undo')
    }
  }
  choice.onchange = () => {
    if (ready()) load(gluingExamples[choice.selectedIndex], 'Example', true)
    else choice.selectedIndex = -1
  }
  code.oninput = () => {
    dirty = true
    q('[data-note]').textContent = 'Draft · Run to update the region check.'
  }
  code.onkeydown = (e) => {
    if (e.ctrlKey && e.key === 'Enter') {
      e.preventDefault()
      q('[data-run]').click()
    }
  }
  q('[data-run]').onclick = () => {
    choice.selectedIndex = -1
    load(code.value, 'Run source')
  }
  q('[data-revert]').onclick = show
  function save(report: boolean) {
    const a = document.createElement('a')
    a.download = run.plan.name + (report ? '.json' : '.tsr')
    const data = report
      ? JSON.stringify(
          {
            scope: 'polynomial endomorphisms on the disk union, numerical overlap geometry',
            steps,
            source: gluingSource(run.plan),
            status: run.status,
            pairs: run.pairs,
            output: run.output,
            probe: gluingProbe(run.plan, point),
            value: resolvedField(run, point),
          },
          null,
          2,
        )
      : code.value
    a.href = URL.createObjectURL(
      new Blob([data], { type: report ? 'application/json' : 'text/plain' }),
    )
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 1000)
  }
  q('[data-save]').onclick = () => save(false)
  q('[data-report]').onclick = () => save(true)
  transfer('Output at probe · 2D block with zero third axis', () => {
    if (!ready()) return
    const m = resolvedField(run, point)
    if (!m) throw Error('Resolve conflicts or blend, then pick a point inside a disk.')
    return 'GluedProbe = matrix(' + [m[0], m[1], 0, m[2], m[3], 0, 0, 0, 0].join(',') + ')'
  })
  document.getElementById('bench')!.addEventListener('gluing-workshop', (e) => {
    open()
    if (!ready()) return
    if (e instanceof CustomEvent && typeof e.detail === 'string') {
      choice.selectedIndex = -1
      load(e.detail, 'TensorScript')
      if (!dirty) {
        point = run.plan.centers[0]
        probe()
        if (run.plan.name === 'FromAtlas')
          q('[data-note]').textContent =
            'Imported disk geometry. Example fields apply to every overlap. The original point tensor and seam switches stay in the atlas.'
      }
    } else {
      choice.selectedIndex = 0
      load(gluingExamples[0], 'Example', true)
    }
  })
  load(gluingExamples[0], 'Example', true)
}
