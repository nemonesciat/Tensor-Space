import { combine, pairs, type Matrix } from './curvature.ts'
import { observerFrame } from './observer.ts'
import { I, principal, product, transpose } from '../algebra/spaces.ts'

// The first three vectors span the positive definite space perpendicular to u.
// The parameter is a rotation in Euclidean signature and rapidity in spacetime.
export function sphereFrame(lorentz: boolean, axis: number, angle: number) {
  if (!Number.isInteger(axis) || axis < 0 || axis > 2 || !Number.isFinite(angle))
    throw Error('Invalid frame.')
  if (lorentz) return observerFrame(I[axis].map((x) => x * angle))
  const space = I.map((row) => [...row, 0])
  const time = [0, 0, 0, Math.cos(angle)]
  time[axis] = Math.sin(angle)
  space[axis][axis] = Math.cos(angle)
  space[axis][3] = -Math.sin(angle)
  return { space, time }
}

export function sphereTides(m: Matrix, { space, time }: ReturnType<typeof sphereFrame>) {
  const planes = space.map((e) => pairs.map(([i, j]) => e[i] * time[j] - e[j] * time[i]))
  return product(product(planes, m), transpose(planes))
}

export function sphereModels(
  selected: Matrix,
  parts: Matrix[],
  frame: ReturnType<typeof sphereFrame>,
) {
  const ricci = combine((i, j) => parts[1][i][j] + parts[2][i][j])
  return [selected, parts[0], ricci].map((m) => {
    const tide = sphereTides(m, frame)
    return { tide, ...principal(tide) }
  })
}

// J'' = -TJ, J(0) = I, J'(0) = 0. Taylor orders are in the parameter,
// under the same fixed-tidal assumption as the closed form.
export function sphereShape(
  model: ReturnType<typeof sphereModels>[number],
  s: number,
  order: 0 | 2 | 4,
) {
  const { frame, values } = model
  const exact = values.map((x) =>
    x < 0 ? Math.cosh(s * Math.sqrt(-x)) : Math.cos(s * Math.sqrt(x)),
  )
  const lengths =
    order === 0
      ? exact
      : values.map((x) => {
          const q = s * s * x
          return 1 - q / 2 + (order === 4 ? (q * q) / 24 : 0)
        })
  const map = product(
    frame,
    transpose(frame).map((row, i) => row.map((x) => x * lengths[i])),
  )
  return {
    map,
    lengths,
    volume: Math.abs(lengths.reduce((a, b) => a * b, 1)),
    error: Math.hypot(...lengths.map((x, i) => x - exact[i])),
  }
}
