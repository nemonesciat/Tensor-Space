import { chain, dot, rank, type Tensor, type Mat } from './math.ts'
export type M = number[][]
export type V = number[]
export const I = [
  [1, 0, 0],
  [0, 1, 0],
  [0, 0, 1],
]
export const standardMetric = [
  [1, 0, 0],
  [0, 1, 0],
  [0, 0, -1],
]
export const transpose = (a: M) => a[0].map((_, i) => a.map((r) => r[i]))
export const apply = (a: M, v: V) => a.map((row) => row.reduce((s, x, i) => s + x * v[i], 0))
export const product = (a: M, b: M) => transpose(transpose(b).map((v) => apply(a, v)))
export const determinant = ([[a, b, c], [d, e, f], [g, h, i]]: M) =>
  a * (e * i - f * h) - b * (d * i - f * g) + c * (d * h - e * g)
export function inverse(m: M) {
  const [[a, b, c], [d, e, f], [g, h, i]] = m,
    D = determinant(m)
  if (Math.abs(D) <= 1e-12 * Math.max(...m.flat().map(Math.abs)) ** 3)
    throw Error('Basis is singular or ill-conditioned')
  return [
    [e * i - f * h, c * h - b * i, b * f - c * e],
    [f * g - d * i, a * i - c * g, c * d - a * f],
    [d * h - e * g, b * g - a * h, a * e - b * d],
  ].map((r) => r.map((v) => v / D))
}
export const coordinates = (a: M, b: M) => product(inverse(b), product(a, b))
export const pullback = (g: M, a: M) => product(transpose(a), product(g, a))
export function maps(nodes: Tensor[], id: string) {
  const start = nodes.find((t) => t.id === id)
  if (!start) return []
  const { list, loop } = chain(nodes, start)
  if (loop) return []
  return list.filter((t) => t.m.length === 3 && t.m[0].length === 3)
}
export function compose(list: Tensor[], p = 0) {
  let result: Mat = I.map((r) => r.map((x) => [x, 0]))
  for (const t of list) {
    if (t.m.flat().some((z) => z[1]))
      throw Error('This map has imaginary entries. Choose a real map.')
    if (p && t.m.flat().some((z) => !Number.isInteger(z[0])))
      throw Error('This field needs integer maps.')
    if (
      !p &&
      t.m.flat().every((z) => Number.isInteger(z[0])) &&
      result.flat().every((z) => Number.isInteger(z[0])) &&
      3 *
        Math.max(...t.m.flat().map((z) => Math.abs(z[0]))) *
        Math.max(...result.flat().map((z) => Math.abs(z[0]))) >
        Number.MAX_SAFE_INTEGER
    )
      throw Error('Integer product exceeds safe precision.')
    result = dot(t.m, result, p)
  }
  return result.map((r) => r.map((z) => z[0]))
}
export function fieldInfo(a: M, p: number) {
  const r = rank(
    a.map((row) => row.map((x) => [x, 0])),
    p,
  )
  return { rank: r, size: p ** r, fiber: p ** (3 - r) }
}
export function integral(a: M) {
  if (!a.flat().every(Number.isSafeInteger))
    throw Error('This space requires safe integer entries.')
  if (Math.max(...a.flat().map(Math.abs)) > 110000)
    throw Error('Map too large for exact lattice statistics.')
  return a
}
export function torus(a: M, u: number, v: number) {
  if (a[2][0] || a[2][1]) throw Error('The xy plane must be invariant.')
  return a.slice(0, 2).map((r) => {
    const x = r[0] * u + r[1] * v
    return x - Math.floor(x)
  })
}
// Symmetric Jacobi rotations. Columns of frame are the principal directions.
export function principal(g: M) {
  const identity: M = g.map((row, i) => row.map((_, j) => Number(i === j)))
  const pairs = g.flatMap((_, i) =>
    Array.from({ length: g.length - i - 1 }, (_, k) => [i, i + k + 1]),
  )
  let a = g,
    frame = identity
  for (let n = 0; pairs.length && n < Math.max(40, 8 * g.length * g.length); n++) {
    const [i, j] = pairs.reduce((best, p) =>
      Math.abs(a[p[0]][p[1]]) > Math.abs(a[best[0]][best[1]]) ? p : best,
    )
    if (Math.abs(a[i][j]) <= Math.max(...a.flat().map(Math.abs)) * 1e-13) break
    const t = 0.5 * Math.atan2(2 * a[i][j], a[i][i] - a[j][j])
    const R = identity.map((r) => r.slice())
    R[i][i] = R[j][j] = Math.cos(t)
    R[i][j] = -Math.sin(t)
    R[j][i] = Math.sin(t)
    a = pullback(a, R)
    frame = product(frame, R)
  }
  const eps = Math.max(...a.flat().map(Math.abs)) * 1e-10
  const values = a.map((r, i) => (Math.abs(r[i]) <= eps ? 0 : r[i]))
  return {
    frame,
    values,
    signature: [1, -1, 0].map((s) => values.filter((x) => Math.sign(x) === s).length),
  }
}
