import { runProgram, programs, operations, type NodeResult } from '../schematic/schematic.ts'
import { geometry, type Result } from '../tensorscript/fields/geometry.ts'
import { expression } from '../algebra/model.ts'
import type { UV } from '../tensorscript/fields/paths.ts'
import { validateShape } from '../tensorscript/fields/sculpt.ts'

import { chart, crossings, ribbonSource } from './ribbon.ts'
import { names } from './atlas.ts'
import { itinerary, declarations, validatePlacement, type Placement } from './network-atlas.ts'
export const fork = [
  'seed = vector(1,0,0)',
  'north = scale(1,seed)',
  'south = scale(-1,seed)',
  'gap = add(north,south)',
  'size = norm(gap)',
].join('\n')
export const demos = [
  fork,
  programs.order,
  programs.jacobi,
  programs.duality,
  programs.contraction,
  ribbonSource,
]
export const spaces = [
  'Plane',
  'Sphere',
  'Hyperbolic',
  'Sculpted graph',
  'Custom metric',
  'Cylinder',
  'Möbius strip',
  'My atlas',
  'Flat atlas',
]
export type Layout = Record<string, UV>
export function buildDiagram(source: string, t: number, layout: Layout = {}) {
  const nodes = runProgram(source, t)
  const counts = new Map<number, number>(),
    rows = new Map<number, number>()
  for (const n of nodes) counts.set(n.depth, (counts.get(n.depth) ?? 0) + 1)
  const max = Math.max(1, ...counts.keys())
  let points: UV[] = nodes.map((n) => {
    const j = rows.get(n.depth) ?? 0,
      m = counts.get(n.depth)!
    rows.set(n.depth, j + 1)
    return [-0.73 + (1.46 * n.depth) / max, m === 1 ? 0 : 0.72 - (1.44 * j) / (m - 1)]
  })
  if (nodes.every((n) => Object.hasOwn(layout, n.name))) {
    const axis = (i: number) => nodes.map((n) => layout[n.name][i])
    const scale = (x: number, values: number[]) =>
      (1.44 * (x - (Math.min(...values) + Math.max(...values)) / 2)) /
      Math.max(1, Math.max(...values) - Math.min(...values))
    points = nodes.map((n) => [
      scale(layout[n.name][0], axis(0)),
      -scale(layout[n.name][1], axis(1)),
    ])
  }
  if (source === fork)
    points = [
      [-0.65, 0],
      [0, 0.55],
      [0, -0.55],
      [0.65, 0],
      [0.65, -0.5],
    ]
  const ribbon = source === ribbonSource
  if (ribbon && !Object.keys(layout).length)
    points = [
      [-0.68, 0],
      [-0.4, -0.68],
      [-0.19, 0.64],
      [0.14, -0.62],
      [0.4, 0.15],
      [0.73, 0.67],
      [0.84, -0.46],
    ]
  const winds: Record<string, number> = {}
  if (ribbon) winds['0-3'] = -1
  return {
    map: undefined as Placement | undefined,
    winds,
    source,
    t,
    points,
    bends: {} as Record<string, UV>,
    left: ribbon ? 5 : 1,
    right: ribbon ? 6 : 2,
    steps: 24,
    focus: ribbon ? 4 : source === fork ? 3 : nodes.length - 1,
    custom: '1+v^2,u*v,u*v,1+u^2',
    shape: Array(25).fill(0.36) as number[],
  }
}
export type Diagram = ReturnType<typeof buildDiagram>
export type Link = { from: number; to: number; id: string }
export const initialDiagram = () => buildDiagram(fork, 0.5)
function valid(p: UV) {
  return (
    Array.isArray(p) && p.length === 2 && p.every((x) => Number.isFinite(x) && Math.abs(x) <= 1)
  )
}
function plan(s: Diagram, id: number) {
  const surface = id,
    band = id === 5 || id === 6,
    atlas = id >= 7 ? s.map : undefined,
    metric = (p: UV, owner: number) =>
      atlas ? 'g' + names[atlas.tiles[owner]] : band ? chart(p) : 'g'
  if (id >= 7 && !atlas) throw Error('Load or create an atlas first.')
  if (
    typeof s.source !== 'string' ||
    s.source.length > 32000 ||
    !Number.isFinite(s.t) ||
    ![12, 24, 48, 96].includes(s.steps) ||
    ![s.left, s.right].every((i) => Number.isInteger(i) && spaces[i]) ||
    typeof s.custom !== 'string' ||
    s.custom.length > 1024 ||
    /[;#\r\n]/.test(s.custom)
  )
    throw Error('Invalid diagram settings.')
  validateShape(s.shape)
  const nodes = runProgram(s.source, s.t)
  if (
    !Array.isArray(s.points) ||
    s.points.length !== nodes.length ||
    !s.points.every(valid) ||
    !Number.isInteger(s.focus) ||
    !nodes[s.focus] ||
    !s.bends ||
    typeof s.bends !== 'object' ||
    Array.isArray(s.bends)
  )
    throw Error('Check the diagram positions.')
  const links: Link[] = []
  nodes.forEach((n, to) =>
    n.deps.forEach((key) => {
      const from = nodes.findIndex((m) => m.name === key)
      links.push({ from, to, id: from + '-' + to })
    }),
  )
  for (const [id, p] of Object.entries(s.bends))
    if (!links.some((e) => e.id === id) || !valid(p)) throw Error('Invalid wire waypoint.')
  if (s.winds !== undefined && (!s.winds || typeof s.winds !== 'object' || Array.isArray(s.winds)))
    throw Error('Invalid routing.')
  for (const [k, w] of Object.entries(s.winds ?? {}))
    if (!links.some((e) => e.id === k) || !Number.isInteger(w) || Math.abs(w) > 2)
      throw Error('Invalid wire winding.')
  if (s.map !== undefined) validatePlacement(s.map, nodes.length, links)
  const departures = new Map<string, string[]>()
  let hop = 0
  const lines: string[] = [],
    keys: string[] = [],
    wireKeys = new Map<string, string>()
  let seq = 0
  function emit(owner: number, where: UV, op: string, ports: string[], label: string) {
    const key = 'n' + seq++
    lines.push(
      key +
        ' = vertex3(' +
        metric(where, owner) +
        '; ' +
        where +
        '; ' +
        op +
        '; ' +
        ports.join(',') +
        '; ' +
        s.steps +
        ') # ' +
        label,
    )
    return key
  }
  function scope(items: NodeResult[], parent: number, bindings: Map<string, string>) {
    const memo = new Map(bindings)
    function resolve(name: string): string {
      const known = memo.get(name)
      if (known) return known
      const i = items.findIndex((x) => x.name === name),
        n = items[i]
      if (!n) throw Error('Missing input ' + name)
      const owner = parent < 0 ? i : parent,
        point = s.points[owner]
      if (n.sheet) {
        if (n.deps.length)
          throw Error(
            'Use independent sheet formulas with t. Scalar-linked sheet literals cannot be frozen.',
          )
        const sig = n.sheet.sizes
          .map((d, i) => d + (n.annotation?.slots[i].dual ? 'd' : 'u'))
          .join(' ')
        const entries = n.value.flatMap((x, i) => (x ? [i + 1 + '=' + x] : [])).join(',') || '0'
        const key = 'n' + seq++
        lines.push(
          key +
            ' = sheetAt(' +
            metric(point, owner) +
            '; ' +
            point +
            '; ' +
            sig +
            '; ' +
            (n.annotation?.unit ?? '1') +
            '; ' +
            entries +
            ') # ' +
            n.name,
        )
        memo.set(name, key)
        return key
      }
      if (
        n.kind === 'function' ||
        (!n.inner &&
          !operations.has(n.op) &&
          !['joinSheets', 'subtractSheets', 'entry', 'traceAxes'].includes(n.op))
      )
        throw Error(
          n.name +
            ' · ' +
            n.op +
            ' has no local three-component port rule. Use vectors, covectors, maps, bilinear operations or scalars.',
        )
      function ref(k: string) {
        const key = resolve(k)
        if (parent >= 0) return key
        const id = items.findIndex((x) => x.name === k) + '-' + owner
        if (wireKeys.has(id)) return wireKeys.get(id)!
        let last = key,
          prev = s.points[items.findIndex((x) => x.name === k)],
          current = metric(
            prev,
            items.findIndex((x) => x.name === k),
          )
        const via = s.bends[id]
        if (atlas) {
          const starts = [key]
          departures.set(id, starts)
          const edge = links.find((e) => e.id === id)!
          if (via) last = emit(edge.from, via, 'pass', [last], k + ' waypoint')
          if (via) starts.push(last)
          for (const step of itinerary(atlas, edge)) {
            const next = 'w' + hop++
            lines.push(
              next +
                ' = crossEdge(' +
                last +
                '; g' +
                names[step.to] +
                '; ' +
                [step.exit, step.entry, step.sign, step.t] +
                '; ' +
                s.steps +
                ')',
            )
            starts.push(next)
            last = next
          }
          if (last !== key) wireKeys.set(id, last)
          return last
        }
        for (const dest of via ? [via, point] : [point]) {
          if (band)
            for (const j of crossings(
              prev,
              dest,
              dest === point ? (s.winds?.[id] ?? 0) : 0,
              surface === 6,
            )) {
              const a = 'w' + hop++,
                b = 'w' + hop++
              lines.push(
                a +
                  ' = vertex3(' +
                  current +
                  '; ' +
                  j.exit +
                  '; pass; ' +
                  last +
                  '; ' +
                  s.steps +
                  ')',
              )
              lines.push(
                b + ' = seamAt(' + j.target + '; ' + j.entry + '; ' + a + '; 1,0,0,' + j.sign + ')',
              )
              current = j.target
              last = b
            }
          if (dest === via) last = emit(owner, dest, 'pass', [last], k + ' to ' + name)
          prev = dest
        }
        if (last !== key) wireKeys.set(id, last)
        return last
      }
      function arg(text: string): string {
        if (items.some((x) => x.name === text)) return ref(text)
        if (!n.deps.some((k) => text.match(/[A-Za-z]\w*/g)?.includes(k)))
          return String(expression(text, ['t'])({ t: s.t }))
        const pair = text.match(/^\s*([A-Za-z]\w*)\s*([-+*])\s*([A-Za-z]\w*)\s*$/)
        if (pair)
          return emit(
            owner,
            point,
            pair[2] === '+' ? 'scalarPlus' : pair[2] === '-' ? 'scalarMinus' : 'mul',
            [ref(pair[1]), ref(pair[3])],
            name + ' arithmetic',
          )
        throw Error(
          name +
            ' · Split this dependent scalar expression into scalarPlus, scalarMinus or mul nodes.',
        )
      }
      const ports = n.args.map(arg)
      let key: string
      if (n.inner) {
        const inputs = n.inner.filter((x) => x.op === 'input')
        const bound = new Map(
          inputs.map((x, j) => [
            x.name,
            emit(owner, point, 'pass', [ports[j]], n.name + '.' + x.name),
          ]),
        )
        const inner = scope(n.inner, owner, bound)
        key = inner(n.output!)
      } else key = emit(owner, point, n.op, ports, n.name)
      memo.set(name, key)
      return key
    }
    return resolve
  }
  const resolve = scope(nodes, -1, new Map())
  for (const n of nodes) keys.push(resolve(n.name))
  return { nodes, links, keys, lines, wireKeys, departures }
}
function evaluate(s: Diagram, p: ReturnType<typeof plan>, id: number) {
  const formula = [
    '1,0,0,1',
    'cos(v)^2,0,0,1',
    '((exp(v)+exp(-v))/2)^2,0,0,1',
    '',
    s.custom,
    '1,0,0,1',
    '1,0,0,1',
  ][id]
  const metric =
    id === 3 ? 'sculpt(Base; 0,0; ' + s.shape + ')' : 'metric(Base; 0,0; ' + formula + ')'
  const source = [
    ...(id >= 7
      ? declarations(s.map!.atlas, id === 8)
      : [
          'frame Base(u,v) +',
          'g = ' + metric,
          ...(id >= 5 ? ['frame Other(x,y) +', 'h = metric(Other; 0,0; 1,0,0,1)'] : []),
        ]),
    ...p.lines,
  ].join('\n')
  const graph = geometry(source),
    lookup = new Map(graph.nodes.map((n) => [n.name, n]))
  const values = p.keys.map((k) => lookup.get(k)!)
  const drift = Math.max(0, ...graph.nodes.flatMap((n) => n.arrivals?.map((a) => a.drift) ?? []))

  const turns = new Map<string, number>()
  for (const edge of p.links) {
    const via = p.wireKeys.get(edge.id),
      from = via ?? p.keys[edge.from]
    const [u, v] = s.points[edge.to]
    const arrival = graph.nodes
      .find(
        (n) =>
          n.site?.point[0] === u &&
          n.site.point[1] === v &&
          n.arrivals?.some((a) => a.from === from),
      )
      ?.arrivals?.find((a) => a.from === from)
    const first = via ? lookup.get(via)?.arrivals?.[0]?.angle : 0
    if (arrival) turns.set(edge.id, (first ?? 0) + arrival.angle)
  }
  return { id, source, values, drift, turns, lookup, departures: p.departures }
}
export function compareDiagrams(s: Diagram) {
  const p = plan(s, s.left),
    left = evaluate(s, p, s.left),
    right = evaluate(s, plan(s, s.right), s.right)
  const gaps = left.values.map((n, i) => distance(n, right.values[i]))
  return { ...p, left, right, gaps }
}
function distance(a: Result, b: Result) {
  return Math.hypot(...a.data.map((x, j) => x - b.data[j]))
}
export type Comparison = ReturnType<typeof compareDiagrams>
export function comparisonCSV(c: Comparison) {
  const lines = [
    'node,kind,component,' + spaces[c.left.id] + ',' + spaces[c.right.id] + ',difference',
  ]
  c.nodes.forEach((n, i) =>
    c.left.values[i].data.forEach((a, j) => {
      const b = c.right.values[i].data[j]
      lines.push([n.name, n.kind, j + 1, a, b, a - b].join(','))
    }),
  )
  return lines.join('\n')
}
