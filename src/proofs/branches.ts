import { points } from './observation.ts'
import { biquad, capped, interpolate } from './memory.ts'
export function lift(samples: number[], index: number) {
  return interpolate(samples.map((v, i) => v + ((index >> i) & 1) * (v === 1 ? 2 : 4)))
}
export function family(samples: number[], cap: number) {
  const keys = new Map<string, number>()
  for (let i = 0; i < 512; i++) {
    const c = lift(samples, i)
    const key = points.map(({ x, y }) => capped(biquad(c, x, y), 2, cap)).join('')
    if (!keys.has(key)) keys.set(key, i)
  }
  return keys
}
export function split(keys: string[], cell: number) {
  const children = new Map<number, string[]>()
  for (const k of keys) {
    const v = +k[cell]
    if (!children.has(v)) children.set(v, [])
    children.get(v)!.push(k)
  }
  return [...children].sort(([a], [b]) => a - b)
}
export function best(keys: string[]) {
  let score = keys.length,
    choice = -1
  for (let i = 0; i < 36; i++) {
    const worst = Math.max(...split(keys, i).map(([, ks]) => ks.length))
    if (worst < score) {
      score = worst
      choice = i
    }
  }
  return choice
}
export function sourcePair(a: number[], b: number[], cell: number) {
  const { x, y } = points[cell]
  const basis = ([u, v]: number[]) => [u * u, v * v, u * v]
  return [
    'LeftQ = matrix(' + a + ')',
    'RightQ = matrix(' + b + ')',
    'InputQ = vector(' + basis(y) + ')',
    'TestQ = covector(' + basis(x) + ')',
    'LeftV = apply(LeftQ,InputQ)',
    'RightV = apply(RightQ,InputQ)',
    'ReadA = pair(TestQ,LeftV)',
    'ReadB = pair(TestQ,RightV)',
    'GapQ = minus(LeftQ,RightQ)',
  ].join('\n')
}
