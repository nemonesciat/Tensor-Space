import { compile, model, models } from '../algebra/model.ts'
export type Brush = { x: number; y: number; theta: number; gain: number; radius: number }
export function field(x: number, y: number, brushes: Brush[]) {
  let a = 1,
    b = 0,
    d = 1
  for (const p of brushes) {
    const f = p.gain * Math.exp(-((x - p.x) ** 2 + (y - p.y) ** 2) / (2 * p.radius ** 2)),
      c = Math.cos(p.theta),
      s = Math.sin(p.theta)
    a += f * c * c
    b += f * c * s
    d += f * s * s
  }
  const r = Math.hypot(a - d, 2 * b) / 2,
    m = (a + d) / 2
  return { a, b, d, angle: 0.5 * Math.atan2(2 * b, a - d), values: [m + r, m - r] }
}
export function advance(x: number, y: number, dt: number, brushes: Brush[], theta: number) {
  function velocity(x: number, y: number) {
    const { a, b, d } = field(x, y, brushes),
      u = Math.cos(theta),
      v = Math.sin(theta)
    return [a * u + b * v, b * u + d * v]
  }
  const [u, v] = velocity(x, y),
    [r, s] = velocity(x + (dt * u) / 2, y + (dt * v) / 2)
  return [x + dt * r, y + dt * s]
}
export function chart(key: string, custom: string[]) {
  const f = compile(key === 'custom' ? model('Custom', custom) : models[key])
  return (x: number, y: number) => f((x + 1) * Math.PI, y).p
}
export function fieldSource(p: ReturnType<typeof field>, theta: number) {
  const { a, b, d } = p
  return (
    'Mobility = matrix(' +
    [a, b, 0, b, d, 0, 0, 0, 1].map((n) => n.toFixed(10)).join(',') +
    ')\nDrive = vector(' +
    Math.cos(theta).toFixed(10) +
    ',' +
    Math.sin(theta).toFixed(10) +
    ',0)\nVelocity = apply(Mobility,Drive)'
  )
}
