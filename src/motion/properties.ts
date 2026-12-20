import { determinant, principal, type M } from '../algebra/spaces.ts'
import type { NodeResult } from '../schematic/schematic.ts'
export type Properties = Record<string, number | string>
export const display = (v: number | string) =>
  typeof v === 'number' ? String(+v.toPrecision(5)) : v
const epsilon = 1e-10
// Complete pivoting. The input has already been scaled by max(1, peak magnitude).
function rank(m: M) {
  const a = m.map((row) => row.slice())
  for (let k = 0; k < 3; k++) {
    let x = k,
      y = k
    for (let i = k; i < 3; i++)
      for (let j = k; j < 3; j++)
        if (Math.abs(a[i][j]) > Math.abs(a[x][y])) {
          x = i
          y = j
        }
    if (Math.abs(a[x][y]) <= epsilon) return k
    ;[a[k], a[x]] = [a[x], a[k]]
    for (const row of a) [row[k], row[y]] = [row[y], row[k]]
    for (let i = k + 1; i < 3; i++)
      for (let j = k + 1; j < 3; j++) a[i][j] -= (a[i][k] / a[k][k]) * a[k][j]
  }
  return 3
}
// Roots of the centered characteristic polynomial for nonsymmetric real maps.
function spectrum(m: M, scale: number) {
  const mean = (m[0][0] + m[1][1] + m[2][2]) / 3
  const a = m.map((row, i) => row.map((v, j) => v - (i === j ? mean : 0)))
  const q = determinant(a) / 2
  const h = a.reduce((s, row, i) => s + row.reduce((t, v, j) => t + v * a[j][i], 0), 0) / 6
  const d = q * q - h ** 3
  const real = (u: number) => display((u + mean) * scale)
  if (d <= 0 && h > 0) {
    const angle = Math.acos(Math.min(1, Math.max(-1, q / h ** 1.5))) / 3
    return [0, 1, 2]
      .map((k) => real(2 * Math.sqrt(h) * Math.cos(angle + (k * 2 * Math.PI) / 3)))
      .join(', ')
  }
  const u = Math.cbrt(q + Math.sqrt(Math.max(d, 0))),
    v = Math.cbrt(q - Math.sqrt(Math.max(d, 0)))
  const im = (Math.abs(u - v) * Math.sqrt(3)) / 2
  return (
    real(u + v) +
    ', ' +
    real(-(u + v) / 2) +
    (im > epsilon ? ' ± ' + display(im * scale) + 'i' : ' (twice)')
  )
}
export function properties(n: NodeResult): Properties {
  const a = n.value
  if (!a.length) return { Value: 'undefined' }
  if (n.kind === 'scalar' || n.kind === 'function') return { Value: a[0] }
  const norm = Math.hypot(...a)
  if (n.kind !== 'map')
    return {
      Norm: norm,
      Components: a.length,
      Order: n.axes?.sizes.length ?? (n.kind === 'bilinear' ? 3 : 1),
    }
  const scale = Math.max(1, ...a.map(Math.abs))
  const m = [0, 3, 6].map((i) => a.slice(i, i + 3).map((v) => v / scale))
  const r = rank(m),
    det = determinant(m)
  const symmetric = m.every((row, i) => row.every((v, j) => Math.abs(v - m[j][i]) <= epsilon))
  const props: Properties = {
    Rank: r,
    Nullity: 3 - r,
    Determinant: det * scale * scale * scale,
    Trace: a[0] + a[4] + a[8],
    Norm: norm,
    Symmetric: symmetric ? 'yes' : 'no',
    Invertible: r === 3 ? 'yes' : 'no',
    Orientation: r < 3 ? 'collapsed' : det < 0 ? 'reversed' : 'preserved',
  }
  if (symmetric) {
    const info = principal(m.map((row, i) => row.map((v, j) => (v + m[j][i]) / 2)))
    props.Signature = [1, -1, 0]
      .map(
        (s) => info.values.filter((v) => (Math.abs(v) <= epsilon ? 0 : Math.sign(v)) === s).length,
      )
      .join(' / ')
    props.Eigenvalues = info.values.map((v) => display(v * scale)).join(', ')
  } else props.Eigenvalues = spectrum(m, scale)
  for (const k of Object.keys(props))
    if (typeof props[k] === 'number' && !Number.isFinite(props[k])) props[k] = 'overflow'
  return props
}
