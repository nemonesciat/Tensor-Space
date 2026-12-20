import { expand } from '../schematic/compounds.ts'
import { project, runProgram, type NodeResult } from '../schematic/schematic.ts'

type Pair = [number, number]
type Route = { name: string; moves: Pair[] }
export type History = { routes: Route[]; active: number; step: number }
export function fresh(): History {
  return { routes: [{ name: 'Main', moves: [] }], active: 0, step: 0 }
}
export function claim(graph: NodeResult[], left: string, right = '') {
  const a = expand(graph, left),
    b = right ? expand(graph, right) : undefined
  const terms = a.terms.concat(b ? b.terms.map((t) => ({ ...t, sign: -t.sign })) : [])
  const text = b ? a.text + ' − (' + b.text + ')' : a.text
  const keys = terms.map((t) => JSON.stringify(t.word))
  return { left, right, text, terms, keys }
}
export type Claim = ReturnType<typeof claim>
export function frameAt(c: Claim, h: History) {
  const moves = h.routes[h.active].moves.slice(0, Math.max(0, h.step - 1))
  const used = new Set(moves.flat())
  const remaining = c.terms.map((_, i) => i).filter((i) => !used.has(i))
  const matches: Pair[] = []
  const pending = new Map<string, number[]>()
  for (const i of remaining) {
    const list = pending.get(c.keys[i]) ?? []
    if (list.length && c.terms[list[0]].sign !== c.terms[i].sign) matches.push([list.pop()!, i])
    else list.push(i)
    pending.set(c.keys[i], list)
  }
  return { moves, used, remaining, matches, proved: h.step > 0 && !remaining.length }
}
function check(c: Claim, used: Set<number>, i: number, j: number) {
  if (
    !Number.isInteger(i) ||
    !Number.isInteger(j) ||
    !c.terms[i] ||
    !c.terms[j] ||
    used.has(i) ||
    used.has(j) ||
    c.terms[i].sign === c.terms[j].sign ||
    c.keys[i] !== c.keys[j]
  )
    throw Error('Choose the identical ordered product with the opposite sign.')
}
export function fork(h: History) {
  if (h.routes.length >= 16) throw Error('This proof already has 16 branches.')
  const moves = h.routes[h.active].moves.slice(0, Math.max(0, h.step - 1))
  h.routes.push({ name: 'Branch ' + h.routes.length, moves })
  h.active = h.routes.length - 1
}
export function cancel(c: Claim, h: History, i: number, j: number) {
  if (!h.step) throw Error('Distribute products first.')
  check(c, frameAt(c, h).used, i, j)
  const next = h.routes[h.active].moves[h.step - 1]
  if (next && !(next.includes(i) && next.includes(j))) fork(h)
  const route = h.routes[h.active]
  if (!route.moves[h.step - 1]) route.moves.push([i, j])
  h.step++
}
export function advance(c: Claim, h: History) {
  if (!h.step) {
    h.step++
    return true
  }
  const pair = h.routes[h.active].moves[h.step - 1] ?? frameAt(c, h).matches[0]
  if (!pair) return false
  cancel(c, h, ...pair)
  return true
}
export function seek(c: Claim, h: History, step: number) {
  if (!Number.isInteger(step) || step < 0) throw Error('Invalid step.')
  if (step < h.step) h.step = step
  while (h.step < step && advance(c, h)) {}
}

// Rebuild the expression and replay every move. Never trust a saved verdict.
export function readProof(raw: unknown) {
  const f = raw as {
    format: string
    scene: unknown
    path: string[]
    left: string
    right: string
    history: History
  }
  if (
    f?.format !== 'tensor-space.proof/1' ||
    typeof f.left !== 'string' ||
    typeof f.right !== 'string' ||
    f.right === f.left ||
    !Array.isArray(f.path) ||
    f.path.length > 10
  )
    throw Error('Invalid proof file.')
  const scene = project(f.scene)
  let graph = runProgram(scene.source, scene.t)
  for (const key of f.path) {
    const inner = graph.find((n) => n.name === key)?.inner
    if (!inner) throw Error('Missing proof scope.')
    graph = inner
  }
  const c = claim(graph, f.left, f.right)
  const { active, step, routes } = f.history
  if (
    !Array.isArray(routes) ||
    routes.length > 16 ||
    !Number.isInteger(active) ||
    !routes[active] ||
    !Number.isInteger(step) ||
    step < 0
  )
    throw Error('Invalid timeline.')
  const history: History = {
    active,
    step,
    routes: routes.map(({ name, moves }) => {
      if (typeof name !== 'string' || !name.trim() || name.length > 40 || !Array.isArray(moves))
        throw Error('Invalid branch.')
      const used = new Set<number>()
      for (const pair of moves) {
        if (!Array.isArray(pair) || pair.length !== 2) throw Error('Invalid cancellation.')
        check(c, used, pair[0], pair[1])
        pair.forEach((i) => used.add(i))
      }
      return { name, moves }
    }),
  }
  if (step > history.routes[active].moves.length + 1) throw Error('Invalid playhead.')
  return { scene, path: f.path, c, history }
}
