import { modify } from './sculpt.ts'
import type { Axes } from '../schematic/sheets.ts'

// Spatial axes are the columns of a rotation-free boost, time is last.
// The rapidity vector has length eta and speed tanh(eta) in units c=1.
export function observerFrame(r: number[]) {
  const eta = Math.hypot(...r)
  if (r.length !== 3 || !(eta <= 6))
    throw Error('Use three rapidity components with total length at most 6.')
  const n = r.map((x) => x / (eta || 1))
  const c = Math.cosh(eta),
    s = Math.sinh(eta)
  const space = n.map((x, i) => [...n.map((y, j) => Number(i === j) + (c - 1) * x * y), s * x])
  return { space, time: [...n.map((x) => s * x), c] }
}

export function observerTides(shape: Axes, R: number[], r: number[]) {
  if (shape.sizes.length !== 4 || shape.sizes.some((n) => n !== 4))
    throw Error('Use a covariant 4 × 4 × 4 × 4 curvature sheet, time last.')
  const projected = modify(shape, R, 'bianchi')
  const eps = Math.max(1, ...R.map(Math.abs)) * 1e-10
  if (projected.some((x, i) => Math.abs(R[i] - x) > eps))
    throw Error('Tidal maps require the first Bianchi identity.')
  const { space, time } = observerFrame(r)
  // Eij = R(e_i, u, e_j, u). Relative acceleration has the opposite sign.
  const factors = space.map((e) => e.flatMap((a) => time.map((b) => a * b)))
  return factors.flatMap((a) =>
    factors.map((b) => R.reduce((v, x, k) => v + x * a[k >> 4] * b[k % 16], 0)),
  )
}
