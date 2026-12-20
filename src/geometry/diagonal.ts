// A replay checks a partition of the nine terms, never the appearance of a drawing.
export type Sheet = {
  format: 'atg.diagonal/1'
  modulus: string
  question: 'diagonal' | 'ordered'
  left: string[]
  right: string[]
  moves: number[][]
}
export const rings = ['0', '2', '3', '4', '5']
export function exampleSheet(): Sheet {
  return {
    format: 'atg.diagonal/1',
    modulus: '0',
    question: 'diagonal',
    left: Array(9).fill('2'),
    right: '232122222'.split(''),
    moves: [],
  }
}
export function replay(s: Sheet) {
  if (
    s.format !== 'atg.diagonal/1' ||
    !rings.includes(s.modulus) ||
    !['diagonal', 'ordered'].includes(s.question) ||
    !Array.isArray(s.moves) ||
    s.moves.length > 9
  )
    throw Error('Unknown proof format, question or ring.')
  for (const a of [s.left, s.right])
    if (
      !Array.isArray(a) ||
      a.length !== 9 ||
      !Array.from(a).every((x) => typeof x === 'string' && /^(0|-?[1-9][0-9]{0,59})$/.test(x))
    )
      throw Error('Use nine integer entries of at most 60 digits per matrix.')
  const p = BigInt(s.modulus)
  const reduce = (x: bigint) => (p ? ((x % p) + p) % p : x)
  const D = s.right.map((v, i) => reduce(BigInt(v) - BigInt(s.left[i])))
  const groups: number[][] = []
  for (let i = 0; i < 3; i++)
    for (let j = 0; j < 3; j++) {
      if (s.question === 'diagonal' && j < i) continue
      const a = 1 + 3 * i + j,
        b = 1 + 3 * j + i
      groups.push(s.question === 'ordered' || i === j ? [a] : [a, b])
    }
  const closed = new Set<number>()
  const total = (g: number[]) => reduce(g.reduce((z, n) => z + D[n - 1], 0n))
  for (const g of s.moves) {
    if (
      !Array.isArray(g) ||
      !groups.some((h) => h.length === g.length && h.every((n, i) => g[i] === n)) ||
      closed.has(g[0])
    )
      throw Error('Repeated group or invalid grouping for this observation.')
    if (total(g) !== 0n) throw Error('This coefficient does not vanish.')
    closed.add(g[0])
  }
  const open = groups.filter((g) => !closed.has(g[0]))
  const obstruction =
    groups.find((g) => g.length === 1 && total(g) !== 0n) ?? groups.find((g) => total(g) !== 0n)
  let witness = null
  if (obstruction) {
    const k = obstruction[0] - 1,
      i = Math.floor(k / 3),
      j = k % 3
    const x = [0, 1, 2].map((r) => Number(r === i || (s.question === 'diagonal' && r === j)))
    const y = s.question === 'diagonal' ? x : [0, 1, 2].map((r) => Number(r === j))
    const at = (a: string[]) =>
      reduce(a.reduce((z, c, n) => z + BigInt(c) * BigInt(x[Math.floor(n / 3)] * y[n % 3]), 0n))
    witness = { x, y, left: at(s.left), right: at(s.right) }
    if (witness.left === witness.right) throw Error('Witness did not distinguish the inputs.')
  }
  return { groups, open, closed, total, D, witness, complete: open.length === 0 }
}
