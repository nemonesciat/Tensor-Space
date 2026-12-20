import { coordinates, sizesOf, type Program, type Result } from '../tensorscript/core.ts'

export function evidence(p: Program, result: Result, index: number) {
  const h = p.checks[index],
    a = result.values[h.left],
    b = result.values[h.right]
  const exists = h.quantifier === 'exists'
  const i = a.findIndex((v, j) => (v === b[j]) === exists)
  const total = a.length + ' coordinate' + (a.length === 1 ? '' : 's')
  if (i < 0) return exists ? 'No witness in ' + total : 'Equal at all ' + total
  const shape = sizesOf(
    p,
    p.nodes.find((n) => n.name === h.left)!,
  )
  const tuple = shape.length
    ? ' [' +
      coordinates(shape, i)
        .map((v) => v + 1)
        .join(', ') +
      ']'
    : ''
  return (
    (exists ? 'Witness' : 'Counterexample') + tuple + ' · ' + a[i] + (exists ? ' = ' : ' ≠ ') + b[i]
  )
}
