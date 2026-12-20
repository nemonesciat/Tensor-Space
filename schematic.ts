import { expression } from './model.ts'
import { apply, product, determinant, transpose, inverse } from './spaces.ts'
type Kind = 'scalar' | 'vector' | 'covector' | 'map' | 'function' | 'bilinear'
type Op = { out: Kind; inputs: Kind[]; help: string; run: (...args: number[][]) => number[] }
const matrix = (v: number[]) => [v.slice(0, 3), v.slice(3, 6), v.slice(6)]
const op = (out: Kind, inputs: Kind[], help: string, run: Op['run']): Op => ({
  out,
  inputs,
  help,
  run,
})
function bind(T: number[], x: number[]) {
  return [0, 9, 18].flatMap((i) => apply(transpose(matrix(T.slice(i, i + 9))), x))
}
const numbers = (n: number): Kind[] => Array(n).fill('scalar')
const literal = (...xs: number[][]) => xs.flat()
export const operations = new Map<string, Op>(
  Object.entries({
    slices: op(
      'bilinear',
      ['map', 'map', 'map'],
      'Three coordinate slices. Output i is xᵀ Aᵢ y in this Euclidean basis.',
      literal,
    ),
    bind: op(
      'map',
      ['bilinear', 'vector'],
      'Fix the first input x, leaving the map y ↦ T(x,y).',
      bind,
    ),
    contract: op(
      'vector',
      ['bilinear', 'vector', 'vector'],
      'Sum both input indices to produce a vector.',
      (T, x, y) => apply(matrix(bind(T, x)), y),
    ),
    scalar: op('scalar', numbers(1), 'Evaluate a real expression.', literal),
    vector: op('vector', numbers(3), 'Three components of a column vector.', literal),
    covector: op('covector', numbers(3), 'A linear functional on vectors.', literal),
    matrix: op('map', numbers(9), 'Nine entries in row order.', literal),
    stretch: op('map', numbers(3), 'Axis scale factors.', ([x], [y], [z]) => [
      x,
      0,
      0,
      0,
      y,
      0,
      0,
      0,
      z,
    ]),
    shear: op('map', numbers(1), 'Add a multiple of y to x.', ([s]) => [1, s, 0, 0, 1, 0, 0, 0, 1]),
    rotate: op('map', numbers(1), 'Rotate about z in radians.', ([a]) => [
      Math.cos(a),
      -Math.sin(a),
      0,
      Math.sin(a),
      Math.cos(a),
      0,
      0,
      0,
      1,
    ]),
    compose: op('map', ['map', 'map'], 'A after B. The second map acts first.', (a, b) =>
      product(matrix(a), matrix(b)).flat(),
    ),
    apply: op('vector', ['map', 'vector'], 'Contract the map with a vector.', (a, x) =>
      apply(matrix(a), x),
    ),
    outer: op('map', ['vector', 'covector'], 'Rank at most one. Sends v to x times α(v).', (x, a) =>
      x.flatMap((t) => a.map((u) => t * u)),
    ),
    pair: op('scalar', ['covector', 'vector'], 'Evaluate a covector on a vector.', (a, x) =>
      apply([a], x),
    ),
    pull: op('covector', ['map', 'covector'], 'Pull back a covector by a linear map.', (a, b) =>
      apply(transpose(matrix(a)), b),
    ),
    add: op('vector', ['vector', 'vector'], 'Add two vectors.', (x, y) =>
      x.map((a, i) => a + y[i]),
    ),
    scale: op('vector', ['scalar', 'vector'], 'Scale a vector.', ([s], x) => x.map((v) => s * v)),
    norm: op('scalar', ['vector'], 'Euclidean length.', (x) => [Math.hypot(...x)]),
    det: op('scalar', ['map'], 'Signed volume multiplier.', (a) => [determinant(matrix(a))]),
    trace: op('scalar', ['map'], 'Contract the two indices.', (a) => [a[0] + a[4] + a[8]]),
    transpose: op('map', ['map'], 'Transpose in the fixed Euclidean basis.', (a) =>
      transpose(matrix(a)).flat(),
    ),
    inverse: op('map', ['map'], 'Invert a well-conditioned map.', (a) => inverse(matrix(a)).flat()),
  }),
)
export const programs = {
  contraction: [
    'X = matrix(0,0,0, 0,0,1, 0,-1,0)',
    'Y = matrix(0,0,-1, 0,0,0, 1,0,0)',
    'Z = matrix(0,1,0, -1,0,0, 0,0,0)',
    'T = slices(X,Y,Z)',
    'a = vector(t,0,1)',
    'b = vector(0,1,0)',
    'M = bind(T,a)',
    'out = contract(T,a,b)',
    'check = apply(M,b)',
  ].join('\n'),
  order: [
    'S = shear(t)',
    'R = rotate(pi/2)',
    'M = compose(R, S)',
    'v = vector(0, 1, 0)',
    'out = apply(M, v)',
    'volume = det(M)',
  ].join('\n'),
  duality: [
    'A = stretch(2,t,-1)',
    'v = vector(1,2,3)',
    'alpha = covector(1,-1,2)',
    'w = apply(A,v)',
    'beta = pull(A,alpha)',
    'left = pair(alpha,w)',
    'right = pair(beta,v)',
    'error = left - right',
  ].join('\n'),
  projector: [
    'v = vector(1,1,0)',
    'alpha = covector(0.5,0.5,0)',
    'P = outer(v,alpha)',
    'Q = compose(P,P)',
    'x = vector(1,0,t)',
    'once = apply(P,x)',
    'twice = apply(Q,x)',
  ].join('\n'),
  pulse: [
    'wave(u) = 1 + 0.6*sin(pi*u)',
    'gain = wave(t)',
    'M = stretch(gain, 1/gain, 1)',
    'volume = det(M)',
    'x = vector(1,1,1)',
    'out = apply(M,x)',
  ].join('\n'),
}
export type NodeResult = {
  name: string
  kind: Kind
  op: string
  args: string[]
  inputs: Kind[]
  value: number[]
  deps: string[]
  depth: number
  line: number
  help: string
  body: string
  formal?: string
}
type Definition = { name: string; line: number; body: string; formal?: string }
function split(s: string) {
  let level = 0,
    start = 0
  const args: string[] = []
  for (let i = 0; i < s.length; i++) {
    if (s[i] === '(') level++
    if (s[i] === ')' && --level < 0) throw Error('Unexpected closing parenthesis')
    if (!level && s[i] === ',') {
      args.push(s.slice(start, i).trim())
      start = i + 1
    }
  }
  if (level) throw Error('Missing closing parenthesis')
  args.push(s.slice(start).trim())
  return args
}
const id = /^[a-zA-Z]\w{0,31}$/
const builtins = 'pi t sin cos tan sinh cosh tanh sqrt abs exp log atan atan2 min max'.split(' ')
export function runProgram(source: string, t: number) {
  if (typeof source !== 'string' || source.length > 16000 || !Number.isFinite(t) || Math.abs(t) > 2)
    throw Error('Use at most 16,000 characters and −2 ≤ t ≤ 2.')
  const defs = new Map<string, Definition>(),
    results = new Map<string, NodeResult>(),
    active = new Set<string>()
  source.split('\n').forEach((text, i) => {
    const row = text.split('#')[0].trim()
    if (!row) return
    const m = row.match(/^([a-zA-Z]\w{0,31})(?:\(([a-zA-Z]\w{0,31})\))?\s*=\s*(.+)$/)
    if (!m || row.length > 512) throw Error('Line ' + (i + 1) + ' needs a short name = expression.')
    const [, name, formal, body] = m
    if (
      defs.has(name) ||
      builtins.includes(name) ||
      operations.has(name) ||
      (formal && builtins.includes(formal))
    )
      throw Error('Line ' + (i + 1) + ' has a duplicate or reserved name.')
    defs.set(name, { name, formal, body, line: i + 1 })
  })
  if (!defs.size || defs.size > 48) throw Error('Use 1–48 definitions.')
  function visit(name: string): NodeResult {
    const cached = results.get(name)
    if (cached) return cached
    const d = defs.get(name)
    if (!d) throw Error('Unknown object ' + name)
    if (active.has(name)) throw Error('Cycle through ' + name)
    active.add(name)
    try {
      const deps = new Set<string>()
      function ref(key: string, kind: Kind) {
        const n = visit(key)
        if (n.kind !== kind) throw Error(key + ' is a ' + n.kind + '. Expected ' + kind + '.')
        deps.add(key)
        return n
      }
      function numeric(s: string) {
        const env: Record<string, number> = { t }
        for (const key of s.match(/(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?|[A-Za-z]\w*/g) ?? [])
          if (defs.has(key)) env[key] = ref(key, 'scalar').value[0]
        const value = expression(s, Object.keys(env))(env)
        if (!Number.isFinite(value)) throw Error('Undefined scalar input.')
        return [value]
      }
      const call = d.body.match(/^([a-zA-Z]\w*)\s*\((.*)\)$/)
      let key = 'scalar',
        spec = operations.get(key)!,
        args = [d.body]
      if (d.formal) {
        const evaluate = expression(d.body, [d.formal, 't'])
        key = 'function'
        spec = op('function', [], 'Real function. Preview evaluated at t when defined.', () => {
          const preview = evaluate({ [d.formal!]: t, t })
          return Number.isFinite(preview) ? [preview] : []
        })
        args = []
      } else if (call && (operations.has(call[1]) || defs.get(call[1])?.formal)) {
        key = call[1]
        args = split(call[2])
        if (operations.has(key)) spec = operations.get(key)!
        else {
          const fn = ref(key, 'function')
          const evaluate = expression(fn.body, [fn.formal!, 't'])
          args.unshift(key)
          spec = op(
            'scalar',
            ['function', 'scalar'],
            'Evaluate ' + key + ' at its input.',
            (_, [u]) => [evaluate({ [fn.formal!]: u, t })],
          )
        }
      }
      if (args.length !== spec.inputs.length)
        throw Error(key + ' needs ' + spec.inputs.length + ' inputs.')
      const value = spec.run(
        ...args.map((arg, i) =>
          spec.inputs[i] === 'scalar' ? numeric(arg) : ref(arg, spec.inputs[i]).value,
        ),
      )
      if (!value.every(Number.isFinite)) throw Error('Undefined result. Check the domain.')
      const depth = Math.max(0, ...Array.from(deps, (k) => results.get(k)!.depth + 1))
      const result = {
        ...d,
        op: key,
        kind: spec.out,
        args,
        inputs: spec.inputs,
        value,
        deps: [...deps],
        depth,
        help: spec.help,
      }
      results.set(name, result)
      return result
    } catch (e) {
      const msg = (e as Error).message
      throw Error(msg.startsWith('Line ') ? msg : 'Line ' + d.line + ' · ' + name + ' · ' + msg)
    }
  }
  return Array.from(defs.keys(), visit)
}
export function reconnect(source: string, t: number, target: string, port: number, from: string) {
  const graph = runProgram(source, t),
    node = graph.find((n) => n.name === target)
  if (!node || !node.inputs[port] || !id.test(from) || !graph.some((n) => n.name === from))
    throw Error('Choose an existing input and output.')
  const lines = source.split('\n'),
    args = node.args.slice()
  if (graph.find((n) => n.name === from)!.kind !== node.inputs[port])
    throw Error('Expected ' + node.inputs[port] + ' at input ' + (port + 1) + '.')
  args[port] = from
  const operation = node.inputs[0] === 'function' ? args.shift()! : node.op
  const comment = lines[node.line - 1].match(/#.*/)?.[0]
  lines[node.line - 1] =
    target + ' = ' + operation + '(' + args.join(', ') + ')' + (comment ? ' ' + comment : '')
  const next = lines.join('\n')
  runProgram(next, t)
  return next
}
export type Layout = Record<string, [number, number]>
export function project(raw: unknown) {
  const a = raw as { format: string; source: string; t: number; layout: Layout }
  if (
    !a ||
    a.format !== 'tensor-space.schematic/1' ||
    !a.layout ||
    typeof a.layout !== 'object' ||
    Array.isArray(a.layout)
  )
    throw Error('Invalid schematic')
  const graph = runProgram(a.source, a.t)
  const layout: Layout = Object.create(null)
  for (const n of graph) {
    if (!Object.hasOwn(a.layout, n.name)) continue
    const p = a.layout[n.name]
    if (
      !Array.isArray(p) ||
      p.length !== 2 ||
      !p.every((x) => Number.isFinite(x) && x >= 0 && x <= 16000)
    )
      throw Error('Invalid node position')
    layout[n.name] = p
  }
  return { format: a.format, source: a.source, t: a.t, layout }
}
