import type { Point } from '../algebra/model.ts'
import { product } from '../algebra/spaces.ts'
function validate(s: number, n: number) {
  if (!Number.isFinite(s) || !Number.isInteger(n) || n < 0 || n > 12)
    throw Error('Use a finite multiplier and 0–12 whole steps.')
}
export function iterateMatrix(a: number[], s: number, n: number) {
  validate(s, n)
  const step = [0, 3, 6].map((i) => a.slice(i, i + 3).map((x) => x * s))
  let out = [
    [1, 0, 0],
    [0, 1, 0],
    [0, 0, 1],
  ]
  for (let i = 0; i < n; i++) out = product(step, out)
  return out.flat()
}
export function iterateField(f: (p: Point) => Point, s: number, n: number) {
  validate(s, n)
  return (p: Point) => {
    let q = p
    for (let i = 0; i < n; i++) {
      q = f(q).map((x) => x * s) as Point
      if (!q.every((x) => Number.isFinite(x) && Math.abs(x) < 1e12))
        throw Error('Outside display range. Reduce the multiplier or steps.')
    }
    return q
  }
}
