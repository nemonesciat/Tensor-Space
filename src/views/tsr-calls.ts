import { callLabel } from '../tensorscript/core.ts'
import { resolveImport } from '../tensorscript/language/imports.ts'
import type { Program, Node } from '../tensorscript/core.ts'

// Local paths use dots, which cannot occur in user names. A call's result
// has the exact prefix of the primitive steps that computed it.
export function calls(p: Program) {
  return p.nodes.flatMap((node, index) => {
    if (!node.stack || node.name.includes('.')) return []
    return [{ name: node.name, fn: callLabel(node.stack[0]), index }]
  })
}

function button(root: HTMLElement, label: string, go: () => void) {
  const b = document.createElement('button')
  b.textContent = label
  b.onclick = go
  root.append(b)
  return b
}

export function renderCalls(
  root: HTMLElement,
  source: HTMLTextAreaElement,
  p: Program,
  node: Node | undefined,
  inspect: (index: number) => void,
) {
  root.replaceChildren()
  const entries = calls(p)
  if (!entries.length) return
  const row = document.createElement('div')
  row.className = 'controls'
  row.textContent = 'Calls '
  for (const c of entries) {
    const b = button(row, c.name + ' · ' + c.fn, () => inspect(c.index))
    b.setAttribute('aria-pressed', String(node?.name.split('.')[0] === c.name))
  }
  p.checks.forEach((a, i) =>
    button(row, a.left + ' = ' + a.right + ' →', () => inspect(p.nodes.length + i)),
  )
  root.append(row)
  if (!node?.stack) return
  const trail = document.createElement('div')
  trail.className = 'controls'
  trail.textContent = 'Source '
  for (const frame of node.stack)
    button(trail, callLabel(frame) + ' · ' + frame.line, () => jumpToLine(source, frame.line))

  if (node.origin && p.format === 'tensorscript/3') {
    const origin = node.origin
    const statement = source.value.split('\n')[node.line - 1].split('#')[0].trim()
    const body = resolveImport(statement, p.spaces, node.line).source
    button(trail, 'Import · ' + node.line, () => jumpToLine(source, node.line))
    const code = document.createElement('code')
    code.textContent =
      origin.id + ' · ' + origin.step + ' · ' + body.split('\n')[origin.step - 1].trim()
    trail.append(code)
  } else button(trail, 'Definition · ' + node.line, () => jumpToLine(source, node.line))
  root.append(trail)
  const local = document.createElement('div')
  local.className = 'controls'
  local.textContent = 'Inside ' + node.name.split('.')[0] + ' '
  p.nodes.forEach((n, i) => {
    if (n.name.startsWith(node.name.split('.')[0] + '.')) {
      const b = button(local, n.name.slice(n.name.indexOf('.') + 1), () => inspect(i))
      b.setAttribute('aria-pressed', String(node === n))
    }
  })
  if (local.childElementCount) root.append(local)
}

export function jumpToLine(source: HTMLTextAreaElement, line: number) {
  const lines = source.value.split('\n')
  const start = lines.slice(0, line - 1).reduce((offset, s) => offset + s.length + 1, 0)
  source.focus()
  source.setSelectionRange(start, start + lines[line - 1].length)
  source.scrollTop = Math.max(0, ((line - 3) * source.scrollHeight) / lines.length)
}
