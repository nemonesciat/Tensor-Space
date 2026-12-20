import { prove, scripts } from './statements.ts'
import { classic, modify, modifiers } from './sculpt.ts'
import type { NodeResult } from './schematic.ts'
export type Session = {
  node: NodeResult
  nodes: NodeResult[]
  source: string
  t: number
  append: (lines: string[], name: string) => void
}
export const el = (tag: string, text = '') => {
  const e = document.createElement(tag)
  e.textContent = text
  return e
}
export function button(label: string, action: () => void) {
  const b = document.createElement('button')
  b.textContent = label
  b.onclick = action
  return b
}
export function choose(options: string[], action: () => void) {
  const s = document.createElement('select')
  for (const v of options) s.add(new Option(v, v))
  s.onchange = action
  return s
}
export function heat(box: HTMLElement, v: number[], cols: number) {
  const grid = el('div')
  grid.className = 'tileGrid'
  grid.style.gridTemplateColumns = 'repeat(' + cols + ',1fr)'
  const peak = Math.max(1e-14, ...v.map(Math.abs))
  v.forEach((x, i) => {
    const cell = el('span', v.length <= 36 ? String(+x.toPrecision(3)) : '')
    cell.style.background =
      'rgba(' +
      (x < 0 ? '255,174,106' : '86,223,244') +
      ',' +
      (0.06 + (0.9 * Math.abs(x)) / peak) +
      ')'
    cell.title = '(' + (Math.floor(i / cols) + 1) + ', ' + ((i % cols) + 1) + ') = ' + x
    grid.append(cell)
  })
  box.replaceChildren(grid)
}
type Tool = (box: HTMLElement, session: Session) => void
function sculpt(box: HTMLElement, { node, nodes, append }: Session) {
  const sheets = nodes.filter((n) => n.axes)
  if (!sheets.length) {
    box.append(el('p', 'Start with Examples → Riemann to Weyl, or add a tensor sheet.'))
    return
  }
  const target = choose(
    sheets.map((n) => n.name),
    start,
  )
  if (node.axes) target.value = node.name
  const list = el('div'),
    view = el('div'),
    status = el('p'),
    area = el('div')
  area.className = 'duo'
  area.append(list, view)
  let stack: { op: string; on: boolean }[] = []
  const add = choose(Object.keys(modifiers), () => {})
  Array.from(add.options).forEach((o) => (o.text = modifiers[o.value]))
  const commit = button('Add stages to diagram', () => {
    const lines: string[] = []
    let last = target.value,
      k = 1
    for (const { op, on } of stack)
      if (on) {
        while (nodes.some((n) => n.name === 'Stage' + k)) k++
        const name = 'Stage' + k++
        lines.push(name + ' = ' + op + '(' + last + ')')
        last = name
      }
    append(lines, last)
  })
  box.append(
    el('h2', 'Tensor sculpting'),
    el(
      'p',
      'Toggle and reorder projections. Each enabled step becomes an editable node. Cyan is positive, amber negative.',
    ),
    target,
    add,
    button('＋ Modifier', () => {
      if (stack.length < 20) stack.push({ op: add.value, on: true })
      render()
    }),
    button('Reset', start),
    area,
    status,
    commit,
  )
  function start() {
    stack = (
      sheets.find((s) => s.name === target.value)!.axes!.sizes.join() === '4,4,4,4'
        ? classic
        : ['sym12']
    ).map((op) => ({ op, on: true }))
    render()
  }
  function render() {
    const n = sheets.find((s) => s.name === target.value)!
    let v = n.value,
      error = ''
    list.replaceChildren()
    stack.forEach(({ op, on }, i) => {
      const line = el('div')
      const move = (j: number) => {
        if (stack[j]) {
          ;[stack[j], stack[i]] = [stack[i], stack[j]]
          render()
        }
      }
      line.append(
        button((on ? '✓ ' : '○ ') + modifiers[op], () => {
          stack[i].on = !on
          render()
        }),
        button('↑', () => move(i - 1)),
        button('↓', () => move(i + 1)),
        button('×', () => {
          stack.splice(i, 1)
          render()
        }),
      )
      if (on && !error)
        try {
          v = modify(n.axes!, v, op)
          line.append(el('small', '  ‖T‖ = ' + Math.hypot(...v).toPrecision(4)))
        } catch (e) {
          error = (e as Error).message
        }
      list.append(line)
    })
    const path = stack.filter((s) => s.on).map((s) => s.op)
    const canonical =
      n.value.length === 256 &&
      n.axes!.sizes.every((x) => x === 4) &&
      path.every((x, i) => x === classic[i] || (i === 4 && x === 'weylL'))
    status.textContent =
      error ||
      (canonical
        ? 'Independent components · ' +
          [256, 96, 36, 21, 20, 10].slice(0, path.length + 1).join(' → ')
        : 'Output · ' + v.length + ' components')
    commit.disabled = !!error || !path.length
    if (error)
      view.replaceChildren(el('p', 'This order does not meet the projection requirements.'))
    else if (v.length <= 576) heat(view, v, v.length === 256 ? 16 : n.axes!.sizes.at(-1)!)
    else view.replaceChildren(el('p', 'Inspect the full result in Sheets after applying.'))
  }
  start()
}
function lemmas(box: HTMLElement) {
  const editor = document.createElement('textarea'),
    report = el('pre')
  editor.rows = 10
  editor.style.width = '98%'
  editor.spellcheck = false
  editor.setAttribute('aria-label', 'Lemma program')
  const menu = choose(Object.keys(scripts), load)
  function load() {
    editor.value = scripts[menu.value as keyof typeof scripts]
    run()
  }
  function run() {
    try {
      report.textContent = prove(editor.value).log.join('\n')
    } catch (e) {
      report.textContent = (e as Error).message
    }
  }
  editor.oninput = run
  box.append(
    el('h2', 'Lemma notebook'),
    el(
      'p',
      'Variables are endomorphisms of one space. Use * for composition and [A,B] for AB − BA. Each use rewrites the first matching subtree on the left. A check expands the remaining difference. Only unconditional results become rules.',
    ),
    menu,
    button('Check', run),
    button('Save notebook', () => download('lemmas.txt', editor.value)),
    editor,
    report,
  )
  load()
}
function download(name: string, text: string) {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([text], { type: 'text/plain' }))
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 3000)
}
const tools: Record<string, Tool> = { Lemmas: lemmas, Sculpt: sculpt }
export function workshops(session: Session) {
  const dialog = document.getElementById('workshops') as HTMLDialogElement
  const body = el('div'),
    tabs = el('div')
  tabs.className = 'benchBar'
  for (const [name, tool] of Object.entries(tools))
    tabs.append(
      button(name, () => {
        Array.from(tabs.children).forEach((b) => b.classList.toggle('on', b.textContent === name))
        body.replaceChildren()
        try {
          tool(body, session)
        } catch (e) {
          body.textContent = (e as Error).message
        }
      }),
    )
  tabs.append(
    el('span'),
    button('Close', () => dialog.close()),
  )
  dialog.replaceChildren(tabs, body)
  dialog.showModal()
  ;(tabs.firstChild as HTMLButtonElement).click()
}
