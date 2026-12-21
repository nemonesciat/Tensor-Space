import { lab } from './lab-kit.ts'
import { renderMetric, divergenceView } from './metric-trace.ts'
import { metricExamples } from '../tensorscript/metric-examples.ts'

export function einsteinUI() {
  const { open, q } = lab(
    'einsteinStudio',
    'Metric geometry · Einstein divergence',
    `
<div class="controls"><select data-case aria-label="Choose metric"></select><button class="prep" data-run>Derive</button><button data-compare>Compare Ricci</button><button data-reset>Restore</button><button data-save>Save .tsr</button></div>
<p data-hint></p>
<strong data-status aria-live="polite"></strong>
<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,430px),1fr));gap:24px;margin-top:12px">
<section style="min-width:0"><strong>01　Metric · symmetric entries</strong><div data-sheet style="display:grid;gap:4px;margin:12px 0"></div>
<textarea data-code aria-label="Metric TensorScript" spellcheck="false" style="box-sizing:border-box;width:100%;height:148px;font:13px/1.6 Consolas,monospace"></textarea>
<small>Ctrl + Enter to derive · two to four coordinates · integer polynomials with explicit multiplication. The grid mirrors off-diagonal edits.</small>
<div data-div style="margin-top:16px"></div></section>
<section style="min-width:0"><strong>02　Follow the derivation</strong><div data-trace></div>
<details><summary>Evidence and limits</summary><p>All identities are checked on the domain det g ≠ 0 for this metric. The entries are rational functions. Intermediate polynomials, including (2 det g)⁵, must fit degree 32 and 128 monomials. This calculation supplies no general proof or Lean certificate.</p></details>
</section></div>`,
    1220,
  )
  const choice = q<HTMLSelectElement>('[data-case]'),
    code = q<HTMLTextAreaElement>('[data-code]'),
    sheet = q('[data-sheet]'),
    status = q('[data-status]'),
    compare = q('[data-compare]')
  metricExamples.forEach((e, i) => choice.add(new Option(e.title, String(i))))
  function clear() {
    q('[data-trace]').replaceChildren()
    q('[data-div]').replaceChildren()
    status.style.color = ''
    status.textContent = 'Edited · derive to update'
    compare.disabled = true
  }
  function run() {
    clear()
    try {
      const trace = renderMetric(q('[data-trace]'), code.value, status)
      divergenceView(q('[data-div]'), trace)
      const r = trace.r,
        n = r.vars.length
      compare.textContent = r.target === 'einstein' ? 'Compare Ricci' : 'Restore Einstein'
      compare.disabled = false
      sheet.replaceChildren()
      sheet.style.gridTemplateColumns = 'repeat(' + n + ',minmax(0,1fr))'
      const inputs = r.entries.map((s, k) => {
        const input = document.createElement('input')
        input.value = s
        input.title = 'g[' + r.vars[Math.floor(k / n)] + ', ' + r.vars[k % n] + ']'
        input.setAttribute('aria-label', input.title)
        input.style.cssText =
          'text-align:center;min-width:0;width:100%;box-sizing:border-box;font:13px monospace'
        input.oninput = () => {
          clear()
          inputs[(k % n) * n + Math.floor(k / n)].value = input.value
          const lines = code.value.split('\n')
          const line = lines.findIndex((row) => /^\s*g\s*=/.test(row))
          if (line >= 0) {
            const comment = lines[line].indexOf('#')
            lines[line] =
              'g = metric(' +
              r.chart +
              '; ' +
              inputs.map((x) => x.value).join(', ') +
              ')' +
              (comment < 0 ? '' : ' ' + lines[line].slice(comment))
            code.value = lines.join('\n')
          }
        }
        sheet.append(input)
        return input
      })
    } catch (e) {
      status.textContent = String(e)
    }
  }
  function load() {
    const example = metricExamples[choice.selectedIndex]
    code.value = example.source
    q('[data-hint]').textContent = example.hint
    run()
  }
  code.oninput = () => {
    clear()
    sheet.replaceChildren()
  }
  code.onkeydown = (e) => {
    if (e.ctrlKey && e.key === 'Enter') {
      e.preventDefault()
      run()
    }
  }
  compare.onclick = () => {
    const previous = Array.from(
      q('[data-trace]').querySelectorAll<HTMLInputElement>('[data-probe] input'),
      (x) => x.value,
    )
    const axis = q<HTMLSelectElement>('[data-axis]').selectedIndex
    code.value = code.value.replace(
      /^(\s*[A-Za-z]\w*\s*=\s*)(einstein|ricci)(?=\(\s*g\s*\))/m,
      (_, lhs, op) => lhs + (op === 'einstein' ? 'ricci' : 'einstein'),
    )
    run()
    const fields = q('[data-trace]').querySelectorAll<HTMLInputElement>('[data-probe] input')
    fields.forEach((input, i) => (input.value = previous[i]))
    if (fields.length) {
      q<HTMLSelectElement>('[data-axis]').selectedIndex = axis
      fields[0].dispatchEvent(new Event('change'))
    }
  }
  q('[data-run]').onclick = run
  q('[data-reset]').onclick = load
  choice.onchange = load
  q('[data-save]').onclick = () => {
    const url = URL.createObjectURL(new Blob([code.value], { type: 'text/plain' })),
      a = document.createElement('a')
    a.href = url
    a.download = 'metric-chart.tsr'
    a.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }
  document.getElementById('bench')!.addEventListener('metric-einstein-workshop', open)
  load()
}
