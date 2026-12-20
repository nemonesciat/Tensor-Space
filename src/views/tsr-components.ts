import { dimensions, explain, type Node, type Program, type Result } from '../tensorscript/core.ts'

function label(p: Program, n: Node, i: number) {
  if (n.kind === 'scalar') return n.name
  const cols = dimensions(p, n)[1]
  const position =
    n.kind === 'map' ? Math.floor(i / cols) + 1 + ', ' + ((i % cols) + 1) : String(i + 1)
  return n.name + '[' + position + ']'
}

export function breakdown(p: Program, result: Result, n: Node, index: number) {
  const { terms, value } = explain(p, n.name, index)
  const [a, b] = n.args.map((name) => p.nodes.find((x) => x.name === name)!)
  const sign = n.op === 'add' ? ' + ' : n.op === 'sub' ? ' − ' : ' × '
  const number = (parent: Node, i: number) => {
    const v = result.values[parent.name][i]
    return v.startsWith('-') ? '(' + v + ')' : v
  }
  const lines = terms.map(({ left, right, value }) =>
    right === undefined
      ? label(p, a, left) + ' = ' + value
      : label(p, a, left) +
        sign +
        label(p, b, right) +
        ' = ' +
        number(a, left) +
        sign +
        number(b, right) +
        ' = ' +
        value,
  )
  lines.push(label(p, n, index) + ' = ' + value)
  return lines.join('\n')
}

export function components(root: HTMLElement, p: Program, result: Result, n?: Node) {
  root.replaceChildren()
  if (!n) return
  const bar = document.createElement('div'),
    detail = document.createElement('pre')
  bar.className = 'controls'
  bar.textContent = 'Inspect component '
  detail.setAttribute('aria-live', 'polite')
  const buttons = result.values[n.name].map((_, i) => {
    const button = document.createElement('button')
    button.textContent = label(p, n, i)
    button.onclick = () => {
      for (const b of buttons) b.setAttribute('aria-pressed', String(button === b))
      detail.textContent = breakdown(p, result, n, i)
    }
    return button
  })
  bar.append(...buttons)
  root.append(bar, detail)
  buttons[0].click()
}
