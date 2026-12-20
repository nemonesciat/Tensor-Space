import { unfolding } from './dissect.ts'
import { count, type Axes } from './sheets.ts'

function dot(x: number[], y: number[]) {
  let sum = 0
  for (let i = 0; i < x.length; i++) sum += x[i] * y[i]
  return sum
}
function rotate(x: number[], y: number[], c: number, s: number) {
  for (let i = 0; i < x.length; i++) {
    const a = x[i],
      b = y[i]
    x[i] = c * a + s * b
    y[i] = c * b - s * a
  }
}

// One-sided Jacobi on the rows of the unfolding. Accumulate the same
// rotations on I to recover left singular vectors without squaring the spectrum.
function decompose(shape: Axes, input: number[], slot: number, peak: number) {
  const { n, columns, at } = unfolding(shape, slot)
  const rows = Array.from({ length: n }, (_, i) =>
    Array.from({ length: columns }, (_, j) => input[at(i, j)] / peak),
  )
  const frame = rows.map((_, i) => rows.map((_, j) => Number(i === j)))
  for (let sweep = 0; sweep < 50; sweep++) {
    let changed = false
    for (let i = 0; i < n; i++)
      for (let j = i + 1; j < n; j++) {
        const x = rows[i],
          y = rows[j],
          a = dot(x, x),
          b = dot(y, y),
          d = dot(x, y)
        if (Math.min(a, b) < 1e-30 || Math.abs(d) <= 1e-13 * Math.sqrt(a * b)) continue
        const angle = Math.atan2(2 * d, a - b) / 2,
          c = Math.cos(angle),
          s = Math.sin(angle)
        rotate(x, y, c, s)
        rotate(frame[i], frame[j], c, s)
        changed = true
      }
    if (!changed) {
      const modes = rows
        .map((row, i) => ({ sigma: Math.sqrt(dot(row, row)) * peak, unit: frame[i] }))
        .sort((a, b) => b.sigma - a.sigma)
      const tolerance = modes[0].sigma * 1e-10
      return { modes, tolerance, rank: modes.filter((m) => m.sigma > tolerance).length }
    }
  }
  throw Error('Singular directions failed to converge.')
}

export function analyze(shape: Axes, input: number[]) {
  if (input.length !== count(shape) || !Number.isFinite(Math.hypot(...input)))
    throw Error('Use a complete sheet with finite Frobenius norm.')
  const peak = Math.max(...input.map(Math.abs)) || 1
  return shape.sizes.map((_, i) => decompose(shape, input, i + 1, peak))
}

// Fixed subspaces of the original sheet. Never refit after a projection.
export function reconstruct(
  shape: Axes,
  input: number[],
  spectra: ReturnType<typeof analyze>,
  ranks: number[],
) {
  if (
    ranks.length !== shape.sizes.length ||
    shape.sizes.some((n, i) => !Number.isInteger(ranks[i]) || ranks[i] < 0 || ranks[i] > n)
  )
    throw Error('Give one integer per slot from zero through its dimension.')
  const peak = Math.max(...input.map(Math.abs)) || 1
  let work = input.map((x) => x / peak)
  const ties: string[] = []
  const tails = spectra.map(({ modes, tolerance }, index) => {
    const k = ranks[index],
      { n, columns, at } = unfolding(shape, index + 1)
    if (k === n) return 0
    if (k > 0 && modes[k - 1].sigma - modes[k].sigma <= tolerance) ties.push(shape.labels[index])
    const next = Array<number>(input.length).fill(0)
    for (const { unit } of modes.slice(0, k)) {
      for (let j = 0; j < columns; j++) {
        let weight = 0
        for (let i = 0; i < n; i++) weight += unit[i] * work[at(i, j)]
        for (let i = 0; i < n; i++) next[at(i, j)] += weight * unit[i]
      }
    }
    work = next
    return Math.hypot(...modes.slice(k).map((m) => m.sigma))
  })
  const values = ranks.every((k, i) => k === shape.sizes[i])
    ? input.slice()
    : work.map((x) => x * peak)
  const residual = input.map((x, i) => x - values[i])
  const error = Math.hypot(...residual),
    norm = Math.hypot(...input)
  if (!Number.isFinite(error)) throw Error('Rescale before reconstruction.')
  return {
    values,
    residual,
    error,
    tails,
    ties,
    lower: Math.max(...tails),
    upper: Math.hypot(...tails),
    energy: norm ? Math.min(1, (Math.hypot(...values) / norm) ** 2) : null,
  }
}

export function compressionSource(source: string, target: string, ranks: number[]) {
  let name = 'Reduced',
    rest = 'Residual'
  for (let i = 1; source.includes(name) || source.includes(rest); i++) {
    name = 'Reduced' + i
    rest = 'Residual' + i
  }
  return {
    name,
    code:
      source.trimEnd() +
      '\n' +
      name +
      ' = compress(' +
      [target, ...ranks].join(',') +
      ')\n' +
      rest +
      ' = subtractSheets(' +
      target +
      ',' +
      name +
      ')',
  }
}
