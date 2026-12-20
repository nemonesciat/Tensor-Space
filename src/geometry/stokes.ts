import { compileFields, patchSampler } from '../tensorscript/fields/calculus.ts'
import type { Point } from '../tensorscript/fields/stokes.ts'
import { check } from '../project/archive.ts'

export const fields = [
  ['-y', 'x', 'x*y'],
  ['0', 'x^3', '0'],
  ['2*x', '2*y', '2*z'],
  ['0', '0', 'x'],
]
export function ring(n: number): Point[] {
  return Array.from({ length: n }, (_, i) => [
    +(1.45 * Math.cos((i * 2 * Math.PI) / n)).toFixed(3),
    +(1.45 * Math.sin((i * 2 * Math.PI) / n)).toFixed(3),
  ])
}
export const startPatch = () => ({
  vertices: ring(8),
  field: fields[0].slice(),
  bend: 0.45,
  steps: 8,
  yaw: 0.5,
  tilt: 0.57,
  zoom: 1,
})
export type Experiment = ReturnType<typeof startPatch>
export function study(s: Experiment) {
  check(
    Array.isArray(s.field) &&
      s.field.length === 3 &&
      s.field.every(
        (x) => typeof x === 'string' && x.length <= 500 && /^[xyz0-9+*^() \t-]+$/.test(x),
      ),
    'Use integer polynomials in x, y and z with explicit *.',
  )
  check(
    [s.bend, s.yaw, s.tilt, s.zoom].every(Number.isFinite) &&
      s.zoom >= 0.3 &&
      s.zoom <= 5 &&
      Math.abs(s.bend) <= 0.8 &&
      s.tilt >= 0.15 &&
      s.tilt <= 1.5 &&
      Number.isInteger(s.steps) &&
      s.steps >= 1 &&
      s.steps <= 24,
  )
  check(
    Array.isArray(s.vertices) &&
      s.vertices.length >= 3 &&
      s.vertices.length <= 24 &&
      s.vertices.every(
        (p) =>
          Array.isArray(p) &&
          p.length === 2 &&
          p.every((v) => Number.isFinite(v) && Math.abs(v) <= 1.9),
      ),
  )
  const source = [
    'chart Cartesian(x,y,z)',
    'F = vector(' + s.field.join(',') + ')',
    'alpha = flat(F)',
    'beta = d(alpha)',
    'dual = star(beta)',
    'spin = sharp(dual)',
    'rotation = curl(F)',
    'assert spin = rotation',
    'closed = d(beta)',
    'assert closed = zero',
    'dx = form1(1,0,0)',
    'dy = form1(0,1,0)',
    'area = wedge(dx,dy)',
    'stokes alpha beta (' +
      [s.bend, s.steps].join(',') +
      '; ' +
      s.vertices.map((p) => p.join(',')).join('; ') +
      ')',
  ].join('\n')
  const program = compileFields(source)
  const sample = patchSampler(program)
  // Each radial midpoint rule is shared by both adjacent sectors.
  const spokes = s.vertices.map(([x, y]) => {
    let sum = 0
    for (let i = 0; i < s.steps; i++) {
      const t = (i + 0.5) / s.steps,
        [a, b] = sample([x * t, y * t])
      sum += (a * x + b * y) / s.steps
    }
    return sum
  })
  return {
    source,
    spokes,
    sample,
    result: program.integral!,
    curl: program.nodes.find((n) => n.name === 'spin')!.components,
    verified: program.checks.every((c) => c.pass),
  }
}
// Center an integer polynomial vortex at the nearest half-grid point.
export function stamp(field: string[], [x, y]: Point, sign: number) {
  const u = '(2*x-(' + Math.round(x * 2) + '))',
    v = '(2*y-(' + Math.round(y * 2) + '))'
  const r = '*(8-' + u + '^2-' + v + '^2)'
  return [
    field[0] + (sign > 0 ? '-' : '+') + v + r,
    field[1] + (sign > 0 ? '+' : '-') + u + r,
    field[2],
  ]
}
