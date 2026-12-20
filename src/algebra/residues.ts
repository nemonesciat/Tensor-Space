import { pairValue, capped, type Matrix, type Pair } from '../proofs/memory.ts'
// Exhaustive finite experiment. Bounds keep squares inside the exact integer range.
export function observe(
  A: Matrix,
  B: Matrix,
  p: number,
  h: number,
  tied: boolean,
  square: boolean,
) {
  const q = p ** h
  if (
    ![2, 3, 5, 7].includes(p) ||
    !Number.isInteger(h) ||
    h < 1 ||
    q > 16 ||
    [A, B].some((m) => m.length !== 4 || m.some((a) => !Number.isInteger(a) || Math.abs(a) > 100))
  )
    throw Error('Use 2 × 2 integer forms with entries from −100 to 100 and p^h ≤ 16.')
  const vectors = Array.from({ length: q * q }, (_, i): Pair => [Math.floor(i / q), i % q])
  const image = new Set<number>(),
    matrix: number[] = [],
    levels = Array(h + 1).fill(0)
  let count = 0,
    different = 0,
    first: { x: Pair; y: Pair; a: number; b: number } | undefined
  function read(m: Matrix, x: Pair, y: Pair) {
    const r = pairValue(m, x, y)
    return (((square ? r * r : r) % q) + q) % q
  }
  for (const x of vectors)
    for (const y of tied ? [x] : vectors) {
      const a = read(A, x, y),
        b = read(B, x, y)
      count++
      image.add(a)
      levels[capped(a, p, h)]++
      if (a !== b) {
        different++
        first ??= { x, y, a, b }
      }
      if (q <= 5 || tied) matrix.push(a - b)
    }
  return { q, count, image: [...image].sort((a, b) => a - b), different, first, matrix, levels }
}
