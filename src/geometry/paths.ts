import { geometry } from '../tensorscript/fields/geometry.ts'
import { along, cubic, loopReading, type UV } from '../tensorscript/fields/paths.ts'
import { reframe } from '../tensorscript/fields/charts.ts'
import { geometrySheet } from '../schematic/typed.ts'
export type { UV }
export const surfaces = ['Sphere', 'Saddle', 'Plane']
const metrics = ['cos(v)^2,0,0,1', '1+v^2,u*v,u*v,1+u^2', '1,0,0,1']
export function polyline(vertices: UV[]) {
  const points = [vertices[0]]
  for (const b of vertices.slice(1)) {
    const a = points.at(-1)!
    for (const f of [1 / 3, 2 / 3]) points.push(a.map((x, j) => x + f * (b[j] - x)) as UV)
    points.push(b)
  }
  return points
}
export function initialPath(loop = false) {
  return {
    model: 0,
    steps: 16,
    phase: 0,
    flat: false,
    points: loop
      ? polyline([
          [0, 0],
          [0.75, 0],
          [0.75, 0.75],
          [0, 0.75],
          [0, 0],
        ])
      : ([
          [-0.8, 0],
          [-0.5, 0.94],
          [0.5, 0.94],
          [0.8, 0],
        ] as UV[]),
    pin: [] as UV[],
    x: [1, 0.2],
    a: [0.4, 1],
    T: [1, 0.4, -0.2, 0.5],
  }
}
export type PathState = ReturnType<typeof initialPath>
export function same(a: UV, b: UV) {
  return a[0] === b[0] && a[1] === b[1]
}
export function closed(p: UV[]) {
  return same(p[0], p.at(-1)!)
}
export function sample(p: UV[], t: number) {
  const z = (t * (p.length - 1)) / 3,
    i = Math.min(Math.floor(z), (p.length - 1) / 3 - 1)
  return cubic(p, i, z - i).point
}
function check(p: UV[]) {
  if (
    !Array.isArray(p) ||
    p.length < 4 ||
    p.length > 49 ||
    p.length % 3 !== 1 ||
    p.some(
      (v) =>
        !Array.isArray(v) ||
        v.length !== 2 ||
        v.some((n) => !Number.isFinite(n) || Math.abs(n) > 1),
    )
  )
    throw Error('Use up to 16 segments in the chart [−1,1]².')
}
export function studyPath(s: PathState) {
  const { points: p, model, steps, pin } = s
  check(p)
  if (
    !Array.isArray(pin) ||
    ![0, 1, 2].includes(model) ||
    ![8, 16, 32, 64].includes(steps) ||
    typeof s.flat !== 'boolean' ||
    !Number.isFinite(s.phase) ||
    s.phase < 0 ||
    s.phase > 1
  )
    throw Error('Invalid path settings.')
  if (pin.length) check(pin)
  for (const v of [s.x, s.a, s.T])
    if (
      !Array.isArray(v) ||
      v.length !== (v === s.T ? 4 : 2) ||
      v.some((n) => !Number.isFinite(n) || Math.abs(n) > 20)
    )
      throw Error('Enter pairs for x and α, four entries for T, all within ±20.')
  const route = (name: string, r: UV[]) => name + ' = along(g; ' + steps + '; ' + r.join('; ') + ')'
  const compare = pin.length > 0 && same(pin[0], p[0]) && same(pin.at(-1)!, p.at(-1)!)
  const lines = [
    'frame Patch(u,v) +',
    'g = metric(Patch; ' + p[0] + '; ' + metrics[model] + ')',
    'x = tensor(Patch; 1; ' + s.x + ')',
    'a = tensor(Patch*; 1; ' + s.a + ')',
    'T = tensor(Patch Patch*; 1; ' + s.T + ')',
    route('P', p),
    'y = reframe(x,P)',
    'b = reframe(a,P)',
    'U = reframe(T,P)',
    'direct = gaussian(g)',
  ]
  if (compare) lines.push(route('Q', pin), 'other = reframe(x,Q)', 'otherT = reframe(T,Q)')
  const nodes = new Map(geometry(lines.join('\n')).nodes.map((n) => [n.name, n]))
  const get = (name: string) => nodes.get(name)!
  const field = get('g').field!,
    run = along(field, p, steps)
  const rows = [],
    direct = get('direct').data[0]
  let warning = ''
  if (closed(p)) {
    for (const factor of [1, 0.5, 0.25, 0.125, 0.0625]) {
      const points =
        factor === 1 ? p : p.map((v) => v.map((x, j) => p[0][j] + factor * (x - p[0][j])) as UV)
      try {
        const reading = loopReading(factor === 1 ? run : along(field, points, steps))
        rows.push({ factor, points, ...reading })
        if (factor === 1)
          lines.push(
            'turn = loopAngle(P)',
            'area = tangentArea(P)',
            'measured = loopK(P)',
            'gap = sub(measured,direct)',
          )
      } catch (e) {
        warning = (e as Error).message
        break
      }
    }
  }
  const sheet = (n: string) => geometrySheet(get(n)).replace('Sample =', n + ' =')
  const schematic = [
    sheet('T'),
    sheet('P'),
    'U = reframe(T,P)',
    ...(compare ? [sheet('Q'), 'otherT = reframe(T,Q)'] : []),
  ].join('\n')
  return { source: lines.join('\n'), schematic, get, run, rows, direct, warning, compare }
}
export type Study = ReturnType<typeof studyPath>
export function at(study: Study, t: number) {
  const { run, get } = study,
    i = Math.round(t * (run.path.length - 1)),
    data = run.path[i],
    map = { ...run.transport, data }
  const carry = (n: string) => reframe(get(n), map).data
  return {
    point: sample(run.points, i / (run.path.length - 1)),
    x: carry('x'),
    a: carry('a'),
    T: carry('T'),
    data,
  }
}

export function measurementCSV(s: PathState, study: Study) {
  return [
    'surface,u,v,steps_per_segment,scale,turn_radians,signed_tangent_area,estimated_K,metric_K,absolute_error',
    ...study.rows.map((r) =>
      [
        surfaces[s.model],
        ...s.points[0],
        s.steps,
        r.factor,
        r.angle,
        r.tangentArea,
        r.estimate,
        study.direct,
        Math.abs(r.estimate - study.direct),
      ].join(','),
    ),
  ].join('\n')
}
