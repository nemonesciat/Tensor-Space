import { density, entropy, gate, reduce, type Ket } from './pair.ts'

export const lessons = [
  [
    'Entanglement entropy',
    'ψ = tensor(ket(0), ket(0))\nψ = apply(H ⊗ I, ψ)\nψ = apply(CNOT, ψ)\nρ = density(ψ)\nρ_A = partial_trace(ρ, B)\nassert entropy(ρ_A) = 1\nvisualize(ψ)',
  ],
  [
    'Phase without population change',
    'v = tensor(ket(0), ket(0))\nu = apply(H ⊗ I, v)\nw = apply(CNOT, u)\np = apply(phase(90), w)\nassert probability(p, 3) = 0.5\nvisualize(p)',
  ],
  [
    'Uncompute',
    's = tensor(ket(0),ket(0))\nf = apply(H ⊗ H, s)\ng = apply(CZ, f)\nassert entropy(partial_trace(density(g), A)) = 1\nh = apply(CZ, g)\nassert entropy(partial_trace(density(h), A)) = 0\nvisualize(h)',
  ],
]
type Value =
  | { kind: 'number'; n: number }
  | { kind: 'state' | 'density' | 'reduced' | 'ket'; data: Ket }
  | { kind: 'axis'; axis: 'A' | 'B' }
  | { kind: 'local' | 'gate'; ops: [string, number][] }
export type Step = {
  line: number
  label: string
  value: Value
  parents: number[]
  passed?: boolean
}
function compute(name: string, args: Value[]): Value {
  const [a, b] = args
  if (args.length === 1) {
    if (name === 'ket' && a.kind === 'number' && (a.n === 0 || a.n === 1))
      return {
        kind: 'ket',
        data: [
          [1 - a.n, 0],
          [a.n, 0],
        ],
      }
    if (name === 'density' && a.kind === 'state') return { kind: 'density', data: density(a.data) }
    if (name === 'entropy' && a.kind === 'reduced') return { kind: 'number', n: entropy(a.data) }
    if (name === 'phase' && a.kind === 'number')
      return { kind: 'gate', ops: [['Phase', ((a.n % 360) * Math.PI) / 180]] }
    if (name === 'ry' && a.kind === 'number')
      return { kind: 'local', ops: [['Y', ((a.n % 360) * Math.PI) / 180]] }
  }
  if (args.length === 2) {
    if (name === 'tensor') {
      if (a.kind === 'ket' && b.kind === 'ket')
        return {
          kind: 'state',
          data: a.data.flatMap(([x]) => b.data.map(([y]) => [x * y, 0] as [number, number])),
        }
      if (a.kind === 'local' && b.kind === 'local')
        return {
          kind: 'gate',
          ops: [
            ...a.ops.map(([op, t]) => [op + ' A', t] as [string, number]),
            ...b.ops.map(([op, t]) => [op + ' B', t] as [string, number]),
          ],
        }
    }
    if (name === 'apply' && a.kind === 'gate' && b.kind === 'state')
      return { kind: 'state', data: a.ops.reduce((v, [op, t]) => gate(v, op, t), b.data) }
    if (name === 'partial_trace' && a.kind === 'density' && b.kind === 'axis')
      return { kind: 'reduced', data: reduce(a.data, b.axis === 'A' ? 'B' : 'A') }
    if (
      name === 'probability' &&
      a.kind === 'state' &&
      b.kind === 'number' &&
      Number.isInteger(b.n) &&
      b.n >= 0 &&
      b.n < 4
    )
      return { kind: 'number', n: Math.hypot(...a.data[b.n]) ** 2 }
  }
  throw Error(
    'Cannot evaluate ' +
      name +
      '(' +
      args.map((x) => x.kind).join(', ') +
      '). Check arguments and dimensions.',
  )
}
const constants = new Map<string, Value>([
  ['A', { kind: 'axis', axis: 'A' }],
  ['B', { kind: 'axis', axis: 'B' }],
  ['I', { kind: 'local', ops: [] }],
  ['H', { kind: 'local', ops: [['H', 0]] }],
  ['CNOT', { kind: 'gate', ops: [['CNOT', 0]] }],
  ['CZ', { kind: 'gate', ops: [['CZ', 0]] }],
])
export function execute(source: string) {
  if (source.length > 12000) throw Error('Use at most 12,000 characters.')
  const steps: Step[] = [],
    env = new Map<string, number>()
  let selected = -1
  const lines = source.split('\n')
  for (const [index, raw] of lines.entries()) {
    const label = raw.split('#')[0].trim()
    if (!label) continue
    try {
      if (steps.length >= 48 || label.length > 256)
        throw Error('Limit of 48 statements and 256 characters per statement.')
      const tokens = label.match(/[\p{L}_][\p{L}\p{N}_]*|-?(?:\d+(?:\.\d*)?|\.\d+)|[^\s]/gu)!
      let i = 0
      const parents = new Set<number>()
      function expect(s: string) {
        if (tokens[i++] !== s) throw Error('Expected ' + s)
      }
      function atom(): Value {
        const token = tokens[i++]
        if (!token) throw Error('Missing expression')
        if (Number.isFinite(Number(token))) return { kind: 'number', n: Number(token) }
        if (tokens[i] === '(') {
          i++
          const args = [expression()]
          while (tokens[i] === ',') {
            i++
            args.push(expression())
          }
          expect(')')
          return compute(token, args)
        }
        const constant = constants.get(token)
        if (constant) return constant
        const parent = env.get(token)
        if (parent === undefined) throw Error('Unknown name ' + token)
        parents.add(parent)
        return steps[parent].value
      }
      function expression(): Value {
        let result = atom()
        while (tokens[i] === '⊗') {
          i++
          result = compute('tensor', [result, atom()])
        }
        return result
      }
      let value: Value, passed: boolean | undefined
      const name = tokens[i++]
      if (name === 'assert') {
        value = expression()
        expect('=')
        const right = expression()
        if (value.kind !== 'number' || right.kind !== 'number') throw Error('Compare two scalars.')
        passed = Math.abs(value.n - right.n) <= 1e-10
      } else if (name === 'visualize') {
        expect('(')
        value = expression()
        expect(')')
        if (value.kind !== 'state') throw Error('Visualize a two-qubit state.')
        selected = steps.length
      } else {
        if (constants.has(name) || !/^[_\p{L}]/u.test(name))
          throw Error('Choose a variable name other than ' + name)
        expect('=')
        value = expression()
        env.set(name, steps.length)
      }
      if (i !== tokens.length) throw Error('Unexpected ' + tokens[i])
      steps.push({ line: index + 1, label, parents: [...parents], value, passed })
    } catch (e) {
      throw Error('Line ' + (index + 1) + ' · ' + (e as Error).message)
    }
  }
  if (!steps.length) throw Error('Enter at least one statement.')
  return { steps, selected: selected < 0 ? steps.length - 1 : selected }
}
