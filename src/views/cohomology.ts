import { exact, plus } from '../tensorscript/c1/language/scalars.ts'
import { lab, type Insert } from './lab-kit.ts'
import { cohomology } from '../tensorscript/c1/cohomology.ts'
import { cohomologyLean } from '../tensorscript/c1/cohomology-lean.ts'
import { cohomologyExamples as examples } from '../tensorscript/c1/cohomology-examples.ts'
import { degreeSheet } from './cohomology-bridge.ts'

const html = `<style>
#cochainLab .experiment{container-type:inline-size}
#cochainLab .chainGrid{display:grid;grid-template-columns:minmax(0,1.5fr) minmax(320px,1fr);gap:14px}
@container(max-width:760px){#cochainLab .chainGrid{grid-template-columns:minmax(0,1fr)}}
#cochainLab .chainCard{border:1px solid #294660;background:#0b1828;border-radius:10px;padding:14px;min-width:0;overflow:auto}
#cochainLab .chainRow{display:flex;align-items:center;gap:9px;overflow:auto;padding:6px 0}
#cochainLab .chainRow button{flex:1 0 115px;text-align:left;padding:12px;font-size:15px}
#cochainLab .chainRow button[aria-pressed=true]{border-color:#69edda;background:#163a42}
#cochainLab .chainRow b{display:block;margin:6px 0;color:#a1f2cc}
#cochainLab .chainRow i{display:flex;gap:2px;height:26px;margin:8px 0}
#cochainLab .chainRow i span{flex:1;border-radius:3px}
#cochainLab .chainRow em{font:13px monospace;color:#88b4d8;text-align:center;white-space:nowrap}
#cochainLab textarea{width:100%;font:14px/1.55 monospace;min-height:230px;resize:vertical}
#cochainLab pre{white-space:pre-wrap;overflow-wrap:anywhere;line-height:1.6}
#cochainLab [data-error]{color:#ffb291}
#cochainLab [data-vector]{flex:1;min-width:130px}
#cochainLab .experiment [hidden]{display:none}
#cochainLab .chainMatrix{display:grid;gap:4px;overflow:auto;padding-bottom:6px}
#cochainLab .chainMatrix input{width:100%;min-width:48px;text-align:center;color:#a9f1e5;font:14px monospace}
#cochainLab summary{cursor:pointer;color:#8de5da}
</style>
<div class="controls"><select aria-label="Cohomology experiment" data-ex></select><button data-new>New complex</button><button data-load>Open</button><input type="file" accept=".complex" hidden data-file><button data-save>Save source</button><button data-json>Report</button><button data-lean>Export Lean</button><button data-integral>Integral degree →</button><button data-sheet>Degree → schematic</button></div>
<div class="controls"><select data-object aria-label="Complex"></select><strong data-stats></strong></div>
<div class="chainGrid">
<section class="chainCard">
<div class="controls"><span style="color:#ffc578">■ Boundaries</span> <span style="color:#68e7bd">■ Cohomology</span> <span style="color:#8ba6ee">■ Lifts</span></div>
<div data-chain class="chainRow"></div>
<small data-degree></small>
<h3>Test a cochain</h3>
<div class="controls"><input data-vector aria-label="Cochain coordinates"><button data-test>Classify</button><button data-shift>+ Boundary</button></div>
<div data-triangle>
<svg viewBox="0 0 420 156" style="width:100%;height:155px" role="img" aria-label="Oriented edge measurements on the triangle">
<path d="M68 127L210 25L352 127Z" stroke="#70ddca" stroke-width="2" data-face fill="none"/>
<path d="M130 76l13 -4 -7 11 M282 71l7 11 -13 -4 M218 121l-14 6 14 6" fill="#70ddca"/>
<g fill="#efffff"><circle cx="68" cy="127" r="5"/><circle cx="210" cy="25" r="5"/><circle cx="352" cy="127" r="5"/></g>
<g text-anchor="middle" style="font:14px monospace;fill:#ffe3a8"><text x="105" y="59" data-ab></text><text x="315" y="59" data-bc></text><text x="210" y="149" data-ca></text><text x="210" y="103" data-total></text></g></svg>
<button data-fill></button></div>
<pre data-witness></pre>
<details open><summary>Basis vectors and dual witnesses</summary><pre data-basis></pre></details>
<details data-maps><summary>Maps on cohomology</summary><pre data-arrows></pre></details>
</section>
<section class="chainCard"><strong>TensorScript · rational cochains</strong>
<p data-note></p>
<textarea aria-label="Cohomology source" spellcheck="false" data-code></textarea>
<div class="controls"><button data-run>Run</button><button data-revert>Revert draft</button><button data-undo>Undo</button></div>
<p data-error role="alert"></p>
<details open data-edit><summary data-title></summary><div class="chainMatrix" data-matrix></div><button data-update>Apply matrix</button></details>
<small>Only Run commits source edits. Save keeps the source draft. Lean checks concrete frame and differential identities only.</small>
</section></div>`
const fmt = (vs: string[][]) => vs.map((v) => '(' + v.join(', ') + ')').join('  ') || '∅'
export function cohomologyUI(
  insert: Insert,
  send: (d: {
    degree: number
    dimension: number
    incoming: string[][]
    outgoing: string[][]
  }) => void,
) {
  const { root, q, open, panel } = lab(
    'cochainLab',
    'Cohomology · sections and obstructions',
    html,
    1130,
  )
  const el = (name: string) => q('[data-' + name + ']')
  const code = q<HTMLTextAreaElement>('[data-code]'),
    error = el('error'),
    vector = el('vector'),
    object = el('object')
  const history: string[] = []
  let source = examples[0].source,
    report = cohomology(source),
    degree = 1
  const current = () => report.complexes.find((c) => c.name === object.value) ?? report.complexes[0]
  const term = () => current().degrees[degree]
  const notes = [
    'The same edge values can survive on the rim and fail closure on the disk. Switch complexes to compare.',
    'Restrict a + bx + cy + dxy to y = x. Find the coefficients that vanish along the diagonal.',
    'Separate the evaluations by changing the bottom right entry from 2 to 14. Watch the obstruction disappear.',
    'A sliding interval collapses to a point. Compare the two induced maps and their checked homotopy.',
    'Read the rows as simultaneous tests on a tensor with four components. Compare with the direct sum.',
  ]
  el('ex').innerHTML =
    examples.map((e, i) => '<option value="' + i + '">' + e.name + '</option>').join('') +
    '<option value="-1" disabled>Custom complex</option>'
  function classify() {
    const h = term(),
      values = vector.value.trim()
    el('shift').disabled = true
    el('triangle').hidden = true
    try {
      if (!/^[0-9+\-/, \t]+$/.test(values)) throw Error('Use a comma-separated rational vector.')
      const p = cohomology(
        source + '\nprobe ' + current().name + ' ' + degree + ' = ' + values,
      ).probes.at(-1)!
      el('witness').textContent =
        p.coordinates === null
          ? 'Not closed · d x = (' + p.defect.join(', ') + ')\nNo cohomology class.'
          : (p.status === 'boundary'
              ? 'Boundary · zero class'
              : 'Survives · class (' + p.coordinates.join(', ') + ')') +
            (p.detector
              ? '\nDetector (' + p.detector.join(', ') + ') · pairing ' + p.pairing
              : '') +
            (degree ? '\nPrimitive of boundary part (' + p.primitive!.join(', ') + ')' : '')
      el('shift').disabled = !h.boundaries.length
      if (degree === 1 && source === examples[0].source) {
        const disk = current().name === 'Disk'
        el('triangle').hidden = false
        el('face').setAttribute('fill', disk ? '#244577' : 'none')
        el('fill').textContent = disk ? 'Remove face' : 'Fill triangle'
        ;['ab', 'bc', 'ca'].forEach((name, i) => (el(name).textContent = p.vector[i]))
        el('total').textContent = 'Σ = ' + String(p.vector.map(exact).reduce(plus))
      }
    } catch (e) {
      el('witness').textContent = String(e)
    }
  }
  function rowIndex() {
    let active = false
    return source.split('\n').findIndex((line) => {
      const s = line.split('#')[0].trim()
      if (s.startsWith('complex ')) active = s.split(/[ =]/)[1] === current().name
      return active && s.startsWith('d ' + degree + ' = ')
    })
  }
  function draw() {
    const c = current(),
      h = term()
    el('stats').textContent =
      'χ = ' + c.euler + '　·　Betti (' + c.degrees.map((t) => t.betti).join(', ') + ')　·　d² = 0'
    el('chain').innerHTML = c.degrees
      .map(
        (t, i) =>
          (i ? '<em>d' + (i - 1) + '<br>⟶<br>rank ' + c.degrees[i - 1].rank + '</em>' : '') +
          '<button data-k="' +
          i +
          '" aria-pressed="' +
          (i === degree) +
          '">C<sup>' +
          i +
          '</sup> · ℚ<sup>' +
          t.dimension +
          '</sup><i>' +
          Array.from(
            { length: t.dimension },
            (_, j) =>
              '<span style="background:' +
              (j < t.boundaries.length ? '#ffc578' : j < t.kernel.length ? '#68e7bd' : '#8ba6ee') +
              '"></span>',
          ).join('') +
          '</i><b>H<sup>' +
          i +
          '</sup> · ' +
          t.betti +
          '</b>' +
          (t.exact ? 'Exact' : 'Classes survive') +
          '</button>',
      )
      .join('')
    el('degree').textContent =
      'Degree ' +
      degree +
      '　·　' +
      h.kernel.length +
      ' cycles − ' +
      h.boundaries.length +
      ' boundaries = ' +
      h.betti +
      ' classes in a basis'
    el('basis').textContent = [
      'Kernel · ' + fmt(h.kernel),
      'Boundaries · ' + fmt(h.boundaries),
      'Representatives · ' + fmt(h.representatives),
      'Dual rows · ' + fmt(h.dual),
      'Outgoing image · ' + fmt(h.image),
      'Cokernel representatives · ' + fmt(h.cokernel),
    ].join('\n')
    el('maps').hidden = !report.arrows.length
    q<HTMLDetailsElement>('[data-maps]').open = !!report.arrows.length
    el('arrows').textContent =
      report.arrows
        .map(
          (a) =>
            a.name +
            ' · ' +
            a.from +
            ' → ' +
            a.to +
            (a.quasiIsomorphism ? ' · quasi-isomorphism' : '') +
            '\n' +
            a.induced.map((m, i) => 'H' + i + ' rows ' + fmt(m)).join('\n'),
        )
        .join('\n') +
      '\nChecked homotopies · ' +
      (report.homotopies.join(', ') || 'none')
    el('edit').hidden = rowIndex() < 0
    el('title').textContent =
      'Edit d' + degree + ' · ' + h.differential.length + ' × ' + h.dimension
    el('matrix').style.gridTemplateColumns = 'repeat(' + h.dimension + ', minmax(48px,1fr))'
    el('matrix').innerHTML = h.differential
      .flat()
      .map(
        (x, j) =>
          '<input aria-label="Row ' +
          (1 + Math.floor(j / h.dimension)) +
          ' column ' +
          (1 + (j % h.dimension)) +
          '" value="' +
          x +
          '">',
      )
      .join('')
    el('undo').disabled = !history.length
    vector.value = (
      report.probes.find((p) => p.name === c.name && p.degree === degree)?.vector ??
      h.representatives[0] ??
      h.boundaries[0] ??
      Array(h.dimension).fill('0')
    ).join(',')
    classify()
  }
  function run(s: string, k = 0, name = '', remember = true) {
    try {
      const next = cohomology(s)
      if (remember && s !== source) {
        history.push(source)
        if (history.length > 32) history.shift()
      }
      report = next
      source = code.value = s
      object.innerHTML = report.complexes.map((c) => '<option>' + c.name + '</option>').join('')
      if (report.complexes.some((c) => c.name === name)) object.value = name
      degree = Math.min(k, current().degrees.length - 1)
      const i = examples.findIndex((e) => e.source === s)
      el('ex').value = String(i)
      el('note').textContent =
        notes[i] ?? 'One row-major matrix per arrow. Select a degree to inspect its quotient.'
      error.textContent = ''
      draw()
    } catch (e) {
      error.textContent = 'Previous results retained. ' + String(e)
    }
  }
  const blocked = () => {
    if (code.value === source) return false
    error.textContent = 'Run or revert the source draft first.'
    return true
  }
  el('chain').onclick = (e) => {
    const b = (e.target as Element).closest('button')
    if (b) {
      degree = Number(b.dataset.k)
      draw()
    }
  }
  object.onchange = () => {
    degree = Math.min(degree, current().degrees.length - 1)
    draw()
  }
  el('fill').onclick = () => {
    const values = vector.value
    object.value = current().name === 'Rim' ? 'Disk' : 'Rim'
    draw()
    vector.value = values
    classify()
  }
  el('test').onclick = classify
  vector.oninput = classify
  el('shift').onclick = () => {
    const b = term().boundaries[0]
    const v = vector.value.split(',').map((x) => x.trim())
    vector.value = v.map((x, i) => String(plus(exact(x), exact(b[i])))).join(',')
    classify()
  }
  el('update').onclick = () => {
    if (blocked()) return
    const s = source.split('\n'),
      i = rowIndex()
    if (i < 0) return
    const values = Array.from(el('matrix').querySelectorAll('input'), (x) => x.value.trim())
    if (values.some((x) => !/^[+-]?\d+(\/[+-]?\d+)?$/.test(x))) {
      error.textContent = 'Use rational entries.'
      return
    }
    s[i] = 'd ' + degree + ' = ' + values.join(',')
    run(s.join('\n'), degree, current().name)
  }
  el('ex').onchange = () => {
    const e = examples[+el('ex').value]
    if (blocked()) {
      el('ex').value = String(examples.findIndex((e) => e.source === source))
      return
    }
    run(e.source, e.degree)
  }
  el('new').onclick = () => {
    if (!blocked()) run('domain Rat\ncomplex X = 2,2\nd 0 = 0,0,0,0')
  }
  el('run').onclick = () => run(code.value, degree, current().name)
  el('undo').onclick = () => {
    if (!blocked() && history.length) run(history.pop()!, degree, current().name, false)
  }
  el('revert').onclick = () => run(source, degree, current().name)
  el('integral').onclick = () => {
    if (blocked()) return
    try {
      const incoming = current().degrees[degree - 1]?.differential ?? [],
        outgoing = term().differential
      if ([...incoming, ...outgoing].some((row) => row.some((x) => x.includes('/'))))
        throw Error('Choose integer differentials. A rational basis does not specify a lattice.')
      send({ degree, dimension: term().dimension, incoming, outgoing })
      error.textContent = ''
    } catch (e) {
      error.textContent = String(e)
    }
  }
  el('sheet').onclick = () => {
    if (!blocked()) error.textContent = insert(degreeSheet(term()))
  }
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
      const s = await f.text()
      if (!blocked()) {
        code.value = s
        run(s)
      }
    } catch (e) {
      error.textContent = String(e)
    }
  }
  function save(ext: string, data: string) {
    const a = document.createElement('a')
    a.download = current().name + '.' + ext
    a.href = URL.createObjectURL(new Blob([data], { type: 'text/plain' }))
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 1000)
  }
  el('save').onclick = () => save('complex', code.value)
  el('json').onclick = () => {
    if (!blocked()) save('json', JSON.stringify({ source, ...report }, null, 2))
  }
  el('lean').onclick = () => {
    if (!blocked()) save('lean', cohomologyLean(source))
  }
  run(source, 1)
  return {
    open,
    fromGraph: (s: string, k = 1) => {
      if (blocked()) throw Error('Run or revert your cohomology draft first.')
      run(s, k)
      if (panel.hidden) open()
    },
  }
}
