import { geometry } from '../tensorscript/fields/geometry.ts'
import { wireSeries } from '../tensorscript/fields/diagram.ts'
import type { UV } from '../tensorscript/fields/paths.ts'

export const initial = () => ({
  count: 2,
  gain: 0.56,
  retention: 0.76,
  radius: 0.48,
  stride: 0.35,
  b: 16,
  angle: 0.4,
  x: 0.6,
  y: -0.2,
  weights: [1, 1, 1],
  headings: [8, 199, 78],
  control: 1,
  steps: 24,
})
export type Settings = ReturnType<typeof initial>
const starts: UV[] = [
  [-0.55, -0.18],
  [0.55, 0.24],
  [0.08, -0.52],
]
export function ensemble(s: Settings, compare = false) {
  if (
    ![2, 3].includes(s.count) ||
    ![0, 1, 2, 3, 4].includes(s.control) ||
    ![0, 4, 8, 16, 32].includes(s.b) ||
    ![24, 48, 96].includes(s.steps) ||
    ![s.weights, s.headings].every(
      (a) => Array.isArray(a) && a.length === 3 && a.every(Number.isFinite),
    ) ||
    ![s.angle, s.x, s.y, s.stride, s.gain, s.retention, s.radius].every(Number.isFinite) ||
    s.weights.some((w) => Math.abs(w) > 1)
  )
    throw Error('Check the ensemble settings.')
  const rounds = s.count === 2 ? 12 : 8
  const names = ['A', 'B', 'C'].slice(0, s.count)
  const weights = names.map((_, i) =>
    compare && (s.control === i || s.control === 3) ? 0 : s.weights[i],
  )
  const params = [compare && s.control === 4 ? 0 : s.b, s.gain, s.retention, s.radius]
  const lines = ['frame Plane(u,v) +', 'g0 = painted(Plane; 0,0)']
  names.forEach((n, j) => {
    const t = (s.headings[j] * Math.PI) / 180
    lines.push(
      n + '0 = vertex3(g0; ' + starts[j] + '; vector; ' + [Math.cos(t), Math.sin(t), 0] + ')',
    )
  })
  for (let i = 0; i < rounds; i++) {
    const k = i + 1
    const hits = names.map((n) => 'hit' + n + k)
    names.forEach((n, j) =>
      lines.push(hits[j] + ' = advanceAt(' + n + i + '; ' + [s.stride, s.steps] + ')'),
    )
    lines.push(
      'g' +
        k +
        ' = sharedStep(' +
        hits +
        '; ' +
        params +
        '; ' +
        weights +
        (i ? '' : '; ' + [s.angle, s.x, s.y]) +
        ')',
    )
    names.forEach((n, j) => lines.push(n + k + ' = resumeAt(' + hits[j] + ',g' + k + ')'))
  }
  const source = lines.join('\n')
  const table = new Map(geometry(source).nodes.map((n) => [n.name, n]))
  const frames = Array.from({ length: rounds + 1 }, (_, i) => ({
    metric: table.get('g' + i)!,
    agents: names.map((n) => table.get(n + i)!),
  }))
  const samples = new Map<number, ReturnType<typeof wireSeries>[]>()
  function read(t: number) {
    const done = Math.max(0, Math.min(rounds, t)),
      i = Math.floor(done)
    const f = frames[i]
    if (i === done) return f.agents.map((v) => ({ point: v.site!.point, data: v.data }))
    if (!samples.has(i))
      samples.set(
        i,
        f.agents.map((a, j) =>
          wireSeries(
            f.metric.field!,
            { ...a, site: a.site! },
            frames[i + 1].agents[j].site!.point,
            s.steps,
          ),
        ),
      )
    return samples.get(i)!.map((fn) => {
      const a = fn(Math.round((done - i) * s.steps))
      return { point: a.site.point, data: a.value.data }
    })
  }
  return { source, frames, read, rounds, names }
}
export type Flock = ReturnType<typeof ensemble>
export function experiment(s: Settings) {
  const live = ensemble(s),
    ref = ensemble(s, true)
  const rows = live.frames.map(({ metric, agents }, i) =>
    agents.map((a, j) => {
      const p = a.site!.point,
        b = ref.frames[i].agents[j],
        q = b.site!.point
      const e = metric.events?.[j]
      return {
        round: i,
        id: live.names[j],
        u: p[0],
        v: p[1],
        x: a.data[0],
        y: a.data[1],
        strength: e?.strength ?? 0,
        theta: e?.next.t ?? s.angle,
        memoryX: e?.next.x ?? s.x,
        memoryY: e?.next.y ?? s.y,
        controlU: q[0],
        controlV: q[1],
        gap: Math.hypot(p[0] - q[0], p[1] - q[1]),
      }
    }),
  )
  const csv = [
    Object.keys(rows[0][0]).join(','),
    ...rows.flat().map((v) => Object.values(v).join(',')),
  ].join('\n')
  return { live, ref, rows, csv }
}
export type Experiment = ReturnType<typeof experiment>
