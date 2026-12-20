import { wireSeries } from '../tensorscript/fields/diagram.ts'
import type { UV } from '../tensorscript/fields/paths.ts'
import { geometry } from '../tensorscript/fields/geometry.ts'
import { itinerary, blank } from './network-atlas.ts'
import { buildDiagram, type Diagram, type Comparison } from './diagram-environment.ts'
import { ribbonSource } from './ribbon.ts'
import { names } from './atlas.ts'

export function twistedStudy() {
  const s = buildDiagram(ribbonSource, 0.5)
  const map = blank(s)
  map.atlas.joins.push({ a: 'AE', b: 'AW', sign: -1 })
  map.paths['0-3'] = 'AW@0.2'
  return { ...s, map, left: 8, right: 7, steps: 96 }
}
// One stage per dependency layer. Each wire reaches its target before
// that node sends the computed result on the next layer.
export function animateNetwork(s: Diagram, c: Comparison, side: 'left' | 'right') {
  const p = s.map!,
    r = c[side]
  if (!p || r.id < 7) throw Error('Choose My atlas or Flat atlas.')
  const depth = Math.max(1, ...c.nodes.map((n) => n.depth))
  const wires = c.links.map((e) => {
    const hops = itinerary(p, e),
      via = s.bends[e.id]
    const ends = [...(via ? [via] : []), ...hops.map((h) => h.out), s.points[e.to]]
    const starts = r.departures.get(e.id)
    if (!starts || starts.length !== ends.length) throw Error('Missing route for ' + e.id)
    const legs = starts.map((key, i) => {
      const source = r.lookup.get(key)!,
        site = source.site!,
        tile = names.indexOf(site.metric.slice(1))
      const field = r.lookup.get(site.metric)!.field!
      const to = ends[i]
      const series = wireSeries(field, { ...source, site }, to, s.steps)
      let previous = -1,
        cache: ReturnType<typeof series>
      function at(index: number) {
        if (index !== previous || !cache) {
          cache = series(index)
          previous = index
        }
        return cache
      }
      return { key, tile, from: site.point, to, at }
    })
    const stage = c.nodes[e.to].depth - 1
    function sample(time: number) {
      const t = Math.min(1, Math.max(0, time * depth - stage))
      const ticks = Math.round(t * ((s.steps + 1) * legs.length - 1)),
        index = ticks % (s.steps + 1),
        part = Math.floor(ticks / (s.steps + 1))
      const leg = legs[part]
      return { ...leg.at(index), leg, index, part, t }
    }
    function snapshot(time: number) {
      const { leg, index } = sample(time)
      const line = r.lookup.get(leg.key)!.line
      const program =
        r.source.split('\n').slice(0, line).join('\n') +
        '\nprobe = wireAt(' +
        leg.key +
        '; ' +
        leg.to +
        '; ' +
        index +
        ',' +
        s.steps +
        ')'
      geometry(program)
      return program
    }
    return { e, stage, legs, sample, snapshot }
  })
  return { wires, depth, p, s, c, side }
}
export type Animation = ReturnType<typeof animateNetwork>
export function lerp(a: UV, b: UV, t: number): UV {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]
}
