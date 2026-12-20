import type { NodeResult } from '../schematic/schematic.ts'
import { properties } from './properties.ts'
export type Track = { keys: number[]; pins: string[]; focus: string }
export function track(raw: unknown): Track {
  const item = raw as Track
  if (
    !item ||
    !Array.isArray(item.keys) ||
    item.keys.length < 2 ||
    item.keys.length > 8 ||
    item.keys.some((x) => !Number.isFinite(x) || Math.abs(x) > 2)
  )
    throw Error('Use 2–8 keyframes between −2 and 2.')
  if (
    !Array.isArray(item.pins) ||
    item.pins.length > 4 ||
    item.pins.some((x) => typeof x !== 'string' || !/^[A-Za-z]\w*\.[A-Za-z]+$/.test(x)) ||
    typeof item.focus !== 'string' ||
    !/^[A-Za-z]\w*$/.test(item.focus)
  )
    throw Error('Invalid timeline selection or pins.')
  return { keys: item.keys.slice(), pins: [...new Set(item.pins)], focus: item.focus }
}
export const steps = 24
export function frames(keys: number[]) {
  return keys
    .slice(1)
    .flatMap((b, i) =>
      Array.from({ length: steps }, (_, k) =>
        k === 0 ? keys[i] : +(keys[i] + ((b - keys[i]) * k) / steps).toPrecision(14),
      ),
    )
    .concat(keys.at(-1)!)
}
export function readings(nodes: NodeResult[], pins: string[]) {
  const cache = new Map<string, ReturnType<typeof properties>>()
  return pins.map((pin) => {
    const [name, key] = pin.split('.')
    const n = nodes.find((v) => v.name === name)
    if (!n) return undefined
    if (!cache.has(name)) cache.set(name, properties(n))
    const stats = cache.get(name)!
    return Object.hasOwn(stats, key) ? stats[key] : undefined
  })
}
export function sample(t: number, pins: string[], evaluate: (t: number) => NodeResult[]) {
  try {
    return { t, values: readings(evaluate(t), pins), error: '' }
  } catch (e) {
    return { t, values: pins.map(() => undefined), error: (e as Error).message }
  }
}
export type Frame = ReturnType<typeof sample>
export function transition(
  key: string,
  a: number | string | undefined,
  b: number | string | undefined,
) {
  if (a === undefined || b === undefined) return a !== b
  if (typeof a === 'string' || typeof b === 'string')
    return !key.endsWith('.Eigenvalues') && a !== b
  if (/\.(Rank|Nullity|Components|Order)$/.test(key)) return a !== b
  const sign = (v: number) => (Math.abs(v) <= 1e-10 ? 0 : Math.sign(v))
  return sign(a) !== sign(b)
}
export function csv(rows: Frame[], pins: string[]) {
  const quote = (v: unknown) => '"' + String(v ?? '').replaceAll('"', '""') + '"'
  return [['frame', 't', ...pins, 'error'], ...rows.map((r, i) => [i, r.t, ...r.values, r.error])]
    .map((r) => r.map(quote).join(','))
    .join('\n')
}
