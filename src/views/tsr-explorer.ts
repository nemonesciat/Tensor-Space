import {recurrence} from './tsr-replay.ts'
import { callLabel } from '../tensorscript/core.ts'
import { jumpToLine } from './tsr-calls.ts'
import { describe, literal, type Program, type Result } from '../tensorscript/core.ts'

type Branch = { index: number; shared: boolean; children: Branch[] }

// Expand each computation once, retaining every operand position. A program
// repeatedly adding a value to itself must not double the UI on every step.
export function definitionGraph(p: Program) {
  const ids = new Map(p.nodes.map((n, i) => [n.name, i]))
  const inputs = [
    ...p.nodes.map((n) => (literal(n.op) ? [] : n.args)),
    ...p.checks.map((a) => [a.left, a.right]),
  ].map((args) => args.map((arg) => ids.get(arg)!))
  const users = inputs.map(() => new Set<number>())
  inputs.forEach((args, i) => args.forEach((j) => users[j].add(i)))
  const seen = new Set<number>()
  function visit(index: number): Branch {
    if (seen.has(index)) return { index, shared: true, children: [] }
    seen.add(index)
    return { index, shared: false, children: inputs[index].map(visit) }
  }
  const roots = inputs.flatMap((_, i) => (users[i].size ? [] : [i]))
  return { roots: roots.reverse().map(visit), users }
}

function preview(values: string[]) {
  const short = values.slice(0, 4).map((v) => (v.length > 14 ? v.slice(0, 12) + '…' : v))
  return values.length === 1
    ? short[0]
    : '[' + short.join(', ') + (values.length > 4 ? ', …' : '') + ']'
}

export function explorer(
  root: HTMLElement,
  source: HTMLTextAreaElement,
  p: Program,
  result: Result,
  inspect: (index: number) => void,
) {
  const { roots, users } = definitionGraph(p)
  const panel = document.createElement('details')
  panel.open = p.nodes.some((n) => n.stack && n.stack.length > 1)
  const heading = document.createElement('summary')
  heading.textContent = 'Definition explorer'
  const controls = document.createElement('div')
  controls.className = 'controls'
  const tree = document.createElement('div')
  tree.className = 'tsrTree'
  const downstream = document.createElement('div')
  downstream.className = 'controls'
  panel.append(heading, controls, tree, downstream)
  root.replaceChildren(panel)
 recurrence(root,source,p,result)

  function action(parent: HTMLElement, label: string, fn: () => void) {
    const b = document.createElement('button')
    b.textContent = label
    b.onclick = fn
    parent.append(b)
    return b
  }

  const entries = new Map<number, HTMLButtonElement>()
  const toggles: ((expanded: boolean) => void)[] = []
  const reveal = new Map<number, () => void>()
  const name = (i: number) => p.nodes[i]?.name ?? 'Check ' + (i - p.nodes.length + 1)
  function draw(parent: HTMLElement, branch: Branch, depth: number, unfold: () => void) {
    const { index: i, shared, children } = branch
    const row = document.createElement('div')
    row.className = 'tsrRow'
    parent.append(row)
    const body = document.createElement('div')
    let open = unfold
    if (children.length) {
      const toggle = action(row, '', () => setOpen(!!body.hidden))
      toggle.setAttribute('aria-label', 'Inputs of ' + name(i))
      function setOpen(expanded: boolean) {
        toggle.textContent = expanded ? '−' : '+'
        toggle.setAttribute('aria-expanded', String(expanded))
        body.hidden = !expanded
      }
      toggles.push(setOpen)
      setOpen(depth < 2)
      open = () => {
        unfold()
        setOpen(true)
      }
      body.className = 'tsrChildren'
      parent.append(body)
    } else row.append(document.createElement('span'))

    const n = p.nodes[i]
    const k = i - p.nodes.length
    const a = p.checks[k]
    const value = n ? preview(result.values[n.name]) : result.checks[k] ? 'Pass' : 'Fail'
    const label = n
      ? [n.name, ...(n.stack ?? []).map(callLabel), n.op].join(' · ')
      : [a.quantifier, a.left + ' = ' + a.right].filter(Boolean).join(' ')
    const pick = action(row, (shared ? '↗ ' : '') + label, () => {
      inspect(i)
      if (shared) entries.get(i)?.focus()
    })
    pick.title = shared ? 'Go to shared definition' : n ? describe(p, n) : 'Inspect assertion'
    if (!shared) {
      entries.set(i, pick)
      reveal.set(i, unfold)
    }
    const output = document.createElement('code')
    output.textContent = value
    row.append(output)
    const line = n?.line ?? a.line
    const jump = action(row, 'L' + line, () => {
      inspect(i)
      jumpToLine(source, line)
    })
    jump.title = 'Show source line ' + line
    for (const child of children) draw(body, child, depth + 1, open)
  }
  for (const root of roots) draw(tree, root, 0, () => {})
  action(controls, 'Expand all', () => toggles.forEach((set) => set(true)))
  action(controls, 'Collapse all', () => toggles.forEach((set) => set(false)))
  controls.append('Select a value to trace it. ↗ follows a shared input.')
  return (index: number) => {
    reveal.get(index)?.()
    entries.forEach((b, i) => b.setAttribute('aria-pressed', String(index === i)))
    const selected = entries.get(index)!
    const r = selected.getBoundingClientRect()
    const bounds = tree.getBoundingClientRect()
    if (r.top < bounds.top || r.bottom > bounds.bottom)
      tree.scrollTop += r.top - bounds.top - tree.clientHeight / 2
    downstream.replaceChildren()
    if (users[index].size) downstream.append('Used by ')
    for (const i of users[index]) action(downstream, name(i), () => inspect(i))
  }
}
