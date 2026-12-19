export type Matrix = number[][]
export const pairs = [
  [0, 1],
  [0, 2],
  [0, 3],
  [1, 2],
  [1, 3],
  [2, 3],
]
export const range = [0, 1, 2, 3]
const delta = (i: number, j: number) => Number(i === j)
const loc = range.map((i) =>
  range.map((j) => pairs.findIndex(([a, b]) => a === Math.min(i, j) && b === Math.max(i, j))),
)
export function entry(m: Matrix, i: number, j: number, k: number, l: number) {
  if (i === j || k === l) return 0
  return Math.sign((j - i) * (l - k)) * m[loc[i][j]][loc[k][l]]
}
export const signs = (lorentz: boolean) => [1, 1, 1, lorentz ? -1 : 1]
export function contract(m: Matrix, lorentz = false) {
  const g = signs(lorentz)
  return range.map((j) =>
    range.map((l) => range.reduce((s, i) => s + g[i] * entry(m, i, j, i, l), 0)),
  )
}
export function combine(f: (i: number, j: number) => number) {
  return pairs.map((_, i) => pairs.map((_, j) => f(i, j)))
}
export function edit(m: Matrix, i: number, j: number, x: number) {
  const next = m.map((r) => r.slice())
  next[i][j] = next[j][i] = x
  next[2][3] = next[3][2] = next[1][4] - next[0][5]
  return next
}
export function decompose(m: Matrix, lorentz = false) {
  const g = signs(lorentz)
  const metric = (i: number, j: number) => g[i] * delta(i, j)
  const ric = contract(m, lorentz)
  const scalar = range.reduce((s, i) => s + g[i] * ric[i][i], 0)
  const E = range.map((i) => range.map((j) => ric[i][j] - (scalar / 4) * metric(i, j)))
  const traceFree = combine((a, b) => {
    const [i, j] = pairs[a],
      [k, l] = pairs[b]
    return (
      (E[i][k] * metric(j, l) +
        E[j][l] * metric(i, k) -
        E[i][l] * metric(j, k) -
        E[j][k] * metric(i, l)) /
      2
    )
  })
  const constant = combine((a, b) => (delta(a, b) * g[pairs[a][0]] * g[pairs[a][1]] * scalar) / 12)
  const weyl = combine((a, b) => m[a][b] - constant[a][b] - traceFree[a][b])
  return { ric, scalar, E, parts: [weyl, traceFree, constant] }
}
export function preset(n: number, lorentz = false) {
  const diag = [
    [4, 1, 2, -1, 3, 2],
    [1, 1, 1, 1, 1, 1],
    [2, -1, -1, -1, -1, 2],
    [3, 2, 1, -1, -2, -3],
    [0, 0, 0, 0, 0, 0],
  ][n]
  let m = combine((i, j) => (i === j ? diag[i] * (lorentz && pairs[i][1] === 3 ? -1 : 1) : 0))
  if (!n) m = edit(edit(edit(m, 0, 1, 1.5), 0, 5, 1), 1, 4, 0.5)
  return m
}
export const initial = () => ({
  open: false,
  lorentz: false,
  m: preset(0),
  layers: [true, true, true],
  indices: [0, 1, 0, 1],
})
export function validateCurve(c: ReturnType<typeof initial>) {
  if (c.lorentz === undefined) c.lorentz = false
  if (typeof c.lorentz !== 'boolean') throw Error('Invalid signature')
  const m = c.m
  if (
    typeof c.open !== 'boolean' ||
    !Array.isArray(c.layers) ||
    c.layers.length !== 3 ||
    !c.layers.every((x) => typeof x === 'boolean') ||
    !Array.isArray(c.indices) ||
    c.indices.length !== 4 ||
    !c.indices.every((x) => range.includes(x)) ||
    !Array.isArray(m) ||
    m.length !== 6 ||
    !m.every(
      (r) =>
        Array.isArray(r) &&
        r.length === 6 &&
        r.every((x) => Number.isFinite(x) && Math.abs(x) <= 2e6),
    ) ||
    m.some((r, i) => r.some((x, j) => x !== m[j][i])) ||
    m[2][3] !== m[1][4] - m[0][5]
  )
    throw Error('Invalid curvature data')
  return c
}
export function sectional(m: Matrix, i: number, j: number, k: number, angle: number) {
  const c = Math.cos(angle),
    s = Math.sin(angle)
  return (
    c * c * entry(m, i, j, i, j) + 2 * c * s * entry(m, i, j, k, j) + s * s * entry(m, k, j, k, j)
  )
}
