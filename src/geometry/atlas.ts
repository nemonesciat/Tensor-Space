import { surfaceSample, validateShape } from '../tensorscript/fields/sculpt.ts'
import {
  boundary,
  compose2,
  edges,
  painted,
  paintScale,
  type Edge,
  type Stamp,
} from '../tensorscript/fields/atlas.ts'
import { geometry } from '../tensorscript/fields/geometry.ts'
import { reframe } from '../tensorscript/fields/charts.ts'
import { along, type UV } from '../tensorscript/fields/paths.ts'
import { geometrySheet } from '../schematic/typed.ts'
import { polyline, sample } from './paths.ts'

export const names = 'ABCDEF'
export type Join = { a: string; b: string; sign: number }
export type Visit = { tile: number; via: UV; exit: string; t: number }
export type Atlas = {
  shapes?: Record<string, number[]>
  tiles: Stamp[][]
  joins: Join[]
  route: Visit[]
  x: number[]
  a: number[]
  T: number[]
  steps: number
  phase: number
}
export function visit(tile: number, via: UV = [0, 0]): Visit {
  return { tile, via, exit: '', t: 0 }
}
export function initialAtlas(): Atlas {
  return {
    tiles: [[[0, 0.3, 0.56, 0.47]], [[-0.28, 0.12, 0.5, -0.42]], []],
    joins: [
      { a: 'AE', b: 'BS', sign: -1 },
      { a: 'BN', b: 'CW', sign: 1 },
    ],
    route: [
      { ...visit(0, [-0.72, 0]), exit: 'AE', t: 0.06 },
      { ...visit(1, [0.22, -0.1]), exit: 'BN', t: 0.28 },
      visit(2, [0.62, -0.34]),
    ],
    x: [1, 0.25],
    a: [0.3, 1],
    T: [1, 0.5, -0.25, 0.7],
    steps: 24,
    phase: 0,
  }
}
export function partner(joins: Join[], key: string) {
  const j = joins.find((j) => j.a === key || j.b === key)
  if (!j) throw Error('Join that edge before crossing it.')
  return { key: j.a === key ? j.b : j.a, sign: j.sign }
}
const edge = (key: string) => key[1] as Edge
const tile = (key: string) => names.indexOf(key[0])
export function extend(s: Atlas, key: string, t: number) {
  const last = s.route.at(-1)!
  if (last.tile !== tile(key)) throw Error('Cross a joined edge of ' + names[last.tile] + '.')
  const next = partner(s.joins, key)
  return [...s.route.slice(0, -1), { ...last, exit: key, t }, visit(tile(next.key))]
}
export function reversed(s: Atlas): Visit[] {
  return s.route
    .map((v, i) => {
      if (!i) return visit(v.tile, v.via)
      const prev = s.route[i - 1],
        link = partner(s.joins, prev.exit)
      return { ...visit(v.tile, v.via), exit: link.key, t: prev.t * link.sign }
    })
    .reverse()
}
export function plan(s: Atlas) {
  const { tiles, joins, route, steps, phase } = s
  if (
    !Array.isArray(tiles) ||
    tiles.length < 1 ||
    tiles.length > 6 ||
    !Array.isArray(joins) ||
    joins.length > 12 ||
    !Array.isArray(route) ||
    !route.length ||
    route.length > 9 ||
    ![12, 24, 48, 96].includes(steps) ||
    !Number.isFinite(phase) ||
    phase < 0 ||
    phase > 1
  )
    throw Error('Use 1–6 tiles and at most eight crossings.')
  if (s.shapes !== undefined) {
    if (!s.shapes || Array.isArray(s.shapes) || typeof s.shapes !== 'object')
      throw Error('Invalid tile shapes.')
    for (const [id, h] of Object.entries(s.shapes)) {
      if (id.length !== 1 || !names.slice(0, tiles.length).includes(id))
        throw Error('Unknown sculpted tile.')
      validateShape(h)
    }
  }
  const valid = new Set<string>()
  tiles.forEach((marks, i) => {
    if (!Array.isArray(marks) || marks.some((m) => !Array.isArray(m)))
      throw Error('Invalid brush data.')
    painted({ name: names[i], coordinates: ['u', 'v'], orientation: 1 }, [0, 0], marks)
    for (const e of edges) valid.add(names[i] + e)
  })
  for (const j of joins)
    if (!valid.delete(j.a) || !valid.delete(j.b) || ![1, -1].includes(j.sign))
      throw Error('Each join needs two distinct free edges and a sign.')
  for (const [i, v] of [s.x, s.a, s.T].entries())
    if (
      !Array.isArray(v) ||
      v.length !== (i === 2 ? 4 : 2) ||
      v.some((x) => !Number.isFinite(x) || Math.abs(x) > 20)
    )
      throw Error('Enter two components for x and α and four for T, each within ±20.')
  const lines = tiles.map((_, i) => 'frame ' + names[i] + '(u,v) +')
  joins.forEach((j) => lines.push('# seam ' + j.a + ' ' + j.b + ' ' + j.sign))
  let entry: UV | undefined,
    previous = '',
    pending = ''
  const legs = route.map(({ tile: k, via, exit, t }, i) => {
    if (
      !Number.isInteger(k) ||
      !tiles[k] ||
      !Array.isArray(via) ||
      via.length !== 2 ||
      via.some((x) => !Number.isFinite(x) || Math.abs(x) >= 1) ||
      typeof exit !== 'string' ||
      !Number.isFinite(t) ||
      Math.abs(t) >= 1 ||
      !!exit !== i < route.length - 1
    )
      throw Error('Invalid waypoint or crossing.')
    const id = names[k],
      points = polyline([
        ...(entry ? [entry] : []),
        via,
        ...(exit ? [boundary(edge(exit), t)] : []),
      ])
    if (points.length === 1) points.push(via, via, via)
    lines.push(
      'g' +
        i +
        (s.shapes?.[id] ? ' = sculpt(' : ' = painted(') +
        id +
        '; ' +
        points[0] +
        (s.shapes?.[id] ? '; ' + s.shapes[id] : tiles[k].map((m) => '; ' + m).join('')) +
        ')',
    )
    if (!i)
      lines.push(
        'x = tensor(' + id + '; 1; ' + s.x + ')',
        'a = tensor(' + id + '*; 1; ' + s.a + ')',
        'T = tensor(' + id + ' ' + id + '*; 1; ' + s.T + ')',
      )
    else
      lines.push(
        'J' + i + ' = stitch(P' + (i - 1) + ',g' + i + '; ' + pending + ')',
        'H' + i + ' = compose2(J' + i + ',' + previous + ')',
      )
    lines.push('P' + i + ' = along(g' + i + '; ' + steps + '; ' + points.join('; ') + ')')
    if (i) lines.push('M' + i + ' = compose2(P' + i + ',H' + i + ')')
    previous = (i ? 'M' : 'P') + i
    if (exit) {
      const link = partner(joins, exit)
      if (tile(exit) !== k || tile(link.key) !== route[i + 1].tile)
        throw Error('The route no longer follows the joins.')
      pending = [edge(exit), edge(link.key), link.sign].join(',')
      entry = boundary(edge(link.key), t * link.sign)
    }
    return { tile: k, points }
  })
  lines.push(
    'y = reframe(x,' + previous + ')',
    'b = reframe(a,' + previous + ')',
    'U = reframe(T,' + previous + ')',
    'check = pair(b,y)',
  )
  return { legs, source: lines.join('\n'), previous }
}
export function studyAtlas(s: Atlas) {
  const { legs, source, previous } = plan(s)
  const nodes = new Map(geometry(source).nodes.map((n) => [n.name, n]))
  const get = (n: string) => nodes.get(n)!
  const runs = legs.map(({ tile, points }, i) => ({
    tile,
    ...along(get('g' + i).field!, points, s.steps),
  }))
  const sheet = (n: string) => geometrySheet(get(n)).replace('Sample =', n + ' =')
  const schematic = [sheet('T'), sheet(previous), 'U = reframe(T,' + previous + ')'].join('\n')
  return { source, schematic, get, runs, drift: Math.max(...runs.map((r) => r.drift)) }
}
export type AtlasStudy = ReturnType<typeof studyAtlas>
export function carried(s: Atlas, study: AtlasStudy) {
  const { runs, get } = study,
    z = s.phase * runs.length,
    i = Math.min(Math.floor(z), runs.length - 1)
  const run = runs[i],
    j = Math.round((z - i) * (run.path.length - 1)),
    point = sample(run.points, j / (run.path.length - 1))
  const local = { ...run.transport, data: run.path[j] },
    map = i ? compose2(local, get('H' + i)) : local
  const x = reframe(get('x'), map).data,
    a = reframe(get('a'), map).data,
    T = reframe(get('T'), map).data
  const length = metricLength(s, run.tile, point, x)
  return { i, tile: run.tile, point, x, a, T, length, map }
}

export function metricLength(s: Atlas, tile: number, point: UV, x: number[]) {
  const net = s.shapes?.[names[tile]]
  if (!net) return paintScale(point, s.tiles[tile]) * Math.hypot(...x)
  const { p, q } = surfaceSample(net, point)
  return Math.hypot(x[0], x[1], p * x[0] + q * x[1])
}
export function withShape(s: Atlas, id: string, net?: number[]): Atlas {
  if (id.length !== 1 || !names.slice(0, s.tiles.length).includes(id))
    throw Error('Add this patch in the atlas first.')
  const shapes = { ...s.shapes }
  if (net) {
    validateShape(net)
    shapes[id] = net.slice()
  } else delete shapes[id]
  return { ...s, shapes, phase: 0 }
}
