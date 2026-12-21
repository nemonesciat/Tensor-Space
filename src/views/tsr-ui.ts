import { isGluing, glueFields } from '../tensorscript/fields/gluing.ts'
import { isGeodesicAtlas, geodesicAtlas } from '../tensorscript/fields/geodesic-atlas.ts'
import { studioFile, text } from '../project/archive.ts'
import {
  compileFields,
  fieldReport,
  fieldSource,
  isFieldSource,
} from '../tensorscript/fields/calculus.ts'
import { renderFields } from './tsr-fields.ts'
import { isAbstract } from '../tensorscript/language/abstract.ts'
import { mathIR, readIR } from '../tensorscript/ir.ts'
import { abstractLean } from '../tensorscript/abstract-lean.ts'
import { isNeighborhood, neighborhood } from '../tensorscript/fields/neighborhood.ts'
import { isCovariantTaylor, covariantTaylor } from '../tensorscript/fields/covariant-taylor.ts'
import { isInspection, inspectField } from '../tensorscript/fields/inspector.ts'
import { isLocal, localStudy } from '../tensorscript/fields/local.ts'
import { isTopology, topology } from '../tensorscript/fields/eversion.ts'
import { isSpacetime, spacetime } from '../tensorscript/fields/spacetime.ts'
import { isMetricChart } from '../tensorscript/fields/metric-chart.ts'
import { renderMetric } from './metric-trace.ts'
import { renderAbstract } from './bianchi-ui.ts'
import { usesAlgebra } from '../tensorscript/algebra.ts'
import { renderAlgebra } from './algebra-ui.ts'
import { symbolic } from '../tensorscript/symbolic.ts'
import { renderDerivation } from './tsr-symbolic.ts'
import { dimensionPanel } from './tsr-dimensions.ts'
import { mountExperiments } from './tsr-experiments.ts'
import { evidence } from './tsr-evidence.ts'
import { snapshot } from './tsr-grid.ts'
import { libraryPanel } from './tsr-library.ts'
import { explorer } from './tsr-explorer.ts'
import { renderCalls } from './tsr-calls.ts'
import { components } from './tsr-components.ts'
import { emitLean } from '../tensorscript/lean.ts'
import {
  describe,
  dimensions,
  literal,
  compile,
  readProgram,
  evaluate,
  print,
  type Program,
} from '../tensorscript/core.ts'
import { workbench, functionExample, example, pullbackExample } from '../tensorscript/bridge.ts'
import { lab, type Insert } from './lab-kit.ts'

function download(name: string, content: string, type = 'text/plain') {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([content], { type }))
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 3000)
}

export function tsrUI(insert: Insert, openGeometry: (raw: string) => void) {
  const { q } = lab(
    'tsrLab',
    'TensorScript',
    `<div class="controls">
 <button class="prep">Run · Ctrl Enter</button>
 <button class="ricci">Ricci</button><button class="jacobi">Jacobi</button><button class="pullback">Pullback</button><button class="example">Distribution</button>
 <button class="open">Open .tsr / JSON</button>
 <input hidden type="file" accept=".tsr,.json,.txt">
 <button class="save">Save .tsr</button><button class="json">Export JSON</button><button class="lean">Export Lean</button></div>
 <div class="controls"><strong>Definitions</strong>
 <select class="experiment" aria-label="Calculus of definitions experiment">
 <option value="">Choose an experiment…</option><option value="recurrent">Coupled updates</option><option value="memory-angle">Paper XIV · exact lift</option><option value="dissect">Slot dissection</option><option value="field-hessian">Hessian and Laplacian</option><option value="field-flow">Flow and Jacobian</option><option value="film">Geometric integration · Soap film</option><option value="stokes">Stokes · circulation and flux</option><option value="field-forms">Exterior derivative · d²</option><option value="field-metric">Metric and Hessian</option><option value="symbolic-jacobi">Symbolic Jacobi</option><option value="symbolic-leibniz">Symbolic product rule</option><option value="dimension">Dimension ladder</option><option value="dual-composition">Dual arrows</option><option value="trace-free">Trace-free maps</option><option value="nested-jacobi">Nested Jacobi</option>
 <option value="einstein">Einstein · 2G</option><option value="lattice-cost">Lattice costs</option>
 <option value="probe">Dual probe</option></select><button class="backDraft" disabled>Restore source</button></div>
 <div class="libraryPanel"></div><small class="lesson"></small><textarea wrap="off" spellcheck="false" aria-label="TensorScript source" rows="11"></textarea>
 <div class="score" role="alert" style="overflow-wrap:anywhere"></div>
 <div class="fieldView"></div><div class="symbolReplay"></div><div class="controls numericSteps"><strong>Trace</strong><button class="prev" aria-label="Previous step">←</button>
 <select class="steps" aria-label="Inspect calculation" style="max-width:72%"></select>
 <button class="next" aria-label="Next step">→</button></div>
 <div class="dimensionPanel"></div><div class="callNav"></div><div class="definitions"></div><pre class="traceValue" style="max-height:185px" aria-live="polite"></pre><div class="components"></div><div class="controls parents"></div>
 <button hidden class="snapshot">Insert selected values as a sheet</button><button class="send">＋ Insert calculations into Workbench</button>
 <small>Workbench uses three coordinates and pads smaller spaces with zeros. Types and checks stay in TensorScript. Save the source separately to keep the checks.</small>
 <details><summary>Quick start · exact integers</summary>In Jacobi, select a call, then an intermediate value. The Source buttons select the corresponding lines. Functions may call earlier functions. Give each argument a name and a type, then finish with return and end. The JSON export includes your source and comments. In Pullback, follow left to see f(Ax) or right to see (fA)x. Both give 11. Choose g in Trace and select g[2] to see how the second column contributes. Try changing x and run again. Use ^ for an upper index and _ for a lower index. A repeated index pairs a space with its dual. This equality check covers the current inputs.</details>`,
    730,
  )
  const source = q<HTMLTextAreaElement>('textarea'),
    steps = q<HTMLSelectElement>('.steps'),
    file = q<HTMLInputElement>('input[type=file]'),
    status = q('[role=status]'),
    score = q('.score')
  let selectDefinition: ReturnType<typeof explorer> | undefined
  let ir: Program | undefined,
    translation = '',
    result: ReturnType<typeof evaluate>
  let stopReplay: (() => void) | undefined
  function clear(message: string) {
    stopReplay?.()
    stopReplay = undefined
    q('.fieldView').replaceChildren()
    q('.symbolReplay').replaceChildren()
    for (const key of ['.numericSteps', '.traceValue', '.send']) q(key).hidden = false
    q('.snapshot').hidden = true
    ir = undefined
    translation = ''
    steps.replaceChildren()
    q('.callNav').replaceChildren()
    q('.definitions').replaceChildren()
    q('.dimensionPanel').replaceChildren()
    selectDefinition = undefined
    q('.lesson').textContent = ''
    q('.parents').replaceChildren()
    q('.components').replaceChildren()
    q('.traceValue').textContent = ''
    status.textContent = ''
    score.style.color = ''
    score.textContent = message
    for (const selector of ['.prev', '.next', '.send', '.json', '.lean'])
      q(selector).disabled = true
  }
  function inspect(index: number, offset = 0) {
    if (!ir) return
    steps.selectedIndex = index
    selectDefinition?.(index)
    q('.prev').disabled = index === 0
    q('.next').disabled = index === steps.length - 1
    const node = ir.nodes[index],
      check = ir.checks[index - ir.nodes.length]
    const deps = q('.parents')
    deps.replaceChildren()
    const program = ir
    const sheet = q('.snapshot')
    sheet.hidden = node?.kind !== 'tensor' && node?.kind !== 'map'
    sheet.onclick = () => {
      try {
        status.textContent = insert(snapshot(program, node, result))
      } catch (e) {
        status.textContent = (e as Error).message
      }
    }
    renderCalls(q('.callNav'), source, program, node, inspect)
    components(q('.components'), program, result, node, offset)
    const format = (name: string) => {
      const values = result.values[name]
      const n = program.nodes.find((n) => n.name === name)!
      const [rows, cols] = dimensions(program, n)
      if (n.kind === 'tensor')
        return name + ' : ' + describe(program, n) + ' · ' + values.length + ' entries'
      const width = Math.max(...values.map((x) => x.length))
      return (
        name +
        ' : ' +
        describe(program, n) +
        '\n' +
        Array.from({ length: rows }, (_, i) => i * cols)
          .map(
            (i) =>
              '[ ' +
              values
                .slice(i, i + cols)
                .map((x) => x.padStart(width))
                .join('  ') +
              ' ]',
          )
          .join('\n')
      )
    }
    q('.traceValue').textContent = node
      ? (node.wire
          ? 'Free [' +
            node.wire.order.slice(0, node.wire.free).join(', ') +
            '] · Sum [' +
            node.wire.order.slice(node.wire.free).join(', ') +
            ']'
          : node.op) +
        '\n' +
        format(node.name)
      : evidence(program, result, index - program.nodes.length) +
        '\n' +
        format(check.left) +
        '\n' +
        format(check.right)
    const parents = node ? (literal(node.op) ? [] : node.args) : [check.left, check.right]
    for (const name of new Set(parents)) {
      const i = ir.nodes.findIndex((n) => n.name === name)
      const b = document.createElement('button')
      b.textContent = '↖ ' + name + ' · line ' + ir.nodes[i].line
      b.onclick = () => inspect(i)
      deps.append(b)
    }
  }
  function run() {
    clear('')
    try {
      if (/^\s*frame\s+/m.test(source.value)) {
        openGeometry(source.value)
        score.textContent = 'Geometry opened in the Manifold laboratory.'
        return
      }
      if (isGluing(source.value)) {
        const run = glueFields(source.value)
        score.textContent = 'Region check · ' + run.status + ' · ' + (run.output ?? 'no output')
        const pre = document.createElement('pre')
        pre.textContent = JSON.stringify(run.pairs, null, 2)
        const button = document.createElement('button')
        button.textContent = 'Open tensor gluing'
        const text = source.value
        button.onclick = () =>
          document
            .getElementById('bench')!
            .dispatchEvent(new CustomEvent('gluing-workshop', { detail: text }))
        q('.symbolReplay').append(button, pre)
        for (const key of ['.numericSteps', '.traceValue', '.send']) q(key).hidden = true
        q('.json').disabled = false
        return
      }
      if (isGeodesicAtlas(source.value)) {
        const run = geodesicAtlas(source.value)
        score.textContent = run.result?.compatible
          ? 'Compatible at probe'
          : run.result
            ? 'Tensor conflict'
            : 'No active route'
        const pre = document.createElement('pre')
        pre.textContent = JSON.stringify(
          { route: run.route, closure: run.closure, result: run.result },
          null,
          2,
        )
        const button = document.createElement('button')
        button.textContent = 'Open geodesic atlas'
        const text = source.value
        button.onclick = () =>
          document
            .getElementById('bench')!
            .dispatchEvent(new CustomEvent('geodesic-atlas-workshop', { detail: text }))
        q('.symbolReplay').append(button, pre)
        for (const key of ['.numericSteps', '.traceValue', '.send']) q(key).hidden = true
        q('.json').disabled = false
        return
      }
      if (isNeighborhood(source.value)) {
        const run = neighborhood(source.value)
        score.textContent =
          run.plan.rays + ' geodesics · K = ' + run.fan[0].curvature[0].toPrecision(5)
        const pre = document.createElement('pre')
        pre.textContent = JSON.stringify(
          { wavefront: run.circles.at(-1), firstRay: run.fan[0].coefficients },
          null,
          2,
        )
        const button = document.createElement('button')
        button.textContent = 'Open geodesic neighborhood'
        const text = source.value
        button.onclick = () =>
          document
            .getElementById('bench')!
            .dispatchEvent(new CustomEvent('neighborhood-workshop', { detail: text }))
        q('.symbolReplay').append(button, pre)
        for (const key of ['.numericSteps', '.traceValue', '.send']) q(key).hidden = true
        q('.json').disabled = false
        return
      }
      if (isCovariantTaylor(source.value)) {
        const run = covariantTaylor(source.value)
        score.textContent =
          'Covariant order ' + run.plan.order + ' · drift ' + run.drift.toExponential(2)
        const pre = document.createElement('pre')
        pre.textContent = JSON.stringify(
          { coefficients: run.coefficients, endpoint: run.samples.at(-1), routeGap: run.gap },
          null,
          2,
        )
        const button = document.createElement('button')
        button.textContent = 'Open covariant Taylor laboratory'
        const text = source.value
        button.onclick = () =>
          document
            .getElementById('bench')!
            .dispatchEvent(new CustomEvent('covariant-workshop', { detail: text }))
        q('.symbolReplay').append(button, pre)
        for (const key of ['.numericSteps', '.traceValue', '.send']) q(key).hidden = true
        q('.json').disabled = false
        return
      }
      if (isInspection(source.value)) {
        const { results, plan } = inspectField(source.value)
        score.textContent = results.length + ' probes · Taylor order ' + plan.order
        const pre = document.createElement('pre')
        pre.textContent = results
          .map((p) => p.name + ' · max sampled error ' + p.errors[plan.order].toPrecision(5))
          .join('\n')
        const button = document.createElement('button')
        button.textContent = 'Open Local Geometry Inspector'
        const text = source.value
        button.onclick = () =>
          document
            .getElementById('bench')!
            .dispatchEvent(new CustomEvent('inspector-workshop', { detail: text }))
        q('.symbolReplay').append(button, pre)
        for (const key of ['.numericSteps', '.traceValue', '.send']) q(key).hidden = true
        q('.json').disabled = false
        return
      }
      if (isLocal(source.value)) {
        const result = localStudy(source.value)
        score.textContent =
          'Jacobian rank ' + result.patch.rank + ' · ' + result.arcs.length + ' sampled arcs'
        const pre = document.createElement('pre')
        const { grid, ...summary } = result.patch
        pre.textContent = JSON.stringify(summary, null, 2)
        const button = document.createElement('button')
        button.textContent = 'Inspect neighborhood'
        const text = source.value
        button.onclick = () =>
          document
            .getElementById('bench')!
            .dispatchEvent(new CustomEvent('local-workshop', { detail: text }))
        q('.symbolReplay').append(button, pre)
        for (const key of ['.numericSteps', '.traceValue', '.send']) q(key).hidden = true
        q('.json').disabled = false
        return
      }
      if (isTopology(source.value)) {
        const result = topology(source.value)
        score.textContent = 'Gram determinant = ' + result.det.toPrecision(6)
        const pre = document.createElement('pre')
        pre.textContent = JSON.stringify(result, null, 2)
        const button = document.createElement('button')
        button.textContent = 'Open Topology Laboratory'
        const text = source.value
        button.onclick = () =>
          document
            .getElementById('bench')!
            .dispatchEvent(new CustomEvent('eversion-workshop', { detail: text }))
        q('.symbolReplay').append(button, pre)
        for (const key of ['.numericSteps', '.traceValue', '.send']) q(key).hidden = true
        q('.json').disabled = false
        return
      }
      if (isSpacetime(source.value)) {
        const result = spacetime(source.value)
        score.textContent =
          'div G = ' + result.symbolic.divergence + ' · ' + (result.orbit?.stop ?? 'Formal')
        const pre = document.createElement('pre')
        pre.textContent = JSON.stringify(result.symbolic, null, 2)
        const button = document.createElement('button')
        button.textContent = 'Open spacetime laboratory'
        const text = source.value
        button.onclick = () =>
          document
            .getElementById('bench')!
            .dispatchEvent(new CustomEvent('spacetime-workshop', { detail: text }))
        q('.symbolReplay').append(pre, button)
        for (const key of ['.numericSteps', '.traceValue', '.send']) q(key).hidden = true
        q('.json').disabled = false
        return
      }
      if (isMetricChart(source.value)) {
        renderMetric(q('.symbolReplay'), source.value, score)
        for (const key of ['.numericSteps', '.traceValue', '.send']) q(key).hidden = true
        q('.json').disabled = false
        return
      }
      if (isAbstract(source.value)) {
        const closed = renderAbstract(q('.symbolReplay'), source.value, score)
        q('.lean').disabled = !closed
        for (const key of ['.numericSteps', '.traceValue', '.send']) q(key).hidden = true
        q('.json').disabled = false
        return
      }
      if (isFieldSource(source.value)) {
        renderFields(q('.fieldView'), source, compileFields(source.value), score)
        for (const key of ['.numericSteps', '.traceValue', '.send']) q(key).hidden = true
        q('.json').disabled = false
        return
      }
      const p = compile(source.value)
      if (symbolic(p)) {
        if (usesAlgebra(p)) renderAlgebra(q('.symbolReplay'), p, score)
        else stopReplay = renderDerivation(q('.symbolReplay'), source, p, score)
        for (const key of ['.numericSteps', '.traceValue', '.send']) q(key).hidden = true
        ir = p
        q('.json').disabled = false
        return
      }
      result = evaluate(p)
      if (source.value.trim() === functionExample)
        q('.lesson').textContent =
          'One bracket, six calls. Inspect first, second and third at entry [2,1]. Why do they sum to zero? Change sub to add on line 5 and run again.'
      ir = p
      dimensionPanel(q('.dimensionPanel'), source, p, result, steps, run, inspect)
      selectDefinition = explorer(q('.definitions'), source, p, result, inspect)
      for (const node of p.nodes)
        steps.add(
          new Option(
            (node.stack?.[0].line ?? node.line) +
              ' · ' +
              node.name +
              ' · ' +
              describe(p, node) +
              ' · ' +
              node.op,
          ),
        )
      p.checks.forEach(({ left, right, line }, i) =>
        steps.add(
          new Option(
            line +
              ' · ' +
              (p.checks[i].quantifier ?? '') +
              ' ' +
              (result.checks[i] ? 'Pass' : 'Fail') +
              ' · ' +
              left +
              ' = ' +
              right,
          ),
        ),
      )
      const failed = result.checks.findIndex((x) => !x)
      score.textContent =
        p.nodes.length +
        ' nodes · ' +
        (p.checks.length
          ? result.checks.filter(Boolean).length + ' / ' + p.checks.length + ' exact checks passed'
          : 'no assertions')
      inspect(failed < 0 ? steps.length - 1 : p.nodes.length + failed)
      q('.json').disabled = false
      q('.lean').disabled = false
      try {
        translation = workbench(p)
        q('.send').disabled = false
      } catch (e) {
        status.textContent = 'Workbench insertion unavailable · ' + (e as Error).message
      }
    } catch (e) {
      clear((e as Error).message)
    }
  }
  studioFile.register(
    'script',
    () => source.value,
    (raw) => {
      text(raw)
      return () => {
        source.value = raw
        source.dispatchEvent(new Event('input'))
      }
    },
  )
  source.oninput = () => clear('Source changed. Run to refresh the trace.')
  source.onkeydown = (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault()
      run()
    }
  }
  q('.prep').onclick = run
  q('.example').onclick = () => {
    source.value = example
    run()
  }
  steps.onchange = () => inspect(steps.selectedIndex)
  q('.prev').onclick = () => inspect(steps.selectedIndex - 1)
  q('.next').onclick = () => inspect(steps.selectedIndex + 1)
  q('.save').onclick = () => download('experiment.tsr', source.value)
  q('.json').onclick = () => {
    const report =
      ir ??
      (isAbstract(source.value) ||
      isGluing(source.value) ||
      isGeodesicAtlas(source.value) ||
      isNeighborhood(source.value) ||
      isCovariantTaylor(source.value) ||
      isInspection(source.value) ||
      isLocal(source.value) ||
      isTopology(source.value) ||
      isSpacetime(source.value) ||
      isMetricChart(source.value)
        ? mathIR(source.value)
        : fieldReport(source.value))
    download('experiment.json', JSON.stringify(report, null, 2), 'application/json')
  }
  q('.lean').onclick = () => {
    if (isAbstract(source.value)) {
      try {
        download('Cancellation.lean', abstractLean(source.value))
        status.textContent = 'Conditional integer implication exported. Check in Lean separately.'
      } catch (e) {
        status.textContent = String(e)
      }
      return
    }
    if (!ir) return
    try {
      download('experiment.lean', emitLean(ir))
    } catch (e) {
      status.textContent = (e as Error).message
      return
    }
    status.textContent =
      'Exported definitions and ' +
      ir.checks.length +
      ' assertion(s). Run Lean separately to check the file.'
  }
  q('.send').onclick = () => {
    if (translation) status.textContent = insert(translation)
  }
  q('.open').onclick = () => file.click()
  file.onchange = async () => {
    const f = file.files?.[0]
    file.value = ''
    if (!f) return
    try {
      if (f.size > 131072) throw Error('Maximum file size is 128 KiB.')
      const raw = await f.text()
      source.value =
        /\.json$/i.test(f.name) || raw.trimStart().startsWith('{') ? openJSON(JSON.parse(raw)) : raw
      run()
    } catch (e) {
      status.textContent = 'Cannot open file · ' + (e as Error).message
    }
  }
  function openJSON(json: { format?: string }) {
    if (json?.format === 'tensorscript/math-ir/1') return readIR(json).source
    return json?.format === 'tensorscript/fields/1' ? fieldSource(json) : print(readProgram(json))
  }
  q('.pullback').onclick = () => {
    source.value = pullbackExample
    run()
  }
  mountExperiments(
    q<HTMLSelectElement>('.experiment'),
    q<HTMLButtonElement>('.backDraft'),
    source,
    run,
    (key, hint) => {
      if (!ir && isFieldSource(source.value)) q('.lesson').textContent = hint
      if (!ir) return
      if (symbolic(ir)) {
        q('.lesson').textContent = hint
        return
      }
      const i = ir.nodes.findIndex((n) => n.name === key)
      if (i >= 0) inspect(i)
      q('.lesson').textContent = hint
      q<HTMLDetailsElement>('.definitions details').open = true
      if (key === 'actual') q<HTMLButtonElement>('.sweepRun').click()
    },
  )
  q('.ricci').onclick = () => {
    source.value =
      'space V = 2\n# R^i_jkl = delta^i_k delta_jl - delta^i_l delta_jk\nI : V -> V = matrix(1,0,0,1)\ng : [V* V*] = tensor(1,0,0,1)\nP = I[^i,_k] g[_j,_l] -> ^i,_j,_k,_l\nQ = I[^i,_l] g[_j,_k] -> ^i,_j,_k,_l\nR = sub(P,Q)\nRic = R[^i,_j,_i,_l] -> _j,_l\nassert Ric = g'
    run()
    if (ir) {
      inspect(ir.nodes.length - 1)
      q('.lesson').textContent =
        'Inspect Ric[1,1], follow R and change the first two slots. A sheet copies values only.'
    }
  }
  q('.jacobi').onclick = () => {
    source.value = functionExample
    run()
  }
  source.value = functionExample
  libraryPanel(q('.libraryPanel'), source, run)
  run()
}
