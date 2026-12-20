import { lab } from './lab-kit.ts'
import { compile, coordinates, type Program } from '../tensorscript/core.ts'
import { tensorIR, mathIR } from '../tensorscript/ir.ts'
import { algebra } from '../tensorscript/algebra.ts'
import { algebraExamples } from '../tensorscript/algebra-examples.ts'

const layout = `<div class="controls" data-chain></div>
<div data-formula style="margin:12px 0;color:#a5c2da"></div>
<div class="controls"><button data-back>‹</button><span data-page></span><button data-forward>›</button><small>Terms per component · select a cell</small></div>
<div data-grid style="display:grid;gap:4px;margin:10px 0"></div>
<strong data-label></strong><pre data-poly style="white-space:pre-wrap;overflow-wrap:anywhere;max-height:240px;overflow:auto"></pre>
<details><summary>Graph record · mathematical IR</summary><pre data-ir style="max-height:240px;overflow:auto"></pre></details>`

export function renderAlgebra(root: HTMLElement, p: Program, status: HTMLElement) {
  const result = algebra(p),
    ir = tensorIR(p)
  root.innerHTML = layout
  const field = (key: string) => root.querySelector<HTMLElement>('[data-' + key + ']')!
  const chain = field('chain')
  const total = result.checks.length
  status.textContent =
    (total
      ? result.checks
          .map(
            (c) =>
              c.left +
              ' = ' +
              c.right +
              ' · ' +
              (c.closed
                ? 'Zero residual'
                : 'Open · ' + c.residual.reduce((s, v) => s + v.terms, 0) + ' residual terms'),
          )
          .join('  /  ')
      : 'No equalities requested') +
    ' · ' +
    result.assumptions.length +
    ' signed swaps · ' +
    ir.spaces.map((s) => s.name + ' = ' + s.dimension).join(', ')
  const records = result.nodes.map((n, i) => ({ ...n, node: ir.nodes[i], check: false }))
  for (const c of result.checks)
    records.push({
      name: 'Δ ' + c.left + ' − ' + c.right,
      node: ir.nodes.find((n) => n.name === c.left)!,
      components: c.residual,
      check: true,
    })
  const buttons = records.map(({ name }, i) => {
    const b = document.createElement('button')
    b.textContent = name
    b.onclick = () => select(i, 0)
    chain.append(b)
    return b
  })
  function select(index: number, start: number) {
    const { name, node, components, check } = records[index]
    buttons.forEach((b, i) => b.classList.toggle('active', i === index))
    const cols = node.shape.at(-1) ?? 1,
      size = 8 * cols
    field('formula').textContent =
      (check ? name : node.name + ' ← ' + node.op + '(' + node.args.join(', ') + ')') +
      '   ·   ' +
      (node.axes.join(' ⊗ ') || 'Int') +
      '   ·   ' +
      components.reduce((s, c) => s + c.terms, 0) +
      ' terms'
    field('ir').textContent = JSON.stringify(
      check ? ir.checks.filter((c) => c.left === node.name) : node,
      null,
      2,
    )
    const grid = field('grid')
    grid.replaceChildren()
    grid.style.gridTemplateColumns = 'repeat(' + cols + ', minmax(0,1fr))'
    field('page').textContent =
      start + 1 + '–' + Math.min(start + size, components.length) + ' / ' + components.length
    field('back').hidden = start === 0
    field('forward').hidden = start + size >= components.length
    field('back').onclick = () => select(index, start - size)
    field('forward').onclick = () => select(index, start + size)
    const peak = components.reduce((m, c) => Math.max(m, c.terms), 1)
    for (const [j, c] of components.slice(start, start + size).entries()) {
      const b = document.createElement('button'),
        at = coordinates(node.shape, start + j).map((x) => x + 1)
      b.title = name + (at.length ? '[' + at.join(',') + ']' : '')
      b.textContent = String(c.terms)
      b.style.cssText =
        'padding:7px 0;min-width:0;font:12px monospace;background:' +
        (c.terms
          ? 'rgba(' +
            (check ? '207,110,41,' : '18,150,143,') +
            (0.23 + (0.62 * c.terms) / peak) +
            ')'
          : '#122238')
      b.onclick = () => {
        for (const other of grid.querySelectorAll('button')) other.style.outline = ''
        b.style.outline = '2px solid #ffcc79'
        field('label').textContent = b.title + ' · ' + c.terms + ' terms'
        field('poly').textContent = c.text
        field('poly').scrollTop = 0
      }
      grid.append(b)
    }
    grid.querySelectorAll('button')[
      Math.max(
        0,
        components.slice(start, start + size).findIndex((c) => c.terms),
      )
    ].click()
  }
  select(records.length - 1, 0)
}

export function algebraUI() {
  const { q, open } = lab(
    'algebraLab',
    'Tensor algebra · Component explorer',
    `
<div class="controls"><select data-case aria-label="Experiment"><option>01　Signed cancellation</option><option>02　Raise both indices</option><option>03　Coupled fields</option></select>
<button data-change></button><button data-reset>Restore example</button><button class="prep" data-run>Run algebra</button><button data-export>Save IR</button></div>
<p data-hint></p>
<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,365px),1fr));gap:18px">
<div><textarea spellcheck="false" data-script aria-label="TensorScript source" style="box-sizing:border-box;width:100%;height:460px;max-height:57vh;font:13px/1.6 Consolas,monospace"></textarea>
<p>Ctrl + Enter to run · edits stay in this lab. Save IR includes the source and graph.</p></div>
<div style="min-width:0"><strong data-result aria-live="polite"></strong><div data-terms></div></div></div>
<details><summary>What counts as evidence?</summary>Zero means every integer polynomial coefficient cancels at these dimensions under the declared swaps. Δ displays left minus right. Component labels start at one. A zero trace alone does not make the tensor zero. These pointwise examples supply no equations of motion or Lean certificate.</details>`,
    1140,
  )
  const script = q<HTMLTextAreaElement>('[data-script]'),
    picker = q<HTMLSelectElement>('[data-case]'),
    status = q('[data-result]'),
    out = q('[data-terms]'),
    save = q('[data-export]'),
    change = q('[data-change]')
  function clear() {
    save.disabled = true
    status.textContent = 'Edited · run to recompute'
    out.replaceChildren()
  }
  function run() {
    clear()
    try {
      renderAlgebra(out, compile(script.value), status)
      save.disabled = false
    } catch (e) {
      status.textContent = String(e)
    }
  }
  function load() {
    const i = picker.selectedIndex
    script.value = algebraExamples[i]
    change.textContent = i ? 'Try dimension 3' : 'Remove symmetry of S'
    change.disabled = false
    q('[data-hint]').textContent = [
      'Inspect F[1,2] and F[2,1]. Why do the two contributions to Q cancel? Remove symmetry to expose the missing condition.',
      'Inspect U, then T. Both indices of F are raised by h. Trace T = (4 − dim V) tr P. Keep the factor four and change the dimension.',
      'Follow three two-forms through C and K into H. Compare P with T. Change the dimension of V while W stays fixed.',
    ][i]
    run()
  }
  picker.onchange = load
  q('[data-reset]').onclick = load
  change.onclick = () => {
    const next = script.value.replace(
      picker.selectedIndex ? 'V = 4' : 'assume symmetric(S,1,2)',
      picker.selectedIndex ? 'V = 3' : '',
    )
    if (next === script.value) {
      status.textContent = 'Restore the example to try this change.'
      return
    }
    script.value = next
    change.disabled = true
    run()
  }
  q('[data-run]').onclick = run
  script.oninput = clear
  script.onkeydown = (e) => {
    if (e.ctrlKey && e.key === 'Enter') {
      e.preventDefault()
      run()
    }
  }
  save.onclick = () => {
    const url = URL.createObjectURL(
      new Blob([JSON.stringify(mathIR(script.value, 'tensor'), null, 2)], {
        type: 'application/json',
      }),
    )
    const a = document.createElement('a')
    a.href = url
    a.download = 'tensor.math-ir.json'
    a.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }
  document.getElementById('bench')!.addEventListener('algebra-workshop', open)
  load()
}
