// Arithmetic used by the proof desk. Only small primes and digit caps in the UI.
export type Pair = [number, number]
// Tensor product of the one-slot interpolation matrix at (10,01,11).
export function interpolate(values: number[]) {
  const D = [
    [1, 0, 0],
    [0, 1, 0],
    [-1, -1, 1],
  ]
  return values.map((_, k) =>
    values.reduce(
      (total, v, i) => total + v * D[Math.floor(k / 3)][Math.floor(i / 3)] * D[k % 3][i % 3],
      0,
    ),
  )
}
export function biquad(C: number[], x: Pair, y: Pair) {
  const basis = ([u, v]: Pair) => [u * u, v * v, u * v]
  const a = basis(x),
    b = basis(y)
  return C.reduce((s, c, i) => s + c * a[Math.floor(i / 3)] * b[i % 3], 0)
}
export type Matrix = [number, number, number, number]
export function stateCount(p: number, slots: number, h: number, s = h) {
  const base = BigInt(p),
    block = base ** BigInt(slots - 1)
  const directions = (block * base - 1n) / (base - 1n)
  let sum = 0n
  for (let r = 1; r <= h; r++) {
    const digits = Math.min(r, h - s)
    const units = digits === 0 ? 1n : (base - 1n) * base ** BigInt(digits - 1)
    sum += block ** BigInt(r - 1) * units
  }
  return 1n + directions * sum
}
export function capped(n: number, p: number, h: number) {
  let k = 0
  while (k < h && n % p === 0) {
    k++
    n /= p
  }
  return k
}
export function pairValue(a: Matrix, x: Pair, y: Pair) {
  return x[0] * (a[0] * y[0] + a[1] * y[1]) + x[1] * (a[2] * y[0] + a[3] * y[1])
}
// Both upper-left entries must be 1. The probes below kill A identically.
export function chartProbes(a: Matrix, b: Matrix, p: number, H: number, power: number) {
  if (a[0] !== 1 || b[0] !== 1) throw Error('Normalize both pivots to one.')
  const [, s, t, u] = a
  const tests: [Pair, Pair][] = [
    [
      [-t, 1],
      [1, 0],
    ],
    [
      [1, 0],
      [-s, 1],
    ],
    [
      [1 - t, 1],
      [-u - (1 - t) * s, 1],
    ],
  ]
  return tests.map(([x, y]) => {
    const A = pairValue(a, x, y),
      B = pairValue(b, x, y)
    const read = (n: number) => Math.min(H, power * capped(n, p, H))
    return { x, y, A, B, left: read(A), right: read(B) }
  })
}
export function cycles(signs: number[], removed: number, step: number) {
  const pred = Array.from(
    { length: 9 },
    (_, i) => 3 * ((Math.floor(i / 3) + signs[i % 3] + 3) % 3) + ((i + 2) % 3),
  )
  const distance = pred.map((_, i) => {
    let j = i
    for (let k = 0; k < 9; k++) {
      if (j === removed) return k
      j = pred[j]
    }
    return Infinity
  })
  const order: number[][] = []
  const used = new Set<number>()
  for (let i = 0; i < 9; i++) {
    if (used.has(i)) continue
    const route: number[] = []
    let j = i
    while (!used.has(j)) {
      used.add(j)
      route.push(j)
      j = pred.indexOf(j)
    }
    order.push(route)
  }
  return { pred, distance, order, lost: distance.map((d) => d <= step) }
}
export function wordState(word: string) {
  if (!/^[01]{1,12}$/.test(word)) throw Error('One to twelve bits required')
  let d = 0
  const steps = Array.from(word, (s, i) => {
    d = 2 * d + Number(s)
    return { d, den: 2 ** (i + 1) }
  })
  const rotations = Array.from(word, (_, i) => word.slice(i) + word.slice(0, i))
  const m = word.length,
    period = 2 ** m - 1
  return {
    d,
    steps,
    period,
    least: rotations.sort()[0],
    essential: word.includes('0') && word.includes('1'),
  }
}
export function fraction(n: number, d: number) {
  let a = n,
    b = d
  while (b) {
    const c = a % b
    a = b
    b = c
  }
  return d === a ? String(n / a) : n / a + '/' + d / a
}
