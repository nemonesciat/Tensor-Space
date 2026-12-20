import { classic, modify, modifiers } from '../geometry/sculpt.ts'
import { el, button, choose, heat, type Session } from './ui.ts'
export function sculpt(box: HTMLElement, { node, nodes, append }: Session) {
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
