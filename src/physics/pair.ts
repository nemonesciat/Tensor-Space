// Complex numbers as [real, imaginary], computational basis 00,01,10,11.
export type C = [number, number]
export type Ket = C[]
export const gates = ['H A', 'H B', 'CNOT', 'CZ', 'Phase', 'Y A', 'Y B']
export function start(): Ket {
  return [
    [1, 0],
    [0, 0],
    [0, 0],
    [0, 0],
  ]
}
export function gate(v: Ket, name: string, angle = 0): Ket {
  if (name === 'CNOT') return [v[0], v[1], v[3], v[2]]
  if (name === 'CZ' || name === 'Phase') {
    const [a, b] = v[3],
      t = name === 'CZ' ? Math.PI : angle
    return [
      ...v.slice(0, 3),
      [a * Math.cos(t) - b * Math.sin(t), a * Math.sin(t) + b * Math.cos(t)],
    ]
  }
  if (!gates.includes(name)) throw Error('Unknown gate')
  const mask = name.endsWith('A') ? 2 : 1,
    h = name.startsWith('H')
  const c = h ? Math.SQRT1_2 : Math.cos(angle / 2),
    s = h ? c : Math.sin(angle / 2)
  return v.map(
    (x, i) =>
      x.map(
        (a, j) => (h && i & mask ? -c : c) * a + (h || i & mask ? s : -s) * v[i ^ mask][j],
      ) as C,
  )
}
export function density(v: Ket) {
  return v.flatMap(([a, b]) => v.map(([c, d]) => [a * c + b * d, b * c - a * d] as C))
}
export function reduce(rho: C[], keep: 'A' | 'B') {
  const step = keep === 'A' ? 2 : 1,
    other = 3 - step
  return [0, 1, 4, 5].map((i) => rho[i * step].map((x, j) => x + rho[i * step + 5 * other][j]) as C)
}
export function bloch(r: C[]) {
  return [2 * r[1][0], -2 * r[1][1], r[0][0] - r[3][0]]
}
export function entropy(r: C[]) {
  const p = Math.min(1, (1 + Math.hypot(...bloch(r))) / 2)
  return p === 1 ? 0 : -p * Math.log2(p) - (1 - p) * Math.log2(1 - p)
}
export function analyze(v: Ket) {
  const rho = density(v),
    a = reduce(rho, 'A'),
    b = reduce(rho, 'B')
  // Pauli action on each basis column, then take the expectation.
  const corr = Array.from({ length: 9 }, (_, n) => {
    let sum = 0
    v.forEach(([re, im], i) => {
      let k = i
      for (const [axis, mask] of [
        [Math.floor(n / 3), 2],
        [n % 3, 1],
      ]) {
        const sign = i & mask ? -1 : 1
        if (axis !== 2) k ^= mask
        if (axis === 1) [re, im] = [-sign * im, sign * re]
        if (axis === 2) {
          re *= sign
          im *= sign
        }
      }
      sum += re * v[k][0] + im * v[k][1]
    })
    return sum
  })
  return { a, b, corr, S: entropy(a), rho }
}
export function bell(c: number[], angles: number[]) {
  const [a, A, b, B] = angles.map((x) => (x * Math.PI) / 180)
  const E = (u: number, v: number) =>
    Math.sin(u) * (c[0] * Math.sin(v) + c[2] * Math.cos(v)) +
    Math.cos(u) * (c[6] * Math.sin(v) + c[8] * Math.cos(v))
  return E(a, b) + E(a, B) + E(A, b) - E(A, B)
}
export function pairSource(v: Ket) {
  const { corr } = analyze(v)
  return (
    [0, 1]
      .map(
        (j) =>
          'Psi' +
          (j ? 'Im' : 'Re') +
          ' = sheet(i:2,j:2;0;' +
          v.map((z, i) => 1 + (i >> 1) + ',' + (1 + (i % 2)) + '=' + z[j].toFixed(12)).join(';') +
          ')',
      )
      .join('\n') +
    '\nCorrelation = matrix(' +
    corr.map((x) => x.toFixed(12)) +
    ')'
  )
}
