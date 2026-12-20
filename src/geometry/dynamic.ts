import { geometry } from '../tensorscript/fields/geometry.ts'
import { wireSeries } from '../tensorscript/fields/diagram.ts'
import { gaussian, type UV } from '../tensorscript/fields/paths.ts'
import { square } from '../tensorscript/fields/atlas.ts'
import type { Tensor } from '../tensorscript/fields/slots.ts'
export function dynamicSeed(t: Tensor) {
  return {
    sizes: t.slots.map((s) => s.frame.coordinates.length),
    dual: t.slots.map((s) => s.dual),
    unit: t.unit,
    data: t.data.slice(),
  }
}
export function defaults() {
  return {
    b: 16,
    gain: 0.54,
    retention: 0.78,
    radius: 0.52,
    angle: 0.4,
    x: 0.6,
    y: -0.2,
    steps: 24,
    ticks: 12,
    row: 1,
    seed: { sizes: [3], dual: [false], unit: '1', data: [1, 0, 0] },
    path: [
      [-0.42, -0.25],
      [0.28, -0.3],
      [0.32, 0.28],
      [-0.35, 0.32],
    ] as UV[],
  }
}
export type Config = ReturnType<typeof defaults>
export function program(s: Config) {
  const { seed, path } = s
  if (
    !Number.isInteger(s.row) ||
    ![s.b, s.gain, s.retention, s.radius, s.angle, s.x, s.y, s.row].every(Number.isFinite) ||
    !Number.isInteger(s.ticks) ||
    s.ticks < 1 ||
    s.ticks > 20 ||
    ![12, 24, 48, 96].includes(s.steps)
  )
    throw Error('Choose 1–20 legs and a supported integration grid.')
  if (!Array.isArray(path) || path.length < 2 || path.length > 20)
    throw Error('Give 2–20 chart points.')
  for (const point of path) {
    if (!Array.isArray(point)) throw Error('Expected coordinate pairs.')
    square(point)
  }
  if (
    !Array.isArray(seed.sizes) ||
    !seed.sizes.length ||
    seed.sizes.length > 8 ||
    !seed.sizes.every((x) => Number.isInteger(x) && x >= 2 && x <= 12) ||
    !Array.isArray(seed.dual) ||
    seed.dual.length !== seed.sizes.length ||
    !seed.dual.every((x) => typeof x === 'boolean') ||
    typeof seed.unit !== 'string' ||
    !/^(1|[A-Za-z]\w{0,23})$/.test(seed.unit) ||
    !Array.isArray(seed.data) ||
    seed.data.length !== seed.sizes.reduce((a, b) => a * b, 1) ||
    seed.data.length > 16384 ||
    !seed.data.every(Number.isFinite)
  )
    throw Error('Start with a finite tensor of rank 1–8.')
  const sig = seed.sizes.map((x, i) => x + (seed.dual[i] ? 'd' : 'u')).join(' ')
  const entries = seed.data.flatMap((x, i) => (x ? [i + 1 + '=' + x] : [])).join(',') || '0'
  const controls = [s.b, s.gain, s.retention, s.radius, 1 + (s.row - 1) * seed.sizes.at(-1)!]
  const lines = [
    'frame A(u,v) +',
    'g0 = painted(A; 0,0)',
    'T0 = sheetAt(g0; ' + path[0] + '; ' + sig + '; ' + seed.unit + '; ' + entries + ')',
  ]
  for (let i = 0; i < s.ticks; i++) {
    const k = i + 1
    lines.push(
      'hit' +
        k +
        ' = vertex3(g' +
        i +
        '; ' +
        path[k % path.length] +
        '; pass; T' +
        i +
        '; ' +
        s.steps +
        ')',
      'g' +
        k +
        ' = metricStep(hit' +
        k +
        '; ' +
        controls +
        (i ? '' : '; ' + [s.angle, s.x, s.y]) +
        ')',
      'T' + k + ' = resumeAt(hit' + k + ',g' + k + ')',
    )
  }
  return lines.join('\n')
}
export function simulate(s: Config) {
  const source = program(s)
  const table = new Map(geometry(source).nodes.map((n) => [n.name, n]))
  const legs = Array.from({ length: s.ticks }, (_, i) => {
    const start = table.get('T' + i)!,
      metric = table.get('g' + i)!,
      after = table.get('g' + (i + 1))!,
      end = table.get('hit' + (i + 1))!
    const info = after.evolution!,
      point = end.site!.point
    let sample: ReturnType<typeof wireSeries> | undefined
    function at(k: number) {
      sample ??= wireSeries(metric.field!, { ...start, site: start.site! }, point, s.steps)
      return sample(k)
    }
    return {
      start,
      metric,
      after,
      end,
      point,
      info,
      at,
      K: gaussian(after.field!),
      scale: Math.sqrt(after.data[0]),
    }
  })
  function read(tick: number) {
    const index = Math.min(s.ticks - 1, Math.floor(tick))
    const leg = legs[index],
      k = Math.round((tick - index) * s.steps)
    const sample = leg.at(k)
    const done = Math.floor(tick)
    return { ...sample, leg, index, k, done, metric: done > index ? leg.after : leg.metric }
  }
  return { source, legs, read, s }
}
export type Run = ReturnType<typeof simulate>
export function csv(a: Run) {
  return [
    'leg,u,v,theta,x,y,turn,signal,strength,scaleAfter,KAfter,norm,' +
      a.s.seed.data.map((_, i) => 'T' + (i + 1)).join(','),
    ...a.legs.map(({ info: q, point, scale, K, end }, i) =>
      [
        i + 1,
        ...point,
        q.state.t,
        q.state.x,
        q.state.y,
        q.turn,
        q.signal,
        q.strength,
        scale,
        K,
        Math.hypot(...end.data),
        ...end.data,
      ].join(','),
    ),
  ].join('\n')
}
