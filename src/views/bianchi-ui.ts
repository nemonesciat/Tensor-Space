import { renderStages } from './connection-stages.ts'
import { connectionExamples } from '../tensorscript/connection-examples.ts'
import { abstractLean } from '../tensorscript/abstract-lean.ts'
import { lab } from './lab-kit.ts'
import { abstractReason } from '../tensorscript/abstract.ts'
import { bianchiExamples } from '../tensorscript/bianchi.ts'

type Trace = ReturnType<typeof abstractReason>
type Sum = Trace['residual']
const colors = ['#61e3da', '#ffc16a', '#c099ff']
const text = (a: Sum) => a.map((c) => c.coefficient + ' × ' + c.term).join('\n') || '0'
const label = (c: Trace['contributions'][number]) =>
  (c.weight === 1 ? '' : c.weight + ' × ') + c.name

// Each independent formal product receives a fixed direction in the preview.
// Draw exact cumulative totals independently to avoid accumulating screen drift.
function preview(r: Trace, count: number, angle: number) {
  const directions = new Map<string, number>()
  function project(sum: Sum) {
    let x = 0,
      y = 0
    for (const { term, coefficient } of sum) {
      if (!directions.has(term)) directions.set(term, directions.size * angle + 0.32)
      const theta = directions.get(term)!,
        [n, d = 1] = coefficient.split('/').map(Number)
      x += (Math.cos(theta) * n) / d
      y += (Math.sin(theta) * n) / d
    }
    return [x, y]
  }
  const points = [[0, 0], ...r.contributions.map((c) => project(c.partial))]
  const x = points.map((p) => p[0]),
    y = points.map((p) => p[1])
  const cx = (Math.min(...x) + Math.max(...x)) / 2,
    cy = (Math.min(...y) + Math.max(...y)) / 2
  const scale = Math.min(
    450 / (Math.max(...x) - Math.min(...x)),
    202 / (Math.max(...y) - Math.min(...y)),
    1e6,
  )
  const screen = points.map(([a, b]) => [260 + (a - cx) * scale, 133 - (b - cy) * scale])
  let svg =
    '<svg role="img" aria-label="Cumulative symbolic coefficients projected onto a plane" viewBox="0 0 520 266" style="display:block;width:100%;background:#091526;border-radius:10px">'
  for (let i = 0; i < 520; i += 26)
    svg += '<path d="M' + i + ' 0v266 M0 ' + i + 'h520" stroke="#142940"/>'
  const [ox, oy] = screen[0]
  for (let i = 0; i < screen.length - 1; i++) {
    const [a, b] = screen[i],
      [u, v] = screen[i + 1],
      length = Math.hypot(u - a, v - b),
      theta = (Math.atan2(v - b, u - a) * 180) / Math.PI
    const offset = screen.length === 3 ? 4 : 0
    svg +=
      '<g transform="translate(' +
      a +
      ' ' +
      b +
      ') rotate(' +
      theta +
      ') translate(0 ' +
      offset +
      ')" opacity="' +
      (i < count ? 1 : 0.17) +
      '" fill="' +
      colors[i % 3] +
      '">'
    if (length > 10)
      svg +=
        '<rect y="-1.8" width="' +
        (length - 9) +
        '" height="3.6"/><path transform="translate(' +
        length +
        ' 0)" d="M0 0L-12 -6V6Z"/>'
    else svg += '<circle r="5"/>'
    svg += '</g>'
  }
  const [ex, ey] = screen[count]
  if (count === r.contributions.length && !r.closed)
    svg +=
      '<path d="M' +
      ex +
      ' ' +
      ey +
      ' L' +
      ox +
      ' ' +
      oy +
      '" stroke="#ff887f" stroke-dasharray="4 5" stroke-width="2"/>'
  return (
    svg +
    '<circle cx="' +
    ox +
    '" cy="' +
    oy +
    '" r="8" stroke="white" fill="none"/><circle cx="' +
    ex +
    '" cy="' +
    ey +
    '" r="4" fill="white"/></svg>'
  )
}

export function renderAbstract(root: HTMLElement, source: string, status: HTMLElement) {
  const r = abstractReason(source)
  root.innerHTML = `<div data-picture></div><div class="controls" data-steps></div>
<div class="controls"><button data-prev>‹</button><button data-next>Next term ›</button><button data-all>Sum all</button><button data-turn>Change projection</button></div>
<small>White ring · origin　 Dot · running sum　 Dashed red · final gap. Only the exact coefficients decide closure.</small>
<div data-stages></div><p data-summary></p><div style="max-height:270px;overflow:auto"><table data-ledger style="font:12px monospace;width:100%;border-spacing:3px"></table></div>
<small>Teal · positive　 Amber · negative　 $1, $2 · renamed dummy indices</small>
<details><summary>Exact running sum</summary><pre data-partial style="white-space:pre-wrap;overflow-wrap:anywhere"></pre></details>
<details><summary>Assumptions and generated relations</summary><pre data-rules style="white-space:pre-wrap;overflow-wrap:anywhere;max-height:240px;overflow:auto"></pre></details>`
  const q = (name: string) => root.querySelector<HTMLElement>('[data-' + name + ']')!
  const parts = r.contributions
  let count = parts.length,
    angle = 1.44
  status.textContent =
    (r.closed ? 'Closed · exact zero' : 'Open · ' + r.residual.length + ' residual products') +
    '   /   ' +
    r.products +
    ' products · ' +
    r.rank +
    ' independent relations'
  status.style.color = r.closed ? '#70eaca' : '#ffb578'
  const lines = (r.graph.expansion?.expanded ?? source).split(/\r?\n/)
  q('rules').textContent =
    r.graph.rules.map((a) => a.line + '  ' + lines[a.line - 1]).join('\n') +
    '\n\n' +
    r.relations.map((a) => 'Line ' + a.line + ' · sum = 0\n' + text(a.terms)).join('\n\n')
  const buttons = parts.map((p, i) => {
    const b = document.createElement('button')
    b.textContent = label(p)
    b.style.color = colors[i % 3]
    b.onclick = () => draw(i + 1)
    q('steps').append(b)
    return b
  })
  function draw(n: number) {
    count = n
    buttons.forEach((b, i) => b.classList.toggle('active', i === n - 1))
    q('picture').innerHTML = preview(r, n, angle)
    const current = parts[n - 1],
      sum = current.partial
    q('summary').textContent =
      'Step ' +
      n +
      ' / ' +
      parts.length +
      ' · ' +
      label(current) +
      ' · ' +
      sum.length +
      ' products remain'
    renderStages(q('stages'), r, current.name)
    q('partial').textContent = text(sum)
    const table = q('ledger') as HTMLTableElement
    table.replaceChildren()
    const terms = [...new Set(parts.flatMap((p) => p.normal.map((t) => t.term)))]
    const header = table.insertRow()
    for (const title of ['Reduced product', ...parts.map(label), 'Sum'])
      header.insertCell().textContent = title
    for (const term of terms) {
      const row = table.insertRow()
      const name = row.insertCell()
      name.textContent = term
      name.style.minWidth = '132px'
      for (const [i, list] of [...parts.map((p) => p.normal), sum].entries()) {
        const cell = row.insertCell(),
          c = list.find((v) => v.term === term)?.coefficient
        cell.textContent = c || '·'
        cell.style.cssText =
          'text-align:center;padding:5px;opacity:' +
          (i >= n && i < parts.length ? 0.25 : 1) +
          ';background:' +
          (!c ? '#122138' : c.startsWith('-') ? '#78422c' : '#116460')
      }
    }
  }
  q('prev').onclick = () => draw(Math.max(1, count - 1))
  q('next').onclick = () => draw((count % parts.length) + 1)
  q('all').onclick = () => draw(parts.length)
  q('turn').onclick = () => {
    angle += 0.74
    draw(count)
  }
  draw(count)
  return r.closed
}
export function bianchiUI() {
  const { q, open } = lab(
    'bianchiLab',
    'Bianchi · Covariant differentiation',
    `
<div class="controls"><select data-case aria-label="Bianchi experiment"></select><button data-drop>Remove premise</button><button data-reset>Restore</button><button class="prep" data-run>Run proof</button><button data-save>Save .tsr</button><button data-lean>Export Lean</button></div>
<p data-hint></p><strong data-status aria-live="polite"></strong>
<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,420px),1fr));gap:18px;margin-top:12px">
<div data-trace style="min-width:0"></div>
<div><strong>TensorScript · abstract indices</strong><textarea data-source aria-label="Abstract source" spellcheck="false" style="display:block;width:100%;height:480px;max-height:60vh;box-sizing:border-box;font:13px/1.65 Consolas,monospace;margin:10px 0"></textarea>
<small>Ctrl + Enter to run. A cyclic rule sets the sum of three rotations to zero. Connection programs generate derivative stages automatically. Lean export checks the resulting integer implication under the listed relations. Check the file separately. Geometry and translation remain external.</small></div></div>`,
    1190,
  )
  const source = q<HTMLTextAreaElement>('[data-source]'),
    choice = q<HTMLSelectElement>('[data-case]'),
    status = q('[data-status]'),
    trace = q('[data-trace]')
  const examples = [...bianchiExamples, ...connectionExamples]
  examples.forEach((e, i) => choice.add(new Option(i + 1 + ' · ' + e.title, String(i))))
  function clear() {
    q('[data-lean]').disabled = true
    trace.replaceChildren()
    status.style.color = ''
    status.textContent = 'Edited · run to update'
  }
  function run() {
    clear()
    try {
      q('[data-lean]').disabled = !renderAbstract(trace, source.value, status)
    } catch (e) {
      status.textContent = String(e)
    }
  }
  function load() {
    const e = examples[choice.selectedIndex]
    q('[data-drop]').textContent = choice.selectedIndex === 7 ? 'Omit term' : 'Remove premise'
    source.value = e.source
    q('[data-hint]').textContent = e.hint
    q('[data-drop]').disabled = false
    run()
  }
  choice.onchange = load
  q('[data-drop]').onclick = () => {
    const premise = examples[choice.selectedIndex].remove
    if (choice.selectedIndex === 7 && source.value.includes(premise)) {
      source.value = source.value.replace(premise, '')
      q('[data-drop]').disabled = true
      run()
      return
    }
    const lines = source.value.split('\n'),
      index = lines.findIndex((line) => line.trim() === premise)
    if (index < 0) {
      status.textContent = 'Restore the original premise to try this change.'
      return
    }
    lines[index] = '# ' + premise
    source.value = lines.join('\n')
    q('[data-drop]').disabled = true
    run()
  }
  q('[data-reset]').onclick = load
  q('[data-run]').onclick = run
  q('[data-lean]').onclick = () => {
    try {
      download('Cancellation.lean', abstractLean(source.value))
    } catch (e) {
      status.textContent = String(e)
    }
  }
  q('[data-save]').onclick = () => download('bianchi.tsr', source.value)
  function download(name: string, content: string) {
    const url = URL.createObjectURL(new Blob([content], { type: 'text/plain' }))
    const a = document.createElement('a')
    a.href = url
    a.download = name
    a.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }
  source.oninput = clear
  source.onkeydown = (e) => {
    if (e.ctrlKey && e.key === 'Enter') {
      e.preventDefault()
      run()
    }
  }
  function show(index: number) {
    if (source.value === examples[choice.selectedIndex].source) {
      choice.selectedIndex = index
      load()
    }
    open()
  }
  document.getElementById('bench')!.addEventListener('bianchi-workshop', () => show(0))
  document
    .getElementById('bench')!
    .addEventListener('connection-workshop', () => show(bianchiExamples.length + 1))
  load()
}
