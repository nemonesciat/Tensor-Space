import { expression } from '../algebra/model.ts'
export type Axes = { labels: string[]; sizes: number[] }
export type Sheet = Axes & { base: string; cells: Map<string, string> }
export function dimensions(s: string): Axes {
  const labels: string[] = [],
    sizes: number[] = []
  for (const entry of s.split(',')) {
    const m = entry.trim().match(/^([A-Za-z])\s*:\s*(\d+)$/)
    if (!m || m[1] === 't' || labels.includes(m[1]) || +m[2] < 1 || +m[2] > 12)
      throw Error('Use distinct letters except t and sizes 1–12, e.g. i:3,j:4,k:2.')
    labels.push(m[1])
    sizes.push(+m[2])
  }
  if (sizes.length < 2 || sizes.length > 8 || count({ sizes, labels }) > 16384)
    throw Error('Use 2–8 indices with at most 16,384 components.')
  return { labels, sizes }
}
export const shape = (s: Axes) => s.labels.map((k, i) => k + ':' + s.sizes[i]).join(',')
export const count = (s: Axes) => s.sizes.reduce((p, n) => p * n, 1)
export function offset(s: Axes, at: number[]) {
  if (
    at.length !== s.sizes.length ||
    at.some((n, i) => !Number.isInteger(n) || n < 1 || n > s.sizes[i])
  )
    throw Error(
      'Invalid component (' + at.join(',') + ') for ' + shape(s) + '. Indices start at 1.',
    )
  return at.reduce((k, n, i) => k * s.sizes[i] + n - 1, 0)
}
export function coords(s: Axes, index: number) {
  const at = s.sizes.slice()
  for (let i = at.length - 1; i >= 0; i--) {
    at[i] = (index % s.sizes[i]) + 1
    index = Math.floor(index / s.sizes[i])
  }
  return at
}
export function parseSheet(body: string): Sheet {
  const [axes, base, ...records] = body.split(';').map((x) => x.trim())
  const s = dimensions(axes)
  if (!base) throw Error('Give a default formula, for example 0.')
  const cells = new Map<string, string>()
  for (const row of records) {
    const [address, formula, ...extra] = row.split('=').map((x) => x.trim())
    if (!formula || extra.length || !/^\d+(\s*,\s*\d+)*$/.test(address))
      throw Error('Use a component such as 1,2=sin(t).')
    const at = address.split(',').map(Number)
    offset(s, at)
    const k = at.join(',')
    if (cells.has(k)) throw Error('Duplicate component ' + k)
    cells.set(k, formula)
  }
  return { ...s, base, cells }
}
export const sheetSource = (s: Sheet) =>
  'sheet(' + [shape(s), s.base, ...Array.from(s.cells, ([k, v]) => k + '=' + v)].join('; ') + ')'
export function evaluateSheet(s: Sheet, t: number, resolve: (k: string) => number | undefined) {
  const env: Record<string, number> = { t }
  const compile = (text: string) => {
    for (const key of text.match(/(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?|[A-Za-z]\w*/g) ?? []) {
      if (!/^[A-Za-z]/.test(key) || s.labels.includes(key) || Object.hasOwn(env, key)) continue
      const val = resolve(key)
      if (val !== undefined) env[key] = val
    }
    return expression(text, [...s.labels, ...Object.keys(env)])
  }
  const base = compile(s.base)
  return Array.from({ length: count(s) }, (_, i) => {
    const a = coords(s, i),
      key = a.join(',')
    s.labels.forEach((label, j) => (env[label] = a[j]))
    try {
      const v = (s.cells.has(key) ? compile(s.cells.get(key)!) : base)(env)
      if (!Number.isFinite(v)) throw Error('Undefined component.')
      return v
    } catch (e) {
      throw Error('(' + key + ') · ' + (e as Error).message)
    }
  })
}
export function plane(s: Axes, value: number[], r: number, c: number, fixed: number[]) {
  if (r === c || s.sizes[r] !== 3 || s.sizes[c] !== 3 || fixed.length !== s.sizes.length - 2)
    throw Error('Choose two distinct size-3 axes and one coordinate for each remaining axis.')
  return Array.from({ length: 9 }, (_, i) => {
    let p = 0
    const at = s.sizes.map((_, j) =>
      j === r ? Math.floor(i / 3) + 1 : j === c ? (i % 3) + 1 : fixed[p++],
    )
    return value[offset(s, at)]
  })
}
export function traceAxes(s: Axes, value: number[], a: number, b: number) {
  if (a === b || !s.sizes[a] || s.sizes[a] !== s.sizes[b] || s.sizes.length < 4)
    throw Error('Trace two distinct equal-size axes of a sheet of order at least four.')
  const keep = (_: unknown, i: number) => i !== a && i !== b
  const axes = { labels: s.labels.filter(keep), sizes: s.sizes.filter(keep) }
  const data = Array.from({ length: count(axes) }, (_, i) => {
    const part = coords(axes, i)
    let total = 0
    for (let n = 1; n <= s.sizes[a]; n++) {
      let p = 0
      total +=
        value[
          offset(
            s,
            s.sizes.map((_, j) => (j === a || j === b ? n : part[p++])),
          )
        ]
    }
    return total
  })
  return { axes, data }
}

export function parameters(text: string, axes: Axes) {
  if (!text.trim()) return ''
  return (
    text
      .split(';')
      .map((part) => {
        const m = part.trim().match(/^([A-Za-z]\w{0,31})\s*=\s*([A-Za-z0-9_+*/()., ^-]+)$/)
        if (!m || axes.labels.includes(m[1]))
          throw Error('Use new names distinct from the axes, e.g. a=2; b=sin(t).')
        return m[1] + ' = scalar(' + m[2] + ')'
      })
      .join('\n') + '\n'
  )
}
