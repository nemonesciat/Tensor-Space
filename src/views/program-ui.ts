import { lab, plot, fmt, type Insert } from './lab-kit.ts'
import { execute, lessons, type Step } from '../physics/program.ts'
import { pairSource, type Ket } from '../physics/pair.ts'
export function programUI(insert: Insert, send: (v: Ket) => void) {
  const { q } = lab(
    'programLab',
    'Quantum programs',
    `<div class="controls"><select aria-label="Load example"></select><button class="prep">Run · Ctrl Enter</button><button class="save">Save text</button><button class="load">Open text</button><input hidden type="file" accept=".txt,.tsp"></div>
 <textarea aria-label="Quantum source" rows="7" spellcheck="false"></textarea>
 <div class="score" role="alert"></div>
 <canvas aria-label="Dependency diagram. Choose a step below to inspect its inputs."></canvas>
 <div class="controls"><button class="prev">←</button><select class="steps" aria-label="Inspect step" style="max-width:75%"></select><button class="next">→</button></div>
 <output></output>
 <div class="controls"><button class="show">Explore in Entanglement</button><button class="send">＋ Insert state and correlations</button></div>
 <details><summary>Language and numerical checks</summary>Use tensor or ⊗ with two basis kets or two local gates H, I, ry(degrees). Apply CNOT, CZ or phase(degrees) to a pair. partial_trace(ρ, B) discards B. entropy uses bits. probability(ψ, k) uses k = 0…3 in 00,01,10,11 order. Assertions compare scalars to absolute tolerance 10⁻¹⁰. These are numerical checks. Use # for comments.</details>`,
    765,
  )
  const editor = q<HTMLTextAreaElement>('textarea'),
    menu = q<HTMLSelectElement>('select'),
    steps = q<HTMLSelectElement>('.steps'),
    canvas = q<HTMLCanvasElement>('canvas'),
    file = q<HTMLInputElement>('input')
  const { c, text, dot, line, clear } = plot(canvas, 236)
  let result: Step[] = [],
    selected = -1,
    top = 0
  function inspect(index: number) {
    selected = index
    steps.selectedIndex = index
    const step = result[index],
      v = step.value
    q('.prev').disabled = index === 0
    q('.next').disabled = index === result.length - 1
    q('.send').disabled = q('.show').disabled = v.kind !== 'state'
    clear()
    top = Math.max(0, Math.min(index - 3, result.length - 7))
    for (let i = top; i < Math.min(result.length, top + 7); i++) {
      const y = 20 + (i - top) * 32
      for (const j of result[i].parents) {
        const start = 20 + (j - top) * 32,
          x = 12 + (i % 5) * 10
        line(
          [
            [71, start],
            [x, start],
            [x, y],
            [71, y],
          ],
          i === index ? '#ffc079' : '#456885',
          1.7,
        )
      }
      c.fillStyle = i === index ? '#18504f' : '#152e44'
      c.fillRect(71, y - 13, 275, 26)
      dot([71, y], 3, result[i].passed === false ? '#ff8789' : '#84ebd9')
      const s = result[i]
      text(
        (s.passed === undefined ? s.line : s.passed ? '✓' : '×') + '  ' + s.label.slice(0, 28),
        80,
        y + 5,
        s.passed === false ? '#ff999e' : '#cff9ef',
      )
    }
    const deps = ' · Inputs ' + (step.parents.map((i) => result[i].line).join(', ') || '—')
    text('Line ' + step.line + ' · ' + v.kind, 367, 25)
    if ('data' in v) {
      const cols = v.kind === 'density' ? 4 : v.kind === 'reduced' ? 2 : v.data.length
      const unit = 244 / cols
      v.data.forEach(([a, b], i) => {
        const x = 370 + (i % cols) * unit,
          y = 40 + Math.floor(i / cols) * 45
        c.fillStyle =
          'hsl(' +
          (172 + (Math.atan2(b, a) * 180) / Math.PI) +
          ' 56% ' +
          (12 + 35 * Math.hypot(a, b)) +
          '%)'
        c.fillRect(x, y, unit - 3, 42)
        text(fmt(a).slice(0, 7), x + 3, y + 16, 'white')
        text(fmt(b).slice(0, 6) + 'i', x + 3, y + 34, 'white')
      })
      if (v.kind === 'state')
        v.data.forEach(([a, b], i) => {
          const x = 370 + i * 61,
            p = a * a + b * b
          c.fillStyle = '#66edcf'
          c.fillRect(x, 182 - 82 * p, 57, 82 * p)
          text(['00', '01', '10', '11'][i], x + 16, 202)
          text(fmt(p), x, 222)
        })
    } else if ('ops' in v) text(v.ops.map((o) => o.join(' ')).join(' → ') || 'Identity', 370, 104)
    else text('n' in v ? String(v.n) : v.axis, 370, 104)
    q('output').textContent =
      step.label + deps + (step.passed === undefined ? '' : step.passed ? ' · passed' : ' · FAILED')
  }
  function clearResults(msg: string) {
    clear()
    result = []
    selected = -1
    steps.replaceChildren()
    for (const id of ['.prev', '.next', '.show', '.send']) q(id).disabled = true
    q('.score').textContent = msg
    q('output').textContent = ''
    q('[role=status]').textContent = ''
  }
  function run() {
    clearResults('')
    try {
      const r = execute(editor.value)
      result = r.steps
      result.forEach((s, i) => steps.add(new Option(s.line + ' · ' + s.label, String(i))))
      const failed = result.filter((s) => s.passed === false)
      q('.score').textContent = failed.length
        ? 'Failed checks on line ' + failed.map((s) => s.line).join(', ')
        : result.length +
          ' steps · ' +
          result.filter((s) => s.passed).length +
          ' numerical checks passed'
      inspect(failed.length ? result.indexOf(failed[0]) : r.selected)
    } catch (e) {
      clearResults((e as Error).message)
    }
  }
  canvas.onclick = (e) => {
    const r = canvas.getBoundingClientRect(),
      i = top + Math.floor((((e.clientY - r.top) * 236) / r.height - 4) / 32)
    if (e.clientX - r.left < r.width * 0.55 && result[i]) inspect(i)
  }
  steps.onchange = () => inspect(steps.selectedIndex)
  q('.prev').onclick = () => inspect(selected - 1)
  q('.next').onclick = () => inspect(selected + 1)
  q('.prep').onclick = run
  editor.oninput = () => clearResults('Run to update the diagram.')
  editor.onkeydown = (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault()
      run()
    }
  }
  q('.show').onclick = () => {
    const v = result[selected].value
    if (v.kind === 'state') send(v.data)
  }
  q('.send').onclick = () => {
    const v = result[selected].value
    if (v.kind === 'state') q('[role=status]').textContent = insert(pairSource(v.data))
  }
  q('.save').onclick = () => {
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([editor.value], { type: 'text/plain' }))
    a.download = 'quantum.tsp'
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 3000)
  }
  q('.load').onclick = () => file.click()
  file.onchange = async () => {
    const f = file.files?.[0]
    file.value = ''
    if (!f) return
    if (f.size > 48000) {
      clearResults('File exceeds 48 KB.')
      return
    }
    editor.value = await f.text()
    run()
  }
  lessons.forEach(([title], i) => menu.add(new Option(title, String(i))))
  menu.onchange = () => {
    editor.value = lessons[+menu.value][1]
    run()
  }
  editor.value = lessons[0][1]
  run()
}
