import { principal } from '../algebra/spaces.ts'
import { count, type Axes } from './sheets.ts'

// View the selected slot as rows. All other coordinates, in original order,
// enumerate columns. No permutation of the stored sheet is necessary.
export function unfolding(shape: Axes, slot: number) {
  const n = shape.sizes[slot - 1]
  if (!Number.isInteger(slot) || !n) throw Error('Choose a one-based sheet slot.')
  const stride = shape.sizes.slice(slot).reduce((x, y) => x * y, 1)
  return {
    n,
    columns: count(shape) / n,
    at: (row: number, col: number) =>
      (Math.floor(col / stride) * n + row) * stride + (col % stride),
  }
}

export function splitSlot(shape: Axes, values: number[], slot: number, u: number[]) {
  const { n, columns, at } = unfolding(shape, slot)
  if (u.length !== n || !u.every(Number.isFinite))
    throw Error('Use one finite direction component per slot coordinate.')
  const peak = Math.max(...u.map(Math.abs))
  if (!peak) throw Error('The zero direction has no projection.')
  const scaled = u.map((x) => x / peak)
  const norm = Math.hypot(...scaled)
  const unit = scaled.map((x) => x / norm)
  const along = Array<number>(values.length)
  for (let j = 0; j < columns; j++) {
    let dot = 0
    for (let i = 0; i < n; i++) dot += values[at(i, j)] * unit[i]
    for (let i = 0; i < n; i++) along[at(i, j)] = unit[i] * dot
  }
  const across = values.map((x, i) => x - along[i])
  if (!along.every(Number.isFinite) || !across.every(Number.isFinite))
    throw Error('Projection overflow. Rescale the input.')
  return { along, across }
}

export function modes(shape: Axes, values: number[], slot: number) {
  const { n, columns, at } = unfolding(shape, slot)
  const peak = Math.max(...values.map(Math.abs)) || 1
  const gram = Array.from({ length: n }, (_, i) =>
    Array.from({ length: n }, (_, j) => {
      let sum = 0
      for (let k = 0; k < columns; k++) sum += (values[at(i, k)] / peak) * (values[at(j, k)] / peak)
      return sum
    }),
  )
  const eigen = principal(gram)
  const total = eigen.values.reduce((a, b) => a + b, 0)
  return eigen.values
    .map((v, i) => ({
      direction: eigen.frame.map((row) => row[i]),
      share: total ? Math.max(0, v / total) : 0,
    }))
    .sort((a, b) => b.share - a.share)
}

export function slotSource(source: string, name: string, slot: number, u: number[]) {
  let id = 1
  const used = new Set(source.match(/\w+/g))
  while (['Line', 'Rest', 'Sum'].some((k) => used.has('part' + id + k))) id++
  const [line, rest, sum] = ['Line', 'Rest', 'Sum'].map((k) => 'part' + id + k)
  const args = '(' + [name, slot, ...u].join(',') + ')'
  return {
    line,
    rest,
    sum,
    source: [
      source,
      line + ' = alongSlot' + args,
      rest + ' = acrossSlot' + args,
      sum + ' = joinSheets(' + line + ',' + rest + ')',
    ].join('\n'),
  }
}
