import type { abstractReason } from '../tensorscript/abstract.ts'

type Trace = ReturnType<typeof abstractReason>

function save(name: string, content: string) {
  const url = URL.createObjectURL(new Blob([content], { type: 'text/plain' }))
  const a = document.createElement('a')
  a.href = url
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export function renderStages(root: HTMLElement, r: Trace, name: string) {
  root.replaceChildren()
  const data = r.graph.expansion
  const step = data?.steps.find((s) => s.name === name)
  if (!data || !step) return
  root.innerHTML = `<section style="margin:10px 0;padding:12px;border:1px solid #315068;border-radius:8px;background:#0d2032">
<div class="controls"><strong data-title></strong><button data-last>‹</button><button data-advance>Next rule ›</button></div>
<div data-path style="display:flex;gap:4px;flex-wrap:wrap;margin:9px 0"></div>
<div data-caption style="font-size:14px;margin:7px 0"></div>
<div data-products style="max-height:156px;overflow:auto"></div>
<details><summary>Expanded TensorScript</summary><button data-expanded>Save expansion</button><pre style="white-space:pre-wrap;overflow-wrap:anywhere;max-height:230px;overflow:auto"></pre></details></section>`
  const q = (s: string) => root.querySelector<HTMLElement>('[data-' + s + ']')!
  const stages = step.stages
  const buttons = stages.map((stage, i) => {
    const b = document.createElement('button')
    b.textContent = stage.rule.split(' · ')[0] + '  ' + stage.terms.length
    b.style.cssText =
      'flex:' + Math.max(2, stage.terms.length) + ' 1 auto;padding:5px;font-size:12px'
    b.onclick = () => draw(i)
    q('path').append(b)
    return b
  })
  let at = 0
  function draw(i: number) {
    at = i
    const s = stages[i]
    buttons.forEach((b, j) => {
      b.classList.toggle('active', i === j)
      b.setAttribute('aria-pressed', String(i === j))
    })
    const isSeed = i === 0 && stages.length > 1 && s.rule.startsWith('Curvature')
    const total = r.graph.nodes.find((n) => n.name === name)!.terms.length
    q('title').textContent = name + ' · rule ' + (i + 1) + ' / ' + stages.length
    q('caption').textContent =
      s.rule +
      (isSeed
        ? ' · before differentiation'
        : ' · ' + s.terms.length + ' of ' + total + ' signed terms')
    const grid = q('products')
    grid.replaceChildren()
    for (const term of s.terms) {
      const item = document.createElement('div')
      const positive = term.startsWith('+')
      item.style.cssText =
        'font:12px/1.7 Consolas,monospace;overflow-wrap:anywhere;border-left:3px solid ' +
        (positive ? '#58dccf' : '#ffac62') +
        ';padding-left:8px;margin-bottom:3px;color:' +
        (positive ? '#9dece2' : '#ffd0a3')
      item.textContent = term
      grid.append(item)
    }
    grid.scrollTop = 0
  }
  q('last').onclick = () => draw((at + stages.length - 1) % stages.length)
  q('advance').onclick = () => draw((at + 1) % stages.length)
  q('expanded').onclick = () => save('expansion.tsr', data.expanded + '\n')
  root.querySelector('pre')!.textContent = data.expanded
  draw(0)
}
