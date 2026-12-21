import {
  parseDiagram,
  source,
  boundary,
  type Diagram,
  type Factor,
} from '../tensorscript/diagram.ts'
import type { NodeResult } from './schematic.ts'

const slots = new Map([
  ['map', ['V', 'V*']],
  ['vector', ['V']],
  ['covector', ['V*']],
])
export function palette(nodes: NodeResult[]) {
  return nodes.flatMap((n) =>
    slots.has(n.kind) ? [{ name: n.name, axes: slots.get(n.kind)! }] : [],
  )
}
export function fromNode(nodes: NodeResult[], name: string) {
  let serial = 0
  const fresh = () => 'i' + ++serial
  const factors: Factor[] = []
  const byName = new Map(nodes.map((n) => [n.name, n]))
  function expand(key: string, ids: string[], depth: number) {
    const n = byName.get(key)
    if (!n || depth > 64 || factors.length >= 16)
      throw Error('Choose a smaller contraction (up to 16 factors).')
    const [a, b] = n.args,
      [i, j] = ids,
      k = fresh()
    const add = (arg: string, labels: string[]) => expand(arg, labels, depth + 1)
    switch (n.op) {
      case 'compose':
      case 'apply':
        add(a, [i, k])
        add(b, j ? [k, j] : [k])
        break
      case 'trace':
        add(a, [k, k])
        break
      case 'pull':
        add(a, [k, i])
        add(b, [k])
        break
      case 'pair':
        add(a, [k])
        add(b, [k])
        break
      case 'outer':
        add(a, [i])
        add(b, [j])
        break
      default: {
        const axes = slots.get(n.kind)
        if (!axes || axes.length !== ids.length)
          throw Error('Select a map, vector, covector, trace or pairing.')
        factors.push({ name: key, axes, ids })
      }
    }
  }
  const free = (slots.get(byName.get(name)?.kind ?? '') ?? []).map(fresh)
  expand(name, free, 0)
  return parseDiagram(source({ spaces: { V: 3 }, factors, free }))
}
export function freeEnds(factors: Factor[]) {
  const ids = factors.flatMap((f) => f.ids)
  return factors
    .flatMap((f) => f.ids.map((id, k) => ({ id, dual: f.axes[k].endsWith('*') })))
    .filter(({ id }) => ids.indexOf(id) === ids.lastIndexOf(id))
    .sort((a, b) => Number(a.dual) - Number(b.dual))
    .map((p) => p.id)
}
export function freshId(d: Diagram) {
  const used = new Set(d.factors.flatMap((f) => f.ids))
  let n = 1
  while (used.has('i' + n)) n++
  return 'i' + n
}
// Eliminate one contracted pair at a time. Only emit operations with native Workbench semantics.
export function lower(d: Diagram, nodes: NodeResult[], existing: string) {
  const checked = parseDiagram(source(d))
  const types = new Map(palette(nodes).map((p) => [p.name, p.axes.join()]))
  if (checked.spaces.V !== 3 || checked.factors.some((f) => types.get(f.name) !== f.axes.join()))
    throw Error('Insertion needs matching live V = 3 objects with the same slots.')
  const terms = checked.factors.map((f) => ({
    name: f.name,
    up: f.ids[f.axes.indexOf('V')],
    down: f.ids[f.axes.indexOf('V*')],
  }))
  const lines: string[] = []
  let seq = 0
  function combine(
    op: string,
    a: (typeof terms)[number],
    b?: typeof a,
    up?: string,
    down?: string,
  ) {
    let name = ''
    do {
      name = 'Diagram' + ++seq
    } while (new RegExp('\\b' + name + '\\b').test(existing))
    lines.push(name + ' = ' + op + '(' + a.name + (b ? ', ' + b.name : '') + ')')
    for (const t of new Set([a, b])) if (t) terms.splice(terms.indexOf(t), 1)
    terms.push({ name, up: up!, down: down! })
  }
  for (;;) {
    const a = terms.find((t) => t.down && terms.some((s) => s.up === t.down))
    if (!a) break
    const b = terms.find((t) => t.up === a.down)!
    if (a === b) combine('trace', a)
    else if (a.up) combine(b.down ? 'compose' : 'apply', a, b, a.up, b.down)
    else if (b.down) combine('pull', b, a, undefined, b.down)
    else combine('pair', a, b)
  }
  const x = terms.find((t) => t.up && !t.down),
    y = terms.find((t) => !t.up && t.down)
  if (x && y) combine('outer', x, y, x.up, y.down)
  while (terms.length > 1 && terms.every((t) => !t.up && !t.down))
    combine('mul', terms[0], terms[1])
  const t = terms[0]
  if (terms.length !== 1 || [t.up, t.down].filter(Boolean).join() !== checked.free.join())
    throw Error(
      'This output order or product needs TensorScript. Try one map, vector, dual or closed contraction.',
    )
  if (!lines.length) throw Error('This is already a single Workbench object.')
  return { code: lines.join('\n'), result: t.name }
}
export function latex(d: Diagram) {
  const label = (s: string) => s.replaceAll('_', '\\_')
  const marks = (axes: string[], ids: string[]) =>
    ids.map((id, j) => (axes[j].endsWith('*') ? '{}_' : '{}^') + '{' + label(id) + '}').join('')
  return (
    'R' +
    marks(boundary(d), d.free) +
    ' = ' +
    d.factors.map((f) => '\\mathrm{' + label(f.name) + '}' + marks(f.axes, f.ids)).join('\\,')
  )
}

// Import only our typed payload. Never mount supplied SVG markup or trust a stored verdict.
export function diagramArchive(text: string) {
  if (text.length > 1000000) throw Error('Archive exceeds 1 MB.')
  const packed = text.match(/<metadata id="tensor-diagram">([^<]+)<\/metadata>/)
  const data = JSON.parse(packed ? decodeURIComponent(packed[1]) : text)
  if (
    data?.format !== 'tensor-space/diagram/1' ||
    typeof data.reference !== 'string' ||
    typeof data.candidate !== 'string'
  )
    throw Error('Choose an exported diagram SVG or evidence JSON.')
  const reference = parseDiagram(data.reference),
    candidate = parseDiagram(data.candidate)
  const positions: { x: number; y: number }[] = data.positions
  if (
    !Array.isArray(positions) ||
    positions.length !== candidate.factors.length ||
    positions.some(
      (p) =>
        !Number.isFinite(p?.x) ||
        !Number.isFinite(p?.y) ||
        p.x < 100 ||
        p.y < 100 ||
        p.x > 2000 ||
        p.y > 2000,
    )
  )
    throw Error('Invalid diagram layout.')
  return { reference, candidate, positions }
}
