import { smith } from './exact.ts'
export type Z = [number, number]
export type Mat = Z[][]
export type Tensor = { id: string; m: Mat; x: number; y: number; z: number; next: string }
export const zero = (): Z => [0, 0]
export const norm = ([a, b]: Z) => Math.hypot(a, b)
export const mod = (x: number, p: number) => ((x % p) + p) % p
export function parse(s: string): Z {
  const t = s.replace(/\s/g, '').replace(/−/g, '-')
  const r = t.match(/^([+-]?(?:\d+(?:\.\d*)?|\.\d+))?([+-](?:\d+(?:\.\d*)?|\.\d+)?)?i$/)
  if (!t.endsWith('i') && /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(t)) return [+t, 0]
  if (!r) throw Error('Use a number or a+bi')
  return [r[2] ? Number(r[1] || 0) : 0, Number((r[2] || r[1] || '1').replace(/^([+-])$/, '$11'))]
}
export const fmt = ([a, b]: Z, f = (x: number) => String(+x.toPrecision(5))) =>
  b ? (a ? f(a) + (b > 0 ? '+' : '') : '') + (b === 1 ? '' : b === -1 ? '-' : f(b)) + 'i' : f(a)
export function add([a, b]: Z, [c, d]: Z, p = 0): Z {
  return p ? [mod(a + c, p), 0] : [a + c, b + d]
}
export function mul([a, b]: Z, [c, d]: Z, p = 0): Z {
  return p ? [mod(a * c, p), 0] : [a * c - b * d, a * d + b * c]
}
export function dot(A: Mat, B: Mat, p = 0): Mat {
  if (A[0].length !== B.length) throw Error('Incompatible dimensions')
  return A.map((row) =>
    B[0].map((_, j) => row.reduce((s, v, k) => add(s, mul(v, B[k][j], p), p), zero())),
  )
}
export function det(m: Mat, p = 0): Z {
  if (m.length === 1) return m[0][0]
  return m[0].reduce(
    (s, v, j) =>
      add(
        s,
        mul(
          mul(v, [(-1) ** j, 0], p),
          det(
            m.slice(1).map((r) => r.filter((_, k) => j !== k)),
            p,
          ),
          p,
        ),
        p,
      ),
    zero(),
  )
}
export function rank(m: Mat, p = 0): number {
  if (p) m = m.map((r) => r.map(([v]): Z => [mod(v, p), 0]))
  if (m.flat().every(([x, y]) => y === 0 && Number.isSafeInteger(x))) {
    const f = smith(m.map((r) => r.map((z) => BigInt(z[0]))))
    return f.filter((z) => (p ? z % BigInt(p) !== 0n : z !== 0n)).length
  }
  const scale = Math.max(...m.flat().map(norm))
  if (!scale) return 0
  if (m.length === 1 || m[0].length === 1) return 1
  const nonzero = (a: Mat) => norm(det(a, p)) > (p ? 0 : 1e-10 * scale ** a.length)
  if (nonzero(m)) return 3
  return m.some((_, i) =>
    m[0].some((_, j) =>
      nonzero(m.filter((_, k) => k !== i).map((r) => r.filter((_, k) => k !== j))),
    ),
  )
    ? 2
    : 1
}
export function chain(nodes: Tensor[], n: Tensor, p = 0) {
  const prev = (v: Tensor) => nodes.find((a) => a.next === v.id)
  let start = n
  for (let i = 0; i < nodes.length && prev(start); i++) start = prev(start)!
  const list = [start]
  let m = start.m
  while (list.at(-1)!.next) {
    const a = nodes.find((a) => a.id === list.at(-1)!.next)!
    if (a === start)
      return { list, loop: true, m: [[m.reduce((s, r, i) => add(s, r[i], p), zero())]] }
    if (list.includes(a)) throw Error('Invalid network')
    list.push(a)
    m = dot(a.m, m, p)
  }
  return { list, loop: false, m }
}
