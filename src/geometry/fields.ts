import { expression } from '../algebra/model.ts'
export const charts = {
  Plane: ['u', 'v', '0', '-v', 'u', '-v', 'u'],
  Torus: [
    '(1+0.36*cos(pi*v))*cos(pi*u)',
    '(1+0.36*cos(pi*v))*sin(pi*u)',
    '0.36*sin(pi*v)',
    '0.6',
    '0.24',
    'sin(pi*v)',
    'cos(pi*u)',
  ],
  Helicoid: ['u*cos(pi*v)', 'u*sin(pi*v)', 'v', '0', '1', '0', 'u^2'],
  Saddle: ['u', 'v', 'u^2-v^2', 'u', '-v', 'v', 'u'],
}
type Fn = (u: number, v: number) => number
export function field(src: string[], t: number) {
  if (src.length !== 7 || !Number.isFinite(t)) throw Error('Supply seven coordinate expressions.')
  const f = src.map((text) => {
    const g = expression(text, ['u', 'v', 't'])
    return (u: number, v: number) => {
      const x = g({ u, v, t })
      if (!Number.isFinite(x) || Math.abs(x) > 1e6)
        throw Error('Undefined or oversized field near ' + u.toFixed(3) + ', ' + v.toFixed(3))
      return x
    }
  })
  const h = 1e-5
  const du = (g: Fn, u: number, v: number) => (g(u + h, v) - g(u - h, v)) / (2 * h)
  const dv = (g: Fn, u: number, v: number) => (g(u, v + h) - g(u, v - h)) / (2 * h)
  const [x, y, z, P, Q, A, B] = f
  const pos = (u: number, v: number) => [x(u, v), y(u, v), z(u, v)]
  const pairing = (u: number, v: number) => P(u, v) * A(u, v) + Q(u, v) * B(u, v)
  function sample(u: number, v: number) {
    const ru = f.slice(0, 3).map((g) => du(g, u, v)),
      rv = f.slice(0, 3).map((g) => dv(g, u, v))
    const p = P(u, v),
      q = Q(u, v),
      a = A(u, v),
      b = B(u, v)
    const area = Math.hypot(
      ...ru.map((_, i) => ru[(i + 1) % 3] * rv[(i + 2) % 3] - ru[(i + 2) % 3] * rv[(i + 1) % 3]),
    )
    if (area < 1e-8) throw Error('Singular chart at this sample.')
    const exterior = du(B, u, v) - dv(A, u, v)
    const lie = [
      p * du(A, u, v) + q * dv(A, u, v) + a * du(P, u, v) + b * du(Q, u, v),
      p * du(B, u, v) + q * dv(B, u, v) + a * dv(P, u, v) + b * dv(Q, u, v),
    ]
    const cartan = [du(pairing, u, v) - q * exterior, dv(pairing, u, v) + p * exterior]
    return {
      pos: pos(u, v),
      vector: ru.map((r, i) => r * p + rv[i] * q),
      area,
      exterior,
      lie,
      cartan,
      error: Math.hypot(lie[0] - cartan[0], lie[1] - cartan[1]),
    }
  }
  function flow(u: number, v: number) {
    const line = [pos(u, v)]
    for (let i = 0; i < 120; i++) {
      const dt = 0.022,
        m = u + (dt * P(u, v)) / 2,
        n = v + (dt * Q(u, v)) / 2
      u += dt * P(m, n)
      v += dt * Q(m, n)
      if (Math.max(Math.abs(u), Math.abs(v)) > 1) break
      line.push(pos(u, v))
    }
    return line
  }
  return { pos, sample, flow }
}

export function readChart(raw: unknown) {
  const c = raw as { expressions: string[]; sliders: number[] }
  if (
    !c ||
    !Array.isArray(c.expressions) ||
    !Array.isArray(c.sliders) ||
    c.sliders.length !== 4 ||
    c.sliders.some((x) => !Number.isFinite(x) || Math.abs(x) > 1)
  )
    throw Error('Expected a chart with four slider settings.')
  field(c.expressions, c.sliders[2]).sample(c.sliders[0], c.sliders[1])
  return c
}
