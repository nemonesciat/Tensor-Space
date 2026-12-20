import { plan, initialAtlas, names, partner, visit, type Atlas } from './atlas.ts'
import { boundary, type Edge } from '../tensorscript/fields/atlas.ts'
import type { Diagram, Link } from './diagram-environment.ts'
import type { UV } from '../tensorscript/fields/paths.ts'

export type Placement = { atlas: Atlas; tiles: number[]; paths: Record<string, string> }
export function place(s: Diagram, atlas = initialAtlas(), spread = true): Placement {
  const reachable = connected(atlas, 0)
  return {
    atlas: structuredClone(atlas),
    tiles: s.points.map(([x]) =>
      spread ? reachable[Math.round(((x + 1) * (reachable.length - 1)) / 2)] : 0,
    ),
    paths: {},
  }
}
export function blank(s: Diagram) {
  return place(s, { ...initialAtlas(), tiles: [[]], joins: [], route: [visit(0)] })
}
function exits(a: Atlas, i: number) {
  return a.joins.flatMap((j) => [j.a, j.b]).filter((k) => k[0] === names[i])
}
// Breadth first, with join creation order breaking ties.
function connected(a: Atlas, start: number) {
  return [...routes(a, start).keys()]
}
function routes(a: Atlas, start: number) {
  const seen = new Map<number, string[]>([[start, []]])
  for (const [i, path] of seen)
    for (const k of exits(a, i)) {
      const next = names.indexOf(partner(a.joins, k).key[0])
      if (!seen.has(next)) seen.set(next, [...path, k])
    }
  return seen
}
export function itinerary(p: Placement, e: Link) {
  const a = p.atlas,
    start = p.tiles[e.from],
    end = p.tiles[e.to]
  const custom = p.paths[e.id]
  const keys = custom ? custom.trim().split(/\s+/) : routes(a, start).get(end)
  if (!keys)
    throw Error(
      'No route from ' + names[start] + ' to ' + names[end] + '. Stitch the patches first.',
    )
  if (keys.length > 8) throw Error('Use up to eight crossings per wire.')
  let tile = start
  const hops = keys.map((item) => {
    const match = item.match(/^([A-F][ENWS])(?:@([+-]?(?:\d+\.?\d*|\.\d+)))?$/)
    if (!match || match[1][0] !== names[tile])
      throw Error(
        'Expected an exit from ' + names[tile] + ', for example ' + names[tile] + 'E@0.3.',
      )
    const key = match[1],
      t = Number(match[2] ?? 0),
      link = partner(a.joins, key)
    const exit = key[1] as Edge,
      entry = link.key[1] as Edge
    const from = tile
    tile = names.indexOf(link.key[0])
    return {
      key,
      target: link.key,
      exit,
      entry,
      t,
      sign: link.sign,
      from,
      to: tile,
      out: boundary(exit, t),
      into: boundary(entry, t * link.sign),
    }
  })
  if (tile !== end) throw Error('Route must finish on ' + names[end] + '.')
  return hops
}
export function validatePlacement(p: Placement, count: number, links: Link[]) {
  plan(p.atlas)
  if (
    !Array.isArray(p.tiles) ||
    p.tiles.length !== count ||
    p.tiles.some((i) => !Number.isInteger(i) || !p.atlas.tiles[i]) ||
    !p.paths ||
    typeof p.paths !== 'object' ||
    Array.isArray(p.paths)
  )
    throw Error('Invalid network placement.')
  for (const [id, s] of Object.entries(p.paths))
    if (!links.some((e) => e.id === id) || typeof s !== 'string' || s.length > 200)
      throw Error('Invalid atlas route.')
  for (const e of links) itinerary(p, e)
}
export function declarations(a: Atlas, flat: boolean) {
  return a.tiles
    .flatMap((marks, i) => {
      const id = names[i],
        shape = a.shapes?.[id]
      return [
        'frame ' + id + '(u,v) +',
        'g' +
          id +
          ' = ' +
          (flat
            ? 'painted(' + id + '; 0,0)'
            : shape
              ? 'sculpt(' + id + '; 0,0; ' + shape + ')'
              : 'painted(' + id + '; 0,0' + marks.map((m) => '; ' + m).join('') + ')'),
      ]
    })
    .concat(a.joins.map((j) => '# join ' + j.a + ' ' + j.b + ' ' + j.sign))
}
export function workshop(s: Diagram): Diagram {
  const map = place(s)
  map.tiles = [0, 1, 1, 2, 2]
  map.paths = { '0-1': 'AE@0.46', '0-2': 'AE@-0.46', '1-3': 'BN@0.45', '2-3': 'BN@-0.45' }
  const points: UV[] = [
    [-0.48, -0.12],
    [-0.55, 0.32],
    [0.55, -0.32],
    [0.34, 0.35],
    [0.35, -0.56],
  ]
  return { ...s, points, map, left: 8, right: 7 }
}
