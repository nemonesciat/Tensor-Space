export type ZM = bigint[][]
function gcd(a: bigint, b: bigint) {
  while (b) {
    ;[a, b] = [b, a % b]
  }
  return a < 0n ? -a : a
}
export function determinantZ(a: ZM): bigint {
  if (a.length === 1) return a[0][0]
  return a[0].reduce(
    (s, x, i) =>
      s + (i % 2 ? -x : x) * determinantZ(a.slice(1).map((r) => r.filter((_, k) => k !== i))),
    0n,
  )
}
// Determinantal divisors are gcds of minors. The small shapes keep enumeration cheap.
export function smith(a: ZM) {
  const m = a.length,
    n = a[0].length
  if (!m || !n || Math.min(m, n) > 3 || Math.max(m, n) > 4 || a.some((r) => r.length !== n))
    throw Error('Unsupported matrix')
  const d1 = a.flat().reduce(gcd, 0n),
    f = [d1]
  if (Math.min(m, n) > 1) {
    let d2 = 0n
    for (let i = 0; i < m; i++)
      for (let j = 0; j < i; j++)
        for (let k = 0; k < n; k++)
          for (let l = 0; l < k; l++) d2 = gcd(d2, a[i][k] * a[j][l] - a[i][l] * a[j][k])
    f.push(d1 ? d2 / d1 : 0n)
    if (m === 3 && n === 3) f.push(d2 ? gcd(determinantZ(a), 0n) / d2 : 0n)
    else if (Math.min(m, n) > 2) throw Error('Unsupported shape')
  }
  return f
}
export function valuation(z: bigint, p: number) {
  if (![2, 3, 5, 7, 11].includes(p)) throw Error('Select a supported prime')
  if (!z) return Infinity
  let v = 0
  while (z % BigInt(p) === 0n) {
    v++
    z /= BigInt(p)
  }
  return v
}
export function profile(a: ZM, p: number, depth: number) {
  const factors = smith(a),
    orders = factors.map((x) => valuation(x, p))
  return {
    factors,
    orders,
    rank: orders.filter((x) => x === 0).length,
    visible: orders.map((x) => Math.min(x, depth)),
  }
}
export function flatten(t: bigint[], axis: number): ZM {
  const out: ZM = [[], []]
  t.forEach((x, k) => out[(k >> (2 - axis)) & 1].push(x))
  return out
}
export function branch(t: bigint[], x: bigint[], y: bigint[]) {
  return [0, 1].map((i) =>
    x.reduce((s, v, j) => s + v * (t[4 * i + 2 * j] * y[0] + t[4 * i + 2 * j + 1] * y[1]), 0n),
  )
}
export function cayley([a, b, c, d, e, f, g, h]: bigint[]) {
  // Discriminant of det(s T₀ + t T₁).
  return (a * h + d * e - b * g - c * f) ** 2n - 4n * (a * d - b * c) * (e * h - f * g)
}
export function slotProof(a: bigint[], b: bigint[], p = 0) {
  const reduce = (x: bigint) => (p ? ((x % BigInt(p)) + BigInt(p)) % BigInt(p) : x)
  const diff = a.map((v, i) => reduce(v - b[i]))
  const groups = [0, 4].map((i) => [diff[i], reduce(diff[i + 1] + diff[i + 2]), diff[i + 3]])
  const diagonal = groups.flat().every((x) => !x)
  const ordered = diff.every((x) => !x)
  const k = diff.findIndex((x) => x !== 0n)
  const row = groups.findIndex((r) => r.some(Boolean))
  const z = diagonal ? null : groups[row][0] ? [1n, 0n] : groups[row][2] ? [0n, 1n] : [1n, 1n]
  return { groups, diagonal, ordered, z, k }
}

// A Smith channel with order e has p^max(k-e,0) possible residues at depth k.
// The domain includes every column, even when there are fewer rows.
export function imageSizes(a: ZM, p: number, depth: number) {
  if (!Number.isInteger(depth) || depth < 1 || depth > 8) throw Error('Invalid depth')
  const { orders } = profile(a, p, depth)
  return Array.from({ length: depth }, (_, i) => {
    const k = i + 1,
      modulus = BigInt(p) ** BigInt(k)
    const image = BigInt(p) ** BigInt(orders.reduce((s, e) => s + Math.max(0, k - e), 0))
    return { k, modulus, image, perOutput: modulus ** BigInt(a[0].length) / image }
  })
}
type Pair = [number, number]
type Cell = { z: Pair; pairs: number; equal: number; witness?: [Pair, Pair]; diagonal?: Pair }
export function outputGrid(t: bigint[], q: number) {
  if (t.length !== 8 || !Number.isInteger(q) || q < 2 || q > 16)
    throw Error('Grid needs eight entries and modulus 2–16')
  // Reduce first. Even the largest four-term sum is then at most 4 * 15^3.
  const a = t.map((v) => (Number(v % BigInt(q)) + q) % q)
  const vectors = Array.from({ length: q * q }, (_, i): Pair => [i % q, Math.floor(i / q)])
  const cells = vectors.map((z): Cell => ({ z, pairs: 0, equal: 0 }))
  for (const x of vectors) {
    const [u, v] = x
    const row = [0, 1, 4, 5].map((i) => a[i] * u + a[i + 2] * v)
    for (const y of vectors) {
      const [l, r] = y
      const cell = cells[((row[0] * l + row[1] * r) % q) + q * ((row[2] * l + row[3] * r) % q)]
      cell.pairs++
      cell.witness ??= [x, y]
      if (x === y) {
        cell.equal++
        cell.diagonal ??= x
      }
    }
  }
  return {
    cells,
    independent: cells.filter((c) => c.pairs).length,
    diagonal: cells.filter((c) => c.equal).length,
  }
}
