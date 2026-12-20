import { blocks, runProgram, type NodeResult } from './schematic.ts'

export function groupNodes(source: string, t: number, names: string[], name: string) {
  const graph = runProgram(source, t)
  const selected = graph.filter((n) => names.includes(n.name))
  if (!selected.length || !/^([A-Za-z]\w{0,31})$/.test(name))
    throw Error('Select nodes and give the group a short name.')
  const inputs = Array.from(new Set(selected.flatMap((n) => n.deps))).filter(
    (x) => !names.includes(x),
  )
  const outputs = selected.filter(
    (n) =>
      graph.some((other) => !names.includes(other.name) && other.deps.includes(n.name)) ||
      !selected.some((other) => other.deps.includes(n.name)),
  )
  if (
    [...outputs, ...graph.filter((n) => inputs.includes(n.name))].some((n) => n.kind === 'function')
  )
    throw Error(
      'Include the scalar function with all its calls, or leave it outside the selection.',
    )
  const args = inputs.map((key) => key + ':' + graph.find((n) => n.name === key)!.kind)
  const lines = source.split('\n')
  const body = selected.map((n) => '  ' + lines[n.line - 1]).join('\n')
  for (const n of selected) lines[n.line - 1] = ''
  for (const n of outputs)
    lines[n.line - 1] =
      n.name +
      ' = ' +
      name +
      (outputs.length > 1 ? '.' + n.name : '') +
      '(' +
      inputs.join(', ') +
      ')'
  const next = [
    'def ' + name + '(' + args.join(', ') + ') -> ' + outputs.map((n) => n.name).join(', '),
    body,
    'end',
    ...lines,
  ].join('\n')
  runProgram(next, t)
  return next
}
export function exportLibrary(source: string) {
  const lines = source.split('\n')
  const defs = Array.from(blocks(source).library.values(), (b) =>
    lines.slice(b.start - 1, b.end).join('\n'),
  )
  if (!defs.length) throw Error('Group some nodes or define a compound first.')
  return JSON.stringify({ format: 'tensor-space.library/1', definitions: defs.join('\n') }, null, 2)
}
export function importLibrary(source: string, t: number, record: unknown) {
  const data = record as { format: string; definitions: string }
  if (
    !data ||
    data.format !== 'tensor-space.library/1' ||
    typeof data.definitions !== 'string' ||
    data.definitions.length > 16000
  )
    throw Error('Invalid library.')
  const { main, library } = blocks(data.definitions)
  if (!library.size || main.some((line) => line.trim()))
    throw Error('Only compound definitions may be imported.')
  const next = data.definitions + '\n' + source
  runProgram(next, t)
  return next
}

type Term = { sign: number; word: string[] }
type Algebra = { text: string; terms: Term[] }
// Preserve multiplication order. Only associative multiplication, addition
// and subtraction are expanded. Everything else is an opaque map symbol.
export function expand(graph: NodeResult[], name: string, at?: number) {
  let remaining = 1500
  function evaluate(
    nodes: NodeResult[],
    key: string,
    vars: Map<string, () => Algebra>,
    prefix: string,
  ): Algebra {
    if (--remaining < 0) throw Error('Expansion too large. Choose a smaller subexpression.')
    const n = nodes.find((v) => v.name === key)
    if (!n || n.kind !== 'map') throw Error('Choose a map to expand.')
    const arg = (i: number) => evaluate(nodes, n.args[i], vars, prefix)
    if (n.op === 'input' && vars.has(key)) return vars.get(key)!()
    if (n.inner) {
      const scope = new Map<string, () => Algebra>()
      n.inner.filter((v) => v.op === 'input').forEach((p, i) => scope.set(p.name, () => arg(i)))
      return evaluate(n.inner, n.output!, scope, prefix + key + '.')
    }
    // Pointwise specialization only. Proof timelines omit at and stay universal.
    if (at === 1 && n.op === 'iterate' && n.args[1] === 't' && n.args[2] === '1') return arg(0)
    if (!['compose', 'plus', 'minus'].includes(n.op)) {
      const atom = prefix + key
      return { text: atom, terms: [{ sign: 1, word: [atom] }] }
    }
    const a = arg(0),
      b = arg(1),
      product = n.op === 'compose'
    if ((product ? a.terms.length * b.terms.length : a.terms.length + b.terms.length) > 256)
      throw Error('Expansion exceeds 256 terms.')
    const text = '(' + a.text + { compose: ' · ', plus: ' + ', minus: ' − ' }[n.op] + b.text + ')'
    const terms = product
      ? a.terms.flatMap((x) =>
          b.terms.map((y) => ({ sign: x.sign * y.sign, word: x.word.concat(y.word) })),
        )
      : a.terms.concat(b.terms.map((y) => ({ ...y, sign: n.op === 'minus' ? -y.sign : y.sign })))
    return { text, terms }
  }
  const a = evaluate(graph, name, new Map(), '')
  const pairs: [number, number][] = [],
    rest = new Set<number>()
  a.terms.forEach((v, i) => {
    const j = [...rest].find(
      (k) => a.terms[k].sign !== v.sign && a.terms[k].word.join(' ') === v.word.join(' '),
    )
    if (j === undefined) rest.add(i)
    else {
      rest.delete(j)
      pairs.push([j, i])
    }
  })
  return { ...a, pairs, remaining: [...rest] }
}

// A small numerical result alone cannot certify a zero map.
export function zeroPairs(graph: NodeResult[], name: string, at?: number) {
  try {
    const { pairs, remaining } = expand(graph, name, at)
    return remaining.length ? 0 : pairs.length
  } catch {
    return 0
  }
}
