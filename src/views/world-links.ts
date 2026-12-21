import type { NodeResult } from '../schematic/schematic.ts'
import type { World, Instance } from '../project/world.ts'
import type { WorldTensor } from '../tensorscript/fields/world.ts'
import { isWireOp, runWires, type WireProgram } from '../tensorscript/fields/wires.ts'
export const worldEligible = (n: NodeResult) =>
  !n.axes &&
  ((n.kind === 'map' && n.value.length === 9) ||
    (n.kind === 'vector' && n.value.length === 3) ||
    (n.kind === 'bilinear' && n.value.length === 27))
export function snapshot(n: NodeResult): WorldTensor {
  if (!worldEligible(n)) throw Error('Choose a Cartesian vector, map or bilinear tensor.')
  return {
    name: n.name,
    frame: 'euclidean3',
    kind: n.kind as WorldTensor['kind'],
    values: [...n.value],
    bindAxis: n.kind === 'bilinear' ? 1 : undefined,
  }
}

export type WorldCommand = {
  from: string
  to: string
  op?: import('../tensorscript/fields/wires.ts').WireOp
  port?: number
  result?: string
  error?: string
}
export function resolve(o: Instance, nodes: NodeResult[]) {
  return nodes.find(
    (n) =>
      (o.live && o.objectId ? n.objectId === o.objectId : n.name === o.tensor.name) &&
      n.kind === o.tensor.kind &&
      n.value.every((v) => Math.abs(v) <= 1e6),
  )
}
export function sync(w: World, nodes: NodeResult[]) {
  const live = new Map<Instance, NodeResult>()
  for (const o of w.items) {
    const n = o.live && resolve(o, nodes)
    if (n) {
      o.objectId = n.objectId
      o.tensor.name = n.name
      o.tensor.values = n.value.slice()
      live.set(o, n)
    }
  }
  return live
}
export function edges(live: Map<Instance, NodeResult>) {
  return [...live].flatMap(([to, n]) =>
    to.hidden
      ? []
      : n.args.flatMap((key, i) => {
          const from = [...live.keys()].find((a) => !a.hidden && a.tensor.name === key)
          return from && from !== to ? [{ from, to, port: i + 1 }] : []
        }),
  )
}
export function program(live: Map<Instance, NodeResult>, nodes: NodeResult[]) {
  const p: WireProgram = { format: 'tensorscript/wires/1', inputs: [], steps: [] }
  const seen = new Set<string>()
  function visit(n: NodeResult) {
    if (seen.has(n.name)) return
    seen.add(n.name)
    const [a, b] = n.args.map((k) => nodes.find((m) => m.name === k))
    if (isWireOp(n.op) && a && b && n.args.length === 2) {
      visit(a)
      visit(b)
      p.steps.push({ op: n.op, name: n.name, args: [a.name, b.name] })
    } else p.inputs.push(snapshot(n))
  }
  for (const n of live.values()) visit(n)
  if (!seen.size) throw Error('Place a live object first.')
  runWires(p)
  return p
}
