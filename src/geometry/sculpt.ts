import { decompose, entry, pairs } from './curvature.ts'
import { coords, offset, type Axes } from '../schematic/sheets.ts'
export const modifiers: Record<string, string> = {
  sym12: 'Symmetric · 1,2',
  skew12: 'Alternating · 1,2',
  skew34: 'Alternating · 3,4',
  exchange: 'Exchange pairs',
  bianchi: 'First Bianchi',
  weyl4: 'Weyl · ++++',
  weylL: 'Weyl · +++−',
}
export const classic = ['skew12', 'skew34', 'exchange', 'bianchi', 'weyl4']
export function modify(s: Axes, v: number[], op: string): number[] {
  const n = s.sizes
  if (!Object.hasOwn(modifiers, op)) throw Error('Unknown modifier.')
  if (op === 'sym12' || op === 'skew12' || op === 'skew34') {
    const i = op === 'skew34' ? 2 : 0
    if (!n[i] || n[i] !== n[i + 1]) throw Error('Swapped axes must have equal sizes.')
    return v.map((x, k) => {
      const a = coords(s, k)
      ;[a[i], a[i + 1]] = [a[i + 1], a[i]]
      return (x + (op === 'sym12' ? 1 : -1) * v[offset(s, a)]) / 2
    })
  }
  if (n.length !== 4 || n[0] !== n[2] || n[1] !== n[3])
    throw Error('Pair exchange needs matching pairs of axes.')
  const get = (...a: number[]) => v[offset(s, a)]
  if (op === 'exchange')
    return v.map((x, k) => {
      const [a, b, c, d] = coords(s, k)
      return (x + get(c, d, a, b)) / 2
    })
  if (!n.every((k) => k === n[0])) throw Error('Curvature needs four equal dimensions.')
  const eps = 1e-10 * Math.max(1, ...v.map(Math.abs))
  const projected = v.map((x, k) => {
    const [a, b, c, d] = coords(s, k)
    if (
      Math.max(
        Math.abs(x + get(b, a, c, d)),
        Math.abs(x + get(a, b, d, c)),
        Math.abs(x - get(c, d, a, b)),
      ) > eps
    )
      throw Error('Apply both alternating projections and pair exchange first.')
    return x - (x + get(a, c, d, b) + get(a, d, b, c)) / 3
  })
  if (op === 'bianchi') return projected
  if (n[0] !== 4 || projected.some((x, i) => Math.abs(v[i] - x) > eps))
    throw Error('Weyl needs a 4D curvature tensor satisfying Bianchi.')
  const m = pairs.map(([a, b]) => pairs.map(([c, d]) => get(a + 1, b + 1, c + 1, d + 1)))
  const W = decompose(m, op === 'weylL').parts[0]
  return v.map((_, k) => {
    const [a, b, c, d] = coords(s, k)
    return entry(W, a - 1, b - 1, c - 1, d - 1)
  })
}
