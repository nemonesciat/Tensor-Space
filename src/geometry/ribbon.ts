import type { UV } from '../tensorscript/fields/paths.ts'

export const ribbonSource = [
  'seed = typedSheet(V(x,y)+ V*(x,y)+ V*(x,y)+ V*(x,y)+; Pa; i:2,j:2,k:2,l:2; 0; 1,1,1,1=3; 1,1,1,2=2; 2,2,1,1=1)',
  'zero = typedSheet(V(x,y)+ V*(x,y)+ V*(x,y)+ V*(x,y)+; Pa; i:2,j:2,k:2,l:2; 0)',
  'direct = joinSheets(seed,zero)',
  'around = subtractSheets(seed,zero)',
  'gap = subtractSheets(direct,around)',
  'odd = entry(gap,1,1,1,2)',
  'even = entry(gap,2,2,1,1)',
].join('\n')
export const chart = (p: UV) => (p[0] < 0 ? 'g' : 'h')
export type Crossing = { exit: UV; entry: UV; sign: number; target: string }
// Lift the endpoint to the cover. Chart k spans [k,k+1], with odd
// charts on the left half of the ribbon and even charts on the right.
export function crossings(a: UV, b: UV, winding: number, twist: boolean) {
  const end = (b[0] < 0 ? -1 : 0) + 2 * winding
  let k = a[0] < 0 ? -1 : 0
  const dx = b[0] + 2 * winding - a[0],
    dy = (twist && winding % 2 ? -1 : 1) * b[1] - a[1]
  const direction = Math.sign(end - k)
  const joins: Crossing[] = []
  let orientation = 1
  while (k !== end) {
    const cut = k + (direction > 0 ? 1 : 0)
    const t = dx === 0 ? 0.5 : (cut - a[0]) / dx
    const y = orientation * (a[1] + dy * t)
    const edge = cut % 2 !== 0
    const sign = edge && twist ? -1 : 1
    k += direction
    joins.push({
      exit: [edge ? direction : 0, y],
      entry: [edge ? -direction : 0, sign * y],
      sign,
      target: k % 2 ? 'g' : 'h',
    })
    orientation *= sign
  }
  return joins
}

// Each chart segment gets equal scrub time, also for the two halves of a waypoint.
export function traceOffset(
  a: UV,
  b: UV,
  bend: UV | undefined,
  w: number,
  twist: boolean,
  progress: number,
  dimensions: number[],
  offset: number,
) {
  const first = bend ? crossings(a, bend, 0, twist) : []
  const last = crossings(bend ?? a, b, w, twist)
  const before = bend && progress < 0.5
  const local = progress * (bend ? 2 : 1) - (bend && !before ? 1 : 0)
  const leg = before ? first : last
  const sample = Math.round(local * (65 * (leg.length + 1) - 1))
  const passed = [...(before ? [] : first), ...leg.slice(0, Math.floor(sample / 65))]
  const sign = passed.reduce((v, j) => v * j.sign, 1)
  let factor = 1
  const address: number[] = []
  for (const d of dimensions.slice().reverse()) {
    const index = offset % d
    address.unshift(index + 1)
    if (index === 1) factor *= sign
    offset = Math.floor(offset / d)
  }
  return { address, factor, passed: passed.length }
}
