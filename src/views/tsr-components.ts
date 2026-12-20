import { grid } from './tsr-grid.ts'
import { coordinates, sizesOf } from '../tensorscript/core.ts'
import { dimensions, explain, type Node, type Program, type Result } from '../tensorscript/core.ts'

function label(p: Program, n: Node, i: number) {
  if (n.kind === 'tensor')
    return (
      n.name +
      '[' +
      coordinates(sizesOf(p, n), i)
        .map((x) => x + 1)
        .join(', ') +
      ']'
    )
  if (n.kind === 'scalar') return n.name
  const cols = dimensions(p, n)[1]
  const position =
    n.kind === 'map' ? Math.floor(i / cols) + 1 + ', ' + ((i % cols) + 1) : String(i + 1)
  return n.name + '[' + position + ']'
}

export function breakdown(p: Program, result: Result, n: Node, index: number) {
  const { terms, value } = explain(p, n.name, index)

  if (n.op === 'ord' || n.op === 'primePart') {
    const [x, prime] = n.args.map((k) => BigInt(result.values[k][0]))
    const power = n.op === 'ord' ? prime ** BigInt(value) : BigInt(value)
    return (
      String(x) +
      ' = ' +
      power +
      ' × ' +
      x / power +
      '\nRemaining factor is not divisible by ' +
      prime +
      '.\n' +
      n.name +
      ' = ' +
      value
    )
  }
  if (n.wire) {
    const nodes = n.args.map((name) => p.nodes.find((x) => x.name === name)!)
    const lines = terms
      .slice(0, 128)
      .map((t) => t.factors!.map((i, k) => label(p, nodes[k], i)).join(' × ') + ' = ' + t.value)
    if (terms.length > 128) lines.push('Showing 128 of ' + terms.length + ' terms')
    lines.push(label(p, n, index) + ' = ' + value)
    return lines.join('\n')
  }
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

export function components(root: HTMLElement, p: Program, result: Result, n?: Node, offset = 0) {
  root.replaceChildren()
  if (!n) return
  if (n.kind === 'tensor')
    return grid(root, p, n, result, (i) => breakdown(p, result, n, i), offset)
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
