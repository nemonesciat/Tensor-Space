import { runProgram, type NodeResult } from './schematic.ts'
import { coords, offset } from './sheets.ts'
import { determinant } from '../algebra/spaces.ts'
export function execution(graph: NodeResult[]) {
  const steps: { path: string; node: NodeResult; scope: NodeResult[] }[] = []
  function walk(scope: NodeResult[], prefix: string) {
    for (const node of [...scope].sort((a, b) => a.depth - b.depth)) {
      const path = prefix + node.name
      if (node.inner) walk(node.inner, path + '.')
      steps.push({ path, node, scope })
    }
  }
  walk(graph, '')
  return steps
}
export function reading(n: NodeResult, k: number) {
  const v = n.value
  if (!Number.isInteger(k) || k < 0 || k >= v.length) throw Error('Choose a valid component.')
  const base = { component: v[k], length: Math.hypot(...v) }
  if (n.kind !== 'map') return base
  return {
    ...base,
    trace: v[0] + v[4] + v[8],
    det: determinant([v.slice(0, 3), v.slice(3, 6), v.slice(6)]),
  }
}
export function sumTrace(n: NodeResult, scope: NodeResult[], k: number) {
  const [a, b] = n.args.map((s) => scope.find((x) => x.name === s))
  if (n.op === 'compose' || n.op === 'apply') {
    const i = n.op === 'compose' ? Math.floor(k / 3) : k
    return [0, 1, 2].map((j) => {
      const p = 3 * i + j,
        q = n.op === 'compose' ? j * 3 + (k % 3) : j
      return {
        term: a!.name + '[' + (p + 1) + '] × ' + b!.name + '[' + (q + 1) + ']',
        value: a!.value[p] * b!.value[q],
      }
    })
  }
  if (n.op === 'traceAxes' && a?.axes && n.axes) {
    const pick = (i: number) =>
      Number(scope.find((x) => x.name === n.args[i])?.value[0] ?? n.args[i]) - 1
    const x = pick(1),
      y = pick(2)
    if (!a.axes.sizes[x] || !a.axes.sizes[y]) return []
    const part = coords(n.axes, k)
    return Array.from({ length: a.axes.sizes[x] }, (_, j) => {
      let index = 0
      const at = a.axes!.sizes.map((_, i) => (i === x || i === y ? j + 1 : part[index++]))
      return { term: a.name + '[' + at.join(',') + ']', value: a.value[offset(a.axes!, at)] }
    })
  }
  return []
}
export function sweep(source: string, path: string, k: number) {
  return Array.from({ length: 41 }, (_, i) => {
    const t = (i - 20) / 10
    try {
      const step = execution(runProgram(source, t)).find((x) => x.path === path)!
      return { t, ...reading(step.node, k) }
    } catch (e) {
      return { t, error: (e as Error).message }
    }
  })
}
