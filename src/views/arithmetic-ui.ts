import { lab, type Insert } from './lab-kit.ts'
import { integralModule, localModule, integralDegree } from '../tensorscript/arithmetic.ts'
import { moduleLean } from '../tensorscript/arithmetic-lean.ts'
import { integerInput } from '../tensorscript/module-input.ts'
import { isPair, precisionPlot, sourceFor, moduleSnapshot } from './arithmetic-plot.ts'

const samples = [
  [
    'Two evaluations · 2 and 14',
    [
      [1, 2],
      [1, 14],
    ],
  ],
  [
    'Coincident evaluations',
    [
      [1, 2],
      [1, 2],
    ],
  ],
  [
    'Two independent factors',
    [
      [2, 0],
      [0, 2],
    ],
  ],
  [
    'One factor of order four',
    [
      [1, 0],
      [0, 4],
    ],
  ],
  [
    'Rectangular lattice',
    [
      [2, 0],
      [0, 6],
      [2, 6],
    ],
  ],
  [
    'Sheared lattice',
    [
      [4, 6],
      [-2, 3],
    ],
  ],
  ['Cohomology · multiplication by 2', [[2]]],
] as const
const html = `<style>
#arithmeticLab .experiment{container-type:inline-size}
#arithmeticLab [hidden]{display:none!important}
#arithmeticLab .aGrid{display:grid;grid-template-columns:minmax(0,1.65fr) minmax(320px,1fr);gap:14px}
@container(max-width:820px){#arithmeticLab .aGrid{grid-template-columns:minmax(0,1fr)}}
#arithmeticLab article{padding:14px;border:1px solid #284662;border-radius:10px;min-width:0;overflow:auto;background:#0b1b2c}
#arithmeticLab .aStats{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin:10px 0}
#arithmeticLab .aStats div{background:#122a40;border-radius:6px;padding:10px;overflow-wrap:anywhere;min-width:0}
#arithmeticLab b{display:block;font:600 18px monospace;color:#7de6d7}
#arithmeticLab [data-rail]{display:flex;gap:5px;overflow-x:auto;margin:10px 0;padding-bottom:4px}
#arithmeticLab [data-rail] button{min-width:48px;flex:1}
#arithmeticLab [aria-pressed=true]{border-color:#69edda;background:#214957}
#arithmeticLab [data-rail] .bad b{color:#ffbf79}
#arithmeticLab input[type=number]{width:92px}
#arithmeticLab .aCells{display:grid;gap:4px;overflow:auto;padding:6px 0}
#arithmeticLab .aCells input{width:100%;min-width:50px;color:#9cf4e3;text-align:center}
#arithmeticLab [data-loss]{color:#ffc582}
#arithmeticLab pre{white-space:pre-wrap;overflow-wrap:anywhere;line-height:1.6}
#arithmeticLab summary{cursor:pointer;color:#88e4d4}
#arithmeticLab textarea{width:100%;min-height:140px;resize:vertical;font:14px/1.6 monospace}
#arithmeticLab [data-message]{color:#ffcb8b}
#arithmeticLab [data-plot]{display:block;width:100%;margin-top:10px}
</style>
<div class="controls"><select data-sample aria-label="Arithmetic example"></select><button data-selected>Selected map</button><button data-open>Open .tsr</button><input type="file" hidden data-file accept=".tsr"><button data-save>Save .tsr</button><button data-report>JSON</button><button data-proof>Lean</button><button data-send>Sheets → schematic</button></div>
<div data-message role="alert"></div>
<div class="aGrid">
<article>
<div class="controls"><strong>Arithmetic places</strong><label>Prime <input type="number" data-prime min="2" max="1000000" value="2"></label><label>Power <input type="range" data-power min="1" max="32" value="3"></label><output data-q></output></div>
<div data-rail></div>
<small>Each tile shows p and the rank over 𝔽ₚ. Amber marks a rank drop from ℚ.</small>
<svg data-plot viewBox="0 0 650 314" aria-label="Prime power comparison"></svg>
<p data-loss></p>
<small>Click a row to change precision. Loss counts the visible p-adic depth of the nonzero Smith factors. Sizes include free directions.</small>
<div class="aStats"><div>Kernel size<b data-kernel></b></div><div>Image size<b data-image></b></div><div>Cokernel size<b data-coker></b></div></div>
<strong>Local generators</strong><pre data-local></pre>
<details open><summary>Cohomology · order of reduction</summary><pre data-group></pre></details>
</article>
<article>
<strong>Integral map</strong><div class="aCells" data-cells></div>
<div class="controls"><button data-apply>Apply matrix &amp; b</button><button data-reset>Revert</button><button data-undo>Undo</button></div>
<pre data-global></pre>
<strong data-mod></strong><pre data-residue></pre>
<label>Target b <input data-target aria-label="Integer target vector"></label>
<pre data-solution></pre><small>Apply to keep target edits in the source snapshot.</small>
<details><summary>Smith · U A V = D</summary><pre data-smith></pre></details>
<details><summary>Column Hermite · A W = H</summary><pre data-hermite></pre></details>
<details><summary>Integral kernel and lattice basis</summary><pre data-bases></pre></details>
</article></div>
<details data-draft><summary>TensorScript · edit or resize the map</summary>
<p>Use the bundled integer language. Name the map A and the optional output vector b. The grid edits a snapshot of the evaluated map.</p>
<textarea data-code spellcheck="false" aria-label="Arithmetic TensorScript"></textarea>
<div class="controls"><button data-run>Run source</button><button data-revert>Revert source</button><small>Save .tsr keeps the source draft. Reports and snapshots use the applied map. Lean exports concrete change-of-basis equations.</small></div>
</details>`
type Degree = { degree: number; dimension: number; incoming: string[][]; outgoing: string[][] }
const fmt = (rows: string[][]) => rows.map((r) => '[ ' + r.join('   ') + ' ]').join('\n') || '∅'
const group = (n: number, t: string[]) =>
  [...(n ? ['ℤ^' + n] : []), ...t.map((s) => 'ℤ/' + s)].join(' ⊕ ') || '0'
function example(i: number) {
  const a = samples[i][1].map((r) => r.map(String))
  return sourceFor(
    a,
    a.map((_, j) => (j === a.length - 1 ? '1' : '0')),
  )
}
export function arithmeticUI(insert: Insert, selection: () => number[] | undefined) {
  const { q, panel, open } = lab('arithmeticLab', 'Arithmetic modules · prime powers', html, 1150)
  const el = (s: string) => q('[data-' + s + ']')
  const code = q<HTMLTextAreaElement>('[data-code]'),
    target = el('target'),
    msg = el('message'),
    sample = el('sample')
  const draft = q<HTMLDetailsElement>('[data-draft]')
  const inputs = () => Array.from(el('cells').querySelectorAll('input'))
  sample.innerHTML =
    samples.map(([name], i) => '<option value="' + i + '">' + name + '</option>').join('') +
    '<option value="-1" disabled>Custom map</option>'
  let source = example(0),
    global = integralModule(integerInput(source, 'A').matrix),
    context: Degree | undefined
  const history: { s: string; c?: Degree }[] = []
  const p = () => Number(el('prime').value),
    k = () => Number(el('power').value)
  const b = () => (target.value.trim() ? target.value.split(',').map((s) => s.trim()) : undefined)
  const guard = (f: () => void) => {
    try {
      msg.textContent = ''
      f()
    } catch (e) {
      msg.textContent = String(e)
    }
  }
  function blocked() {
    const dirty =
      source !== code.value || inputs().some((x, i) => x.value !== global.matrix.flat()[i])
    if (dirty) msg.textContent = 'Run, apply or revert your edits first.'
    return dirty
  }
  function probe() {
    try {
      const t = localModule(global, p(), k(), b()).probe
      el('solution').textContent = !t
        ? 'Enter a target to test its membership.'
        : (t.solution
            ? 'One local solution · (' + t.solution.join(', ') + ')'
            : 'No local solution. Row (' +
              t.witness!.join(', ') +
              ') kills A mod ' +
              t.divisor +
              ' but pairs to ' +
              t.residue +
              ' with b.') +
          '\nIntegral solution · ' +
          (t.integral ? 'yes' : 'no')
    } catch (e) {
      el('solution').textContent = String(e)
    }
  }
  function refresh() {
    const result = localModule(global, p(), k())
    const places = [...new Set([2, 3, 5, 7, 11, 13, 17, 19, 23, 29, p()])].sort((x, y) => x - y)
    el('rail').innerHTML = places
      .map((v) => {
        const r = localModule(global, v, 1)
        return (
          '<button data-place="' +
          v +
          '" aria-pressed="' +
          (v === p()) +
          '" class="' +
          (r.fieldRank < global.rank ? 'bad' : '') +
          '">' +
          v +
          '<b>' +
          r.fieldRank +
          '</b></button>'
        )
      })
      .join('')
    el('q').textContent = p() + '^' + k()
    el('plot').innerHTML = precisionPlot(global, p(), k())
    const a = global.matrix
    el('loss').textContent = isPair(a)
      ? 'Points ' +
        a[0][1] +
        ' and ' +
        a[1][1] +
        (result.matrix[0][1] === result.matrix[1][1] ? ' coincide' : ' separate') +
        ' modulo ' +
        result.modulus +
        '. ' +
        (global.rank < 2
          ? 'Identical evaluations at every depth.'
          : 'Intersection depth · ' + result.torsionLength)
      : 'One column per Smith slot. Teal = unit, violet = partial loss, amber = zero at this precision.'
    el('kernel').textContent = result.kernelSize
    el('image').textContent = result.imageSize
    el('coker').textContent = result.cokernelSize
    el('local').textContent =
      'Cokernel torsion at ' +
      p() +
      ' · ' +
      group(0, result.primary) +
      '\nKernel mod ' +
      result.modulus +
      ' · ' +
      (result.generators
        .map((g) => '(' + g.vector.join(', ') + ') of order ' + g.order)
        .join('\n') || 'trivial')
    el('mod').textContent =
      'A mod ' + result.modulus + ' · field rank ' + result.fieldRank + ' at ' + p()
    el('residue').textContent = fmt(result.matrix)
    const c = context ?? { degree: 0, dimension: a[0].length, incoming: [], outgoing: a }
    const h = integralDegree(c.dimension, c.incoming, c.outgoing, p(), k())
    el('group').textContent =
      (context ? 'Imported C1 degree ' + c.degree : 'Two-term complex · A in degree 0') +
      '\nIntegral H^' +
      c.degree +
      ' = ' +
      group(h.freeRank, h.torsion) +
      '\nCohomology then reduction · size ' +
      h.baseChangedSize +
      '\nReduction then cohomology · size ' +
      h.reducedSize +
      (h.baseChangedSize === h.reducedSize ? '' : '\nExtra classes appear after reduction.')
    probe()
  }
  function render() {
    const g = global
    el('global').textContent =
      'Rank over ℚ · ' +
      g.rank +
      (g.determinant === null ? '' : '     det · ' + g.determinant) +
      '\nCokernel · ' +
      group(g.freeRank, g.torsion) +
      '\nLattice index · ' +
      (g.index ?? '∞') +
      '    Saturation index · ' +
      g.saturationIndex
    el('smith').textContent = 'D\n' + fmt(g.smith) + '\nU\n' + fmt(g.left) + '\nV\n' + fmt(g.right)
    el('hermite').textContent = 'H\n' + fmt(g.hermite) + '\nW\n' + fmt(g.hermiteChange)
    el('bases').textContent =
      'Kernel vectors\n' + fmt(g.kernel) + '\nImage lattice vectors\n' + fmt(g.latticeBasis)
    el('cells').style.gridTemplateColumns = 'repeat(' + g.matrix[0].length + ',minmax(50px,1fr))'
    el('cells').innerHTML = g.matrix
      .flat()
      .map((x, i) => '<input value="' + x + '" aria-label="Entry ' + (i + 1) + '">')
      .join('')
    el('undo').disabled = !history.length
    sample.value = String(samples.findIndex((_, i) => example(i) === source))
    refresh()
  }
  function load(s: string, c?: Degree, remember = true) {
    const input = s.replace(/^([ \t]*domain[ \t]+Int[ \t]*)(?=#|\r?$)/m, '')
    const v = integerInput(input, 'A', /^\s*b\s*[:=]/m.test(s) ? 'b' : undefined)
    const g = integralModule(v.matrix)
    localModule(g, p(), k(), v.target)
    if (c) integralDegree(c.dimension, c.incoming, c.outgoing, p(), k())
    if (remember) {
      history.push({ s: source, c: context })
      if (history.length > 40) history.shift()
    }
    context = c
    global = g
    source = code.value = s
    target.value = v.target?.join(',') ?? ''
    render()
  }
  function update() {
    guard(() => {
      if (code.value !== source) throw Error('Run or revert the source draft first.')
      const values = inputs().map((x) => x.value.trim())
      if (values.some((x) => !/^[-+]?\d+$/.test(x))) throw Error('Enter integers in the grid.')
      const rows = global.matrix.map((r, i) => values.slice(i * r.length, (i + 1) * r.length))
      const vector = b() ?? rows.map(() => '0')
      localModule(global, p(), k(), vector)
      load(sourceFor(rows, vector))
    })
  }
  function compare() {
    guard(() => {
      const result = localModule(global, p(), k())
      refresh()
      el('plot').setAttribute('aria-label', 'Prime power comparison at ' + result.modulus)
    })
  }
  el('prime').onchange = compare
  el('power').oninput = compare
  target.oninput = probe
  el('rail').onclick = (e) => {
    const b = (e.target as Element).closest('button')
    if (b) {
      el('prime').value = b.dataset.place!
      compare()
    }
  }
  el('plot').onclick = (e) => {
    const row = (e.target as Element).closest('[data-precision]')
    if (row) {
      el('power').value = row.getAttribute('data-precision')!
      compare()
    }
  }
  sample.onchange = () => {
    if (blocked()) {
      sample.value = String(samples.findIndex((_, i) => example(i) === source))
      return
    }
    guard(() => load(example(+sample.value)))
  }
  el('apply').onclick = update
  el('reset').onclick = () => guard(render)
  el('undo').onclick = () => {
    if (!blocked() && history.length)
      guard(() => {
        const h = history.at(-1)!
        load(h.s, h.c, false)
        history.pop()
        el('undo').disabled = !history.length
      })
  }
  el('run').onclick = () => guard(() => load(code.value))
  el('revert').onclick = () => {
    code.value = source
    msg.textContent = ''
  }
  el('selected').onclick = () => {
    if (!blocked())
      guard(() => {
        const x = selection()
        if (!x || x.length !== 9 || !x.every(Number.isSafeInteger))
          throw Error('Select a 3 × 3 map with safe integer values in Workbench.')
        load(
          sourceFor(
            [0, 3, 6].map((i) => x.slice(i, i + 3).map(String)),
            ['0', '0', '1'],
          ),
        )
        msg.textContent = 'Snapshot of the current numerical Workbench values.'
      })
  }
  function save(ext: string, text: string) {
    const link = document.createElement('a')
    link.download = 'arithmetic.' + ext
    link.href = URL.createObjectURL(new Blob([text], { type: 'text/plain' }))
    link.click()
    setTimeout(() => URL.revokeObjectURL(link.href), 1000)
  }
  el('save').onclick = () => save('tsr', code.value)
  el('report').onclick = () => {
    if (!blocked())
      guard(() =>
        save(
          'json',
          JSON.stringify(
            { source, global, local: localModule(global, p(), k(), b()), target: b(), context },
            null,
            2,
          ),
        ),
      )
  }
  el('proof').onclick = () => {
    if (!blocked()) save('lean', moduleLean(global.matrix))
  }
  el('send').onclick = () => {
    if (!blocked())
      guard(() => {
        msg.textContent = insert(moduleSnapshot(global, localModule(global, p(), k())))
      })
  }
  const file = q<HTMLInputElement>('[data-file]')
  el('open').onclick = () => {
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
        draft.open = true
        code.value = s
        guard(() => load(s))
      }
    } catch (e) {
      msg.textContent = String(e)
    }
  }
  load(source, undefined, false)
  return {
    open,
    fromDegree: (c: Degree) => {
      if (blocked()) throw Error('Apply or revert pending arithmetic edits.')
      const a = c.outgoing.length ? c.outgoing : c.incoming
      if (!a.length) throw Error('Choose a degree with an adjacent differential.')
      load(
        sourceFor(
          a,
          a.map(() => '0'),
        ),
        c,
      )
      if (panel.hidden) open()
      msg.textContent =
        'C1 snapshot · ' +
        (c.outgoing.length ? 'outgoing' : 'incoming') +
        ' differential shown. Editing the matrix starts a separate two-term complex.'
    },
  }
}
