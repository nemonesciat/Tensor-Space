import fixture from '../../examples/adaptive-17.json' with { type: 'json' }
import { biquad, capped, interpolate, type Pair } from './memory.ts'
export type Mode = 'hard' | 'known' | 'short'
export const lines: Pair[] = [
  [1, 0],
  [1, 1],
  [1, 2],
  [1, 3],
  [0, 1],
  [2, 1],
]
export const points = lines.flatMap((x) => lines.map((y) => ({ x, y })))
const weights = points.map(({ x, y }) =>
  Array.from({ length: 9 }, (_, i) =>
    biquad(interpolate(Array.from({ length: 9 }, (_, j) => Number(i === j))), x, y),
  ),
)
const order = fixture.steps.map((s) =>
  points.findIndex((p) => String(s.x) === String(p.x) && String(s.y) === String(p.y)),
)
const initial = order.slice(0, 9)
export function coefficients(mode: Mode) {
  return mode === 'short' ? interpolate(Array(9).fill(1)) : fixture.coefficients
}
export function integer(mode: Mode, i: number) {
  return biquad(coefficients(mode), points[i].x, points[i].y)
}
const cost = (v: number) => capped(v, 2, 3)
export function script(mode: Mode) {
  return mode === 'short'
    ? initial
    : mode === 'known'
      ? order.filter((_, i) => i >= 9 || fixture.steps[i].answer !== 0)
      : order
}
const sample = (n: number) =>
  Array.from({ length: 9 }, (_, i) =>
    i === 0 ? 1 : 2 * ((n >> (2 * (i - 1))) & 3) + Number(i === 1 || i === 5),
  )
const profiles = new Map<string, number>()
function enumerate() {
  if (!profiles.size)
    for (let n = 0; n < 65536; n++) {
      const a = sample(n)
      let key = ''
      for (const w of weights) {
        let v = 0
        for (let j = 0; j < 9; j++) v += a[j] * w[j]
        key += v & 1 ? '0' : v & 2 ? '1' : v & 4 ? '2' : '3'
      }
      profiles.set(key, n)
    }
  return [...profiles.keys()]
}
export function witness(key: string) {
  return interpolate(sample(profiles.get(key)!))
}
export function observe(mode: Mode, history: number[]) {
  const answers = history.map((i) => cost(integer(mode, i)))
  const first = mode === 'known' ? 6 : 9
  const ready = history.length >= first
  const domains = initial.map((i, j) =>
    Array.from({ length: 8 }, (_, n) => n).filter((n) => {
      if (mode === 'known' && n % 2 !== fixture.sampleValues[j] % 2) return false
      return !history.includes(i) || cost(n) === answers[history.indexOf(i)]
    }),
  )
  const arrays = domains.reduce((p, a) => p * a.length, 1)
  const keys = !ready
    ? []
    : mode === 'short'
      ? ['0'.repeat(36)]
      : enumerate().filter((k) => history.every((i, j) => +k[i] === answers[j]))
  const cells = weights.map((w, i) => {
    const counts = [0, 0, 0, 0]
    if (ready) {
      for (const k of keys) counts[+k[i]]++
    } else {
      // Exact marginal answers before the entire parity mask has been observed.
      let residues = new Set([0])
      for (let j = 0; j < 9; j++) {
        const next = new Set<number>()
        for (const r of residues) for (const a of domains[j]) next.add((r + a * w[j]) & 7)
        residues = next
      }
      for (const r of residues) counts[cost(r)]++
    }
    const options = [0, 1, 2, 3].filter((a) => counts[a])
    return {
      counts,
      options,
      state: history.includes(i) ? 'measured' : options.length === 1 ? 'inferred' : 'open',
    }
  })
  const open = points.map((_, i) => i).filter((i) => cells[i].state === 'open')
  const next = ready ? script(mode).find((i) => open.includes(i)) : script(mode)[history.length]
  const best = ready
    ? open.sort((a, b) => Math.max(...cells[a].counts) - Math.max(...cells[b].counts))[0]
    : next
  return { answers, first, ready, arrays, keys, cells, next: next ?? best, best }
}
