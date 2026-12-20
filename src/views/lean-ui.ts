import sample from '../../gen_tensor.json'
import exportsForMemory from '../../memory-statements.json'
import { memoryDesk } from './memory-ui.ts'
import { outline, statement, products, type Expr, type Statement } from '../proofs/lean-reader.ts'
const $ = (id: string) => document.getElementById(id)!
function tag(name: string, text = '', cls = '') {
  const e = document.createElement(name)
  e.textContent = text
  e.className = cls
  return e
}
function demo() {
  const box = tag('article', '', 'across')
  box.innerHTML =
    '<label>Illustration · paired exponents</label><h3>Why does the generating function multiply?</h3><p>Here a tensor product adds exponents pairwise. Each cell is one term in the product of two generating polynomials. Select a cell to gather all contributions of the same degree.</p><div class="curveflex">a <input aria-label="Exponents a" value="0 1 2"> b <input aria-label="Exponents b" value="0 1 1"><button>Expand</button></div><div class="monomials"></div><p class="collect"></p><p>The proof inducts on b. The empty list contributes zero. Adding j to the front contributes a new row xʲ gen(x,a). The remaining rows give the product for the tail by induction. Factoring gen(x,a) finishes the step.</p>'
  const inputs = box.querySelectorAll('input')
  const grid = box.querySelector<HTMLElement>('.monomials')!,
    out = box.querySelector('.collect')!
  function expand() {
    grid.replaceChildren()
    const [a, b] = Array.from(inputs, (input) =>
      input.value.trim() ? input.value.trim().split(/\s+/).map(Number) : [],
    )
    if (
      [a, b].some((l) => l.length > 8 || l.some((x) => !Number.isInteger(x) || x < 0 || x > 99))
    ) {
      out.textContent = 'Use at most eight exponents per list, from 0 to 99.'
      return
    }
    const cells = products(a, b)
    grid.style.gridTemplateColumns = 'repeat(' + Math.max(a.length, 1) + ',minmax(74px,1fr))'
    for (const c of cells) {
      const btn = tag('button', a[c.col] + ' + ' + b[c.row] + ' → ' + c.degree)
      btn.onclick = () => {
        Array.from(grid.children).forEach((el, i) =>
          el.classList.toggle('on', cells[i].degree === c.degree),
        )
        out.textContent =
          'Coefficient of x^' +
          c.degree +
          ' = ' +
          cells.filter((t) => t.degree === c.degree).length +
          ' across ' +
          cells.length +
          ' terms.'
      }
      grid.append(btn)
    }
    out.textContent = 'Zero polynomial. At least one list is empty.'
    if (cells.length) (grid.children[Math.floor(cells.length / 2)] as HTMLElement).click()
  }
  box.querySelector('button')!.onclick = expand
  expand()
  return box
}
export function leanReader() {
  const file = $('leanFile') as HTMLInputElement,
    root = $('leanResult')
  function show(data: Statement, local: boolean, research = false) {
    const d = statement(data)
    root.replaceChildren()
    const top = tag('article', '', 'across')
    top.append(
      tag(
        'label',
        research
          ? 'Bundled Lean export · Arithmetic memory'
          : local
            ? 'Bundled Lean export · ATG.Bias'
            : 'Imported metadata · no kernel check in this viewer',
      ),
      tag('h2', d.name),
      tag(
        'p',
        'Lean ' + d.lean + ' · reported axioms: ' + (d.axioms.join(', ') || 'none'),
        d.axioms.includes('sorryAx') ? 'bad' : '',
      ),
      tag('p', d.params.map((x) => x.name + ' ∶ ' + x.type).join('     ·     ')),
      tag('div', d.goal.text, 'claim'),
    )
    const detail = tag('p', 'Select a node to inspect its elaborated type.')
    function tree(e: Expr) {
      const frame = tag('div', '', 'exprnode')
      const btn = tag('button', e.args.length ? e.head : e.text)
      btn.title = e.type
      btn.onclick = () => {
        top.querySelectorAll('button').forEach((b) => b.classList.toggle('on', b === btn))
        detail.textContent =
          e.text + '  ∶  ' + e.type + '   ·   ' + e.head + (e.cut ? ' · children omitted' : '')
      }
      frame.append(btn)
      if (e.args.length) {
        const row = tag('div', '', 'children')
        row.append(...e.args.map(tree))
        frame.append(row)
      }
      return frame
    }
    const stage = tag('div', '', 'exprtree')
    stage.append(tree(d.goal))
    top.append(stage, detail)
    top.append(tag('label', 'Direct theorem references in the same root namespace · up to 32'))
    for (const r of d.references) {
      const ref = tag('details')
      ref.append(tag('summary', r.name), tag('pre', r.type))
      top.append(ref)
    }
    top.append(
      tag(
        'p',
        'This tree follows the conclusion’s explicit applications. References come from the proof term. Their order is not a tactic trace. A JSON file can be altered. Re-run Lean to establish provenance.',
      ),
    )
    root.append(top)
    if (local) root.append(demo())
  }
  function source(raw: string) {
    const ds = outline(raw)
    if (!ds.length) throw Error()
    const card = tag('article', '', 'across'),
      select = document.createElement('select'),
      code = tag('pre'),
      steps = tag('div', '', 'curveflex')
    card.append(
      tag('label', 'Source outline · unverified'),
      tag(
        'p',
        'Named theorem and lemma blocks with common tactic lines. Syntax extensions and nested declarations can confuse this outline. No Lean code is executed.',
      ),
      select,
      steps,
      code,
    )
    for (const d of ds) select.add(new Option(d.name + ' · line ' + d.line))
    function paint() {
      const d = ds[select.selectedIndex]
      steps.replaceChildren()
      code.replaceChildren()
      const lines = d.source.split('\n').map((l, i) => tag('div', i + d.line + '  ' + l))
      code.append(...lines)
      for (const t of d.tactics) {
        const b = tag('button', t.name + ' · ' + t.line)
        b.title = t.text
        b.onclick = () => {
          lines.forEach((l, i) => l.classList.toggle('on', i === t.line - d.line))
          code.scrollTop = lines[t.line - d.line].offsetTop - code.offsetTop
        }
        steps.append(b)
      }
    }
    select.onchange = paint
    paint()
    root.replaceChildren(card)
  }
  $('leanExample').onclick = () => show(sample, true)
  $('leanOpen').onclick = () => file.click()
  file.onchange = async () => {
    const f = file.files?.[0]
    if (!f) return
    try {
      if (f.size > 524288) throw Error()
      const raw = await f.text()
      if (/\.lean$/i.test(f.name)) source(raw)
      else show(JSON.parse(raw), false)
    } catch {
      root.replaceChildren(
        tag(
          'p',
          'Use a Lean file with a named theorem or a lean.statement/1 JSON export up to 512 KiB.',
          'bad',
        ),
      )
    }
    file.value = ''
  }
  const memory = tag('div'),
    openMemory = tag('button', 'Arithmetic memory')
  memory.id = 'memoryDesk'
  openMemory.id = 'memoryMode'
  memory.hidden = true
  $('leanMode').before(openMemory)
  $('leanDesk').before(memory)
  const switchMode = (lean: boolean, study = false) => {
    memory.hidden = !study
    openMemory.classList.toggle('on', study)
    $('leanDesk').hidden = !lean
    $('bilinearDesk').hidden = lean || study
    $('leanMode').classList.toggle('on', lean)
    $('bilinearMode').classList.toggle('on', !lean && !study)
  }
  openMemory.onclick = () => switchMode(false, true)
  memoryDesk(memory, (i) => {
    show(statement(exportsForMemory[i]), false, true)
    switchMode(true)
    $('studio').scrollIntoView()
  })
  $('leanMode').onclick = () => switchMode(true)
  $('bilinearMode').onclick = () => switchMode(false)
  show(sample, true)
}
