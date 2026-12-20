import { splitSlot } from './dissect.ts'
import { shape, type Axes } from './sheets.ts'
import type { ProjectionStep } from '../tensorscript/dissection.ts'

export type Cut = ProjectionStep & { enabled: boolean; label: string }
export type Route = { name: string; steps: Cut[] }
export type History = {
  target: string
  shape: string
  routes: Route[]
  active: number
  reference: number
  cursor: number
}
type Target = { name: string; axes?: Axes }

export function newHistory(node: Target): History {
  return {
    target: node.name,
    shape: shape(node.axes!),
    routes: [
      { name: 'Original', steps: [] },
      { name: 'Experiment', steps: [] },
    ],
    active: 1,
    reference: 0,
    cursor: 0,
  }
}

// Only recipes are saved. Recompute all values against current sheet components.
export function readHistories(raw: unknown, nodes: Target[]): History[] {
  if (!Array.isArray(raw) || raw.length > 48) throw Error('Invalid history list.')
  const seen = new Set<string>()
  const index = (i: number, n: number) => Number.isInteger(i) && i >= 0 && i < n
  const label = (s: string) => typeof s === 'string' && s.length <= 40 && !!s.trim()
  return raw.map((h: History) => {
    const axes = nodes.find((n) => n.name === h?.target)?.axes
    if (!axes || shape(axes) !== h.shape || seen.has(h.target))
      throw Error('History requires its original sheet name and shape.')
    seen.add(h.target)
    if (
      !Array.isArray(h.routes) ||
      h.routes.length < 2 ||
      h.routes.length > 8 ||
      !index(h.active, h.routes.length) ||
      !index(h.reference, h.routes.length) ||
      h.active === h.reference
    )
      throw Error('Invalid comparison routes.')
    const routes = h.routes.map((r) => {
      if (!label(r?.name) || !Array.isArray(r.steps) || r.steps.length > 12)
        throw Error('Use up to 12 steps per branch and short names.')
      return {
        name: r.name,
        steps: r.steps.map((c: Cut) => {
          if (
            !label(c?.label) ||
            typeof c.enabled !== 'boolean' ||
            !['along', 'across'].includes(c.part) ||
            !index(c.slot - 1, axes.sizes.length) ||
            !Number.isInteger(c.slot) ||
            !Array.isArray(c.direction) ||
            c.direction.length !== axes.sizes[c.slot - 1] ||
            !c.direction.every(Number.isFinite) ||
            !c.direction.some((x) => x !== 0)
          )
            throw Error('Invalid projection step.')
          return {
            label: c.label,
            enabled: c.enabled,
            slot: c.slot,
            part: c.part,
            direction: c.direction.slice(),
          }
        }),
      }
    })
    if (!index(h.cursor, routes[h.active].steps.length + 1))
      throw Error('Invalid history position.')
    return {
      target: h.target,
      shape: h.shape,
      active: h.active,
      reference: h.reference,
      cursor: h.cursor,
      routes,
    }
  })
}

export function replay(axes: Axes, v: number[], steps: Cut[]) {
  const frames = [v]
  for (const c of steps) {
    const last = frames.at(-1)!
    frames.push(c.enabled ? splitSlot(axes, last, c.slot, c.direction)[c.part] : last)
  }
  return frames
}

export function fork(h: History) {
  if (h.routes.length >= 8)
    throw Error('Eight branches already exist. Remove a branch before forking.')
  const steps = structuredClone(h.routes[h.active].steps.slice(0, h.cursor))
  h.reference = h.active
  h.active = h.routes.length
  h.routes.push({ name: 'Branch ' + (h.active + 1), steps })
}

export function example(h: History, axes: Axes, same: boolean) {
  const slots = axes.sizes.map((n, i) => (n > 1 ? i + 1 : 0)).filter(Boolean)
  if (slots.length < (same ? 1 : 2)) throw Error('Choose a sheet with enough nontrivial slots.')
  const make = (slot: number, diagonal: boolean): Cut => ({
    label: diagonal ? 'Diagonal' : 'First axis',
    enabled: true,
    slot,
    part: 'along',
    direction: Array.from({ length: axes.sizes[slot - 1] }, (_, j) =>
      Number(j === 0 || (diagonal && j === 1)),
    ),
  })
  const a = make(slots[0], false),
    b = make(slots[same ? 0 : 1], true)
  if (h.routes.length > 6) throw Error('Make room for two example branches.')
  const prefix = same ? 'Same' : 'Distinct'
  h.active = h.routes.length
  h.reference = h.active + 1
  h.cursor = 2
  h.routes.push(
    { name: prefix + ' · A then B', steps: [a, b] },
    { name: prefix + ' · B then A', steps: structuredClone([b, a]) },
  )
}

export function appendRoute(source: string, name: string, steps: Cut[]) {
  let id = 0
  const taken = new Set(source.match(/\w+/g))
  for (const c of steps) {
    if (!c.enabled) continue
    while (taken.has('cut' + ++id)) continue
    const next = 'cut' + id
    source +=
      '\n' + next + ' = ' + c.part + 'Slot(' + [name, c.slot, ...c.direction].join(',') + ')'
    name = next
  }
  return { source, name }
}
