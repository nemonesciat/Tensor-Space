import { identities, type Ids } from './identity.ts'
import { wireValues } from '../tensorscript/fields/wires.ts'
import { delayed, replay, type ReadDelay } from '../tensorscript/fields/delay.ts'
import { labs } from '../tensorscript/fields/live.ts'
import { reframe } from '../tensorscript/fields/charts.ts'
import { changeIndex } from '../tensorscript/fields/slots.ts'
import { typedLiteral, matchAnnotations, type Annotation } from './typed.ts'
import { analyze, reconstruct } from './spectrum.ts'
import { readHistories, type History } from './history.ts'
import { observerTides } from '../geometry/observer.ts'
import { splitSlot } from './dissect.ts'
import { motionPrograms } from '../motion/experiments.ts'
import { track, type Track } from '../motion/track.ts'
import { iterateMatrix } from '../geometry/iteration.ts'
import { atlas } from '../library/atlas.ts'
import { modify, modifiers } from '../geometry/sculpt.ts'
import {
  type Axes,
  type Sheet,
  parseSheet,
  evaluateSheet,
  offset as componentOffset,
  traceAxes,
  plane,
  count,
} from './sheets.ts'
const sheetOps = [
  'typedSheet',
  'reframe',
  'unframe',
  'raiseSlot',
  'lowerSlot',
  'tides',
  'alongSlot',
  'acrossSlot',
  'joinSheets',
  'subtractSheets',
  'compress',
  ...Object.keys(modifiers),
  'sheet',
  'entry',
  'curveSample',
  'plane',
  'traceAxes',
]
import { indexForm, indexSource, type IndexForm } from './indices.ts'
import { expression } from '../algebra/model.ts'
import { apply, determinant, transpose, inverse } from '../algebra/spaces.ts'
export type Kind = 'scalar' | 'vector' | 'covector' | 'map' | 'function' | 'bilinear' | 'tensor'
type Op = { out: Kind; inputs: Kind[]; help: string; run: (...args: number[][]) => number[] }
const matrix = (v: number[]) => [v.slice(0, 3), v.slice(3, 6), v.slice(6)]
const op = (out: Kind, inputs: Kind[], help: string, run: Op['run']): Op => ({
  out,
  inputs,
  help,
  run,
})
function bind(T: number[], x: number[]) {
  return wireValues('bind', T, x)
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
    asRow: op('covector', ['vector'], 'Use the same entries as a covector in this basis.', (x) =>
      x.slice(),
    ),
    asColumn: op('vector', ['covector'], 'Use the same entries as a vector in this basis.', (x) =>
      x.slice(),
    ),
    mul: op('scalar', ['scalar', 'scalar'], 'Multiply two scalars.', ([a], [b]) => [a * b]),
    scalarPlus: op('scalar', ['scalar', 'scalar'], 'Add two scalars.', ([a], [b]) => [a + b]),
    scalarMinus: op('scalar', ['scalar', 'scalar'], 'Subtract two scalars.', ([a], [b]) => [a - b]),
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
    iterate: op(
      'map',
      ['map', 'scalar', 'scalar'],
      'Apply s times A per step. Zero steps gives identity. Use 0 to 12 steps.',
      (a, [s], [n]) => iterateMatrix(a, s, n),
    ),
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
    plus: op('map', ['map', 'map'], 'Add linear maps.', (a, b) => wireValues('plus', a, b)),
    minus: op('map', ['map', 'map'], 'Subtract linear maps.', (a, b) => wireValues('minus', a, b)),
    compose: op('map', ['map', 'map'], 'A after B. The second map acts first.', (a, b) =>
      wireValues('compose', a, b),
    ),
    apply: op('vector', ['map', 'vector'], 'Contract the map with a vector.', (a, x) =>
      wireValues('apply', a, x),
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
    add: op('vector', ['vector', 'vector'], 'Add two vectors.', (x, y) => wireValues('add', x, y)),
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
export const bracket = [
  'def Commutator(x:map, y:map) -> result',
  '  xy = compose(x,y)',
  '  yx = compose(y,x)',
  '  result = minus(xy,yx)',
  'end',
].join('\n')
for (const [key, spec] of labs) operations.set(key, spec)

export const programs = {
  ...motionPrograms,
  zeroBoard: 'Zero = matrix(0,0,0,0,0,0,0,0,0)',
  growth: 'A = rotate(0.35)\nS = scalar(1+t/2)\nP = iterate(A,S,3)',
  ...Object.fromEntries(atlas.map((x) => [x.id, x.source])),
  observer: [
    'Seed = sheet(i:4,j:4,k:4,l:4; 0; 1,4,1,4=8; 2,4,2,4=4)',
    'A = skew12(Seed)',
    'B = skew34(A)',
    'C = exchange(B)',
    'R = bianchi(C)',
    'W = weylL(R)',
    'Full = tides(R,t,0,0)',
    'Weyl = tides(W,t,0,0)',
    'RicciPart = minus(Full,Weyl)',
    'M = plus(Weyl,RicciPart)',
    'WeylTrace = trace(Weyl)',
  ].join('\n'),
  typed: [
    'g = typedSheet(V*(x,y)+ V*(x,y)+; 1; i:2,j:2; 1; 1,1=2; 2,2=3)',
    'A = typedSheet(V*(x,y)+ V*(x,y)+; Pa; i:2,j:2; 1; 1,1=4; 2,2=2)',
    'M = raiseSlot(A,g,1)',
    'back = lowerSlot(M,g,1)',
    'residual = subtractSheets(back,A)',
  ].join('\n'),
  spectrum: 'M = sheet(i:3,j:3,k:3; 0; 1,1,1=6; 2,2,2=3; 3,3,3=2*t; 1,2,3=2)',
  projectionOrder: 'M = sheet(i:2,j:2; 0; 1,1=1; 2,2=1)',
  dissection: [
    'R = sheet(i:2,j:3,k:2; 6*(i-1)+2*(j-1)+k-6)',
    'Line = alongSlot(R,2,1,2,-1)',
    'Rest = acrossSlot(R,2,1,2,-1)',
    'Whole = joinSheets(Line,Rest)',
  ].join('\n'),
  sheets: [
    'K = scalar(t)',
    'R = sheet(i:3,j:3,k:3,l:3; K*(max(0,1-abs(i-k))*max(0,1-abs(j-l))-max(0,1-abs(i-l))*max(0,1-abs(j-k))))',
    'Ric = traceAxes(R,1,3)',
    'M = plane(Ric,1,2)',
    'S = trace(M)',
    'sample = entry(R,1,2,1,2)',
  ].join('\n'),
  derivation: [
    bracket,
    'A = shear(t)',
    'B = rotate(1)',
    'C = stretch(2,1,3)',
    'BC = compose(B,C)',
    'lhs = Commutator(A,BC)',
    'ABbracket = Commutator(A,B)',
    'ACbracket = Commutator(A,C)',
    'first = compose(ABbracket,C)',
    'second = compose(B,ACbracket)',
    'rhs = plus(first,second)',
    'difference = minus(lhs,rhs)',
  ].join('\n'),
  indexed: [
    'A = shear(t)',
    'B = rotate(0.8)',
    'v = vector(1,1,0.5)',
    'C[i,k] = A[i,j] B[j,k]',
    'w[i] = C[i,j] v[j]',
    's[] = C[j,j]',
  ].join('\n'),
  jacobi: [
    bracket,
    'A = shear(t)',
    'B = rotate(1)',
    'C = matrix(2,0,2,0,1,-3,2,-1,3)',
    'bc = Commutator(B,C)',
    'ca = Commutator(C,A)',
    'ab = Commutator(A,B)',
    'first = Commutator(A,bc)',
    'second = Commutator(B,ca)',
    'third = Commutator(C,ab)',
    'both = plus(first,second)',
    'J = plus(both,third)',
  ].join('\n'),
  commutator: [
    'A = shear(t)',
    'B = rotate(1)',
    'ab = compose(A,B)',
    'ba = compose(B,A)',
    'difference = minus(ab,ba)',
    'size = trace(difference)',
  ].join('\n'),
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
  objectId?: string
  axes?: Axes
  annotation?: Annotation
  sheet?: Sheet
  indices?: IndexForm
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
  inner?: NodeResult[]
  output?: string
  formal?: string
}
type Definition = { indices?: IndexForm; name: string; line: number; body: string; formal?: string }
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
const builtins = [
  ...sheetOps,
  ...'pi t sin cos tan sinh cosh tanh sqrt abs exp log atan atan2 min max'.split(' '),
]
type Block = {
  name: string
  params: { name: string; kind: Kind }[]
  outputs: string[]
  start: number
  end: number
  body: string[]
}
export function blocks(source: string) {
  const library = new Map<string, Block>(),
    main: string[] = []
  let block: Block | undefined
  source.split('\n').forEach((text, i) => {
    const row = text.split('#')[0].trim()
    if (/^def\s/.test(row)) {
      const m = row.match(/^def\s+(\w+)\(([^)]*)\)\s*->\s*(.+)$/)
      if (
        block ||
        !m ||
        !id.test(m[1]) ||
        library.has(m[1]) ||
        operations.has(m[1]) ||
        builtins.includes(m[1])
      )
        throw Error('Invalid or duplicate definition on line ' + (i + 1))
      const params = m[2].trim()
        ? m[2].split(',').map((pair) => {
            const [name, kind, ...rest] = pair.split(':').map((x) => x.trim())
            if (
              rest.length ||
              !id.test(name) ||
              builtins.includes(name) ||
              operations.has(name) ||
              !['map', 'scalar', 'vector', 'covector', 'bilinear', 'tensor'].includes(kind)
            )
              throw Error('Expected a typed input on line ' + (i + 1))
            return { name, kind: kind as Kind }
          })
        : []
      const outputs = m[3].split(',').map((x) => x.trim())
      if (
        new Set(params.map((p) => p.name)).size !== params.length ||
        new Set(outputs).size !== outputs.length ||
        !outputs.every((o) => id.test(o))
      )
        throw Error('Invalid input or result names')
      block = { name: m[1], params, outputs, start: i + 1, end: 0, body: [] }
      main.push('')
    } else if (block) {
      main.push('')
      if (row === 'end') {
        block.end = i + 1
        library.set(block.name, block)
        block = undefined
      } else block.body.push(text)
    } else main.push(text)
  })
  if (block) throw Error('Missing end for ' + block.name)
  return { library, main }
}
export function runProgram(source: string, t: number): NodeResult[] {
  return evaluateProgram(source, t, false)
}
// Editor files can be empty while a computation needs a result.
export function schematicNodes(source: string, t: number) {
  return evaluateProgram(source, t, true)
}
function evaluateProgram(source: string, t: number, allowBlank: boolean): NodeResult[] {
  if (typeof source !== 'string' || source.length > 16000 || !Number.isFinite(t) || Math.abs(t) > 2)
    throw Error('Use at most 16,000 characters and −2 ≤ t ≤ 2.')
  const { library, main } = blocks(source)
  return replay(source, t, (time, read) => evaluateTick(library, main, time, allowBlank, read))
}
function evaluateTick(
  library: ReturnType<typeof blocks>['library'],
  main: string[],
  t: number,
  allowBlank: boolean,
  read: ReadDelay,
) {
  let budget = 1024,
    sheetBudget = 131072
  function evaluateScope(
    rows: string[],
    offset: number,
    params: NodeResult[],
    stack: string[],
  ): NodeResult[] {
    const defs = new Map<string, Definition>(),
      results = new Map<string, NodeResult>(),
      active = new Set<string>()
    for (const p of params) results.set(p.name, p)
    rows.forEach((text, index) => {
      const i = index + offset
      let row = text.split('#')[0].trim()
      if (!row) return
      let indices: ReturnType<typeof indexForm> | undefined
      if (row.includes('[')) {
        try {
          indices = indexForm(row)
          row = indices.name + ' = ' + indices.operation + '(' + indices.args.join(',') + ')'
        } catch (e) {
          throw Error('Line ' + (i + 1) + ' · ' + (e as Error).message)
        }
      }
      const m = row.match(/^([a-zA-Z]\w{0,31})(?:\(([a-zA-Z]\w{0,31})\))?\s*=\s*(.+)$/)
      if (!m || (row.length > 512 && !/^\w+\s*=\s*(?:sheet|typedSheet)\s*\(/.test(row)))
        throw Error('Line ' + (i + 1) + ' needs a short name = expression.')
      const [, name, formal, body] = m
      if (
        defs.has(name) ||
        results.has(name) ||
        library.has(name) ||
        builtins.includes(name) ||
        operations.has(name) ||
        (formal && builtins.includes(formal))
      )
        throw Error('Line ' + (i + 1) + ' has a duplicate or reserved name.')
      defs.set(name, { name, formal, body, line: i + 1, indices })
    })
    if ((!defs.size && (!allowBlank || stack.length)) || defs.size > 48)
      throw Error('Use 1–48 definitions.')
    function visit(name: string): NodeResult {
      const cached = results.get(name)
      if (cached) return cached
      const d = defs.get(name)
      if (!d) throw Error('Unknown object ' + name)
      if (active.has(name)) throw Error('Cycle through ' + name)
      if (--budget < 0) throw Error('Exceeded 1024 evaluated nodes.')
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
            if (defs.has(key) || results.has(key)) env[key] = ref(key, 'scalar').value[0]
          const value = expression(s, Object.keys(env))(env)
          if (!Number.isFinite(value)) throw Error('Undefined scalar input.')
          return [value]
        }
        const call = d.body.match(/^([a-zA-Z]\w*(?:\.\w+)?)\s*\((.*)\)$/)
        const block = call && library.get(call[1].split('.')[0])
        let annotation: Annotation | undefined
        let axes: Axes | undefined, sheet: Sheet | undefined
        let inner: NodeResult[] | undefined, output: string | undefined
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
        } else if (call && sheetOps.includes(call[1])) {
          key = call[1]
          if (key === 'reframe' || key === 'unframe') {
            args = split(call[2])
            const a = ref(args[0], 'tensor'),
              j = ref(args[1], 'tensor')
            if (!a.annotation || !j.annotation)
              throw Error('Use typed sheets for the tensor and transition.')
            axes = a.axes!
            if ((sheetBudget -= count(axes)) < 0)
              throw Error('Too many sheet components in this project.')
            spec = op(
              'tensor',
              ['tensor', 'tensor'],
              'Change coordinates in every tensor slot.',
              (data, map) => {
                const r = reframe(
                  { ...a.annotation!, data },
                  { ...j.annotation!, data: map },
                  key === 'unframe',
                )
                annotation = { slots: r.slots, unit: r.unit }
                return r.data
              },
            )
          } else if (key === 'raiseSlot' || key === 'lowerSlot') {
            args = split(call[2])
            const a = ref(args[0], 'tensor'),
              g = ref(args[1], 'tensor')
            axes = a.axes!
            if (!a.annotation || !g.annotation)
              throw Error('Use typedSheet for the tensor and metric.')
            if ((sheetBudget -= count(axes)) < 0)
              throw Error('Too many sheet components in this project.')
            spec = op(
              'tensor',
              ['tensor', 'tensor', 'scalar'],
              'Metric change of variance.',
              (data, metric, [slot]) => {
                const result = changeIndex(
                  { ...a.annotation!, data },
                  { ...g.annotation!, data: metric },
                  slot,
                  key === 'raiseSlot',
                )
                annotation = { slots: result.slots, unit: result.unit }
                return result.data
              },
            )
          } else if (key === 'tides') {
            args = split(call[2])
            if (ref(args[0], 'tensor').annotation)
              throw Error('Tides expects an untyped orthonormal curvature array.')
            const shape = ref(args[0], 'tensor').axes!
            spec = op(
              'map',
              ['tensor', ...numbers(3)],
              'R(eᵢ,u,eⱼ,u) · +++− · last axis time. Inputs are rapidity components.',
              (r, ...u) => observerTides(shape, r, u.flat()),
            )
          } else if (Object.hasOwn(modifiers, key)) {
            args = split(call[2])
            axes = ref(args[0], 'tensor').axes!
            if (ref(args[0], 'tensor').annotation)
              throw Error('This modifier assumes an untyped coordinate sheet.')
            spec = op('tensor', ['tensor'], modifiers[key], (v) => modify(axes!, v, key))
          } else if (
            key === 'alongSlot' ||
            key === 'acrossSlot' ||
            ['joinSheets', 'subtractSheets', 'compress'].includes(key)
          ) {
            args = split(call[2])
            annotation = ref(args[0], 'tensor').annotation
            axes = ref(args[0], 'tensor').axes!
            if ((sheetBudget -= count(axes)) < 0)
              throw Error('Too many sheet components in this project.')
            if (key === 'compress') {
              spec = op(
                'tensor',
                ['tensor', ...numbers(axes.sizes.length)],
                'Truncated HOSVD in Euclidean slot coordinates.',
                (v, ...ks) => reconstruct(axes!, v, analyze(axes!, v), ks.flat()).values,
              )
            } else if (key === 'joinSheets' || key === 'subtractSheets') {
              matchAnnotations(annotation, ref(args[1], 'tensor').annotation)
              const other = ref(args[1], 'tensor').axes!
              if (
                String(axes.labels) !== String(other.labels) ||
                String(axes.sizes) !== String(other.sizes)
              )
                throw Error('Match sheet labels, order and dimensions before combining.')
              spec = op(
                'tensor',
                ['tensor', 'tensor'],
                key === 'joinSheets'
                  ? 'Add corresponding components.'
                  : 'Subtract corresponding components.',
                (a, b) => a.map((x, i) => (key === 'joinSheets' ? x + b[i] : x - b[i])),
              )
            } else {
              if (args.length < 3 || args.length > 14)
                throw Error('Give a sheet, slot and direction.')
              spec = op(
                'tensor',
                ['tensor', ...numbers(args.length - 1)],
                'Euclidean projection along a line or onto its orthogonal complement.',
                (a, [slot], ...u) => {
                  const parts = splitSlot(axes!, a, slot, u.flat())
                  return key === 'alongSlot' ? parts.along : parts.across
                },
              )
            }
          } else if (key === 'sheet' || key === 'typedSheet') {
            if (key === 'typedSheet') {
              const parsed = typedLiteral(call[2])
              annotation = parsed.annotation
              sheet = parsed.sheet
            } else sheet = parseSheet(call[2])
            axes = sheet
            if ((sheetBudget -= count(sheet)) < 0)
              throw Error('Too many sheet components in this project.')
            args = []
            spec = op(
              'tensor',
              [],
              'Indexed components in row-major order. Double-click the node to edit sheets.',
              () =>
                evaluateSheet(sheet!, t, (k) =>
                  defs.has(k) || results.has(k) ? ref(k, 'scalar').value[0] : undefined,
                ),
            )
          } else {
            args = split(call[2])
            const src = ref(args[0], 'tensor'),
              s = src.axes!
            if (key === 'curveSample' && (s.sizes.length !== 2 || src.annotation))
              throw Error('Use an untyped two-axis sample table.')
            const expected = key === 'traceAxes' ? 2 : s.sizes.length
            if (args.length !== expected + 1)
              throw Error(
                key + ' expects ' + expected + ' coordinates or axis arguments after the tensor.',
              )
            spec = op(
              key === 'entry' || key === 'curveSample'
                ? 'scalar'
                : key === 'plane'
                  ? 'map'
                  : 'tensor',
              ['tensor', ...numbers(expected)],
              key === 'curveSample'
                ? 'Linearly interpolate one column at a fractional row, clamped to the first and last rows.'
                : key === 'entry'
                  ? 'Read one component.'
                  : key === 'plane'
                    ? 'Row and column axes, then fixed coordinates in original order.'
                    : 'Euclidean trace across two axes.',
              (value, ...raw) => {
                const x = raw.flat()
                if (key === 'curveSample') {
                  const row = Math.max(1, Math.min(s.sizes[0], x[0]))
                  const low = Math.floor(row),
                    weight = row - low
                  const read = (i: number) => value[componentOffset(s, [i, x[1]])]
                  return [(1 - weight) * read(low) + weight * read(Math.ceil(row))]
                }
                if (key === 'entry') return [value[componentOffset(s, x)]]
                if (key === 'plane') return plane(s, value, x[0] - 1, x[1] - 1, x.slice(2))
                if (src.annotation) {
                  const [i, j] = x.map((v) => v - 1),
                    a = src.annotation.slots[i],
                    b = src.annotation.slots[j]
                  if (!a || !b || a.dual === b.dual)
                    throw Error('Trace across opposite variances. Raise or lower one slot first.')
                  matchAnnotations(
                    { unit: '1', slots: [a] },
                    { unit: '1', slots: [{ ...b, dual: !b.dual }] },
                  )
                  annotation = {
                    unit: src.annotation.unit,
                    slots: src.annotation.slots.filter((_, k) => k !== i && k !== j),
                  }
                }
                const result = traceAxes(s, value, x[0] - 1, x[1] - 1)
                axes = result.axes
                return result.data
              },
            )
          }
        } else if (call && block) {
          if (stack.includes(block.name) || stack.length >= 10)
            throw Error('Recursive or overly deep compound ' + block.name)
          key = call[1]
          output = key.split('.')[1] ?? block.outputs[0]
          if (!block.outputs.includes(output)) throw Error('Unknown result ' + output)
          args = call[2].trim() ? split(call[2]) : []
          spec = op(
            'scalar',
            block.params.map((p) => p.kind),
            block.name + ' → ' + output,
            (...values) => {
              const bindings = block.params.map((p, i): NodeResult => ({
                ...p,
                annotation: p.kind === 'tensor' ? visit(args[i]).annotation : undefined,
                axes: p.kind === 'tensor' ? visit(args[i]).axes : undefined,
                line: block.start,
                body: p.name,
                op: 'input',
                value: values[i],
                inputs: [],
                args: [],
                depth: 0,
                deps: [],
                help: 'Input to ' + block.name,
              }))
              inner = evaluateScope(block.body, block.start, bindings, [...stack, block.name])
              for (const label of block.outputs) {
                const n = inner.find((r) => r.name === label)
                if (!n || n.kind === 'function')
                  throw Error('Expected result ' + label + ' in ' + block.name)
              }
              const n = inner.find((r) => r.name === output)!
              annotation = n.annotation
              axes = n.axes
              spec.out = n.kind
              return n.value
            },
          )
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
        const delay = delayed(key)
        if (delay && stack.length) throw Error('Place delays at project scope.')
        const inputs = (delay ? args.slice(0, 1) : args).map((arg, i) =>
          spec.inputs[i] === 'scalar' ? numeric(arg) : ref(arg, spec.inputs[i]).value,
        )
        const value = delay ? read(name, inputs[0], args[1], spec.out) : spec.run(...inputs)
        if (!value.every(Number.isFinite)) throw Error('Undefined result. Check the domain.')
        const depth = Math.max(0, ...Array.from(deps, (k) => results.get(k)!.depth + 1))
        if (delay) deps.add(args[1])
        const result = {
          ...d,
          annotation,
          axes,
          sheet,
          inner,
          output,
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
    return [...params, ...Array.from(defs.keys(), visit)]
  }
  return evaluateScope(main, 0, [], [])
}
export function reconnect(
  source: string,
  t: number,
  target: string,
  port: number,
  from: string,
  path: string[] = [],
) {
  let graph = runProgram(source, t)
  for (const key of path) graph = graph.find((n) => n.name === key)?.inner ?? []
  const node = graph.find((n) => n.name === target)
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
    (node.indices
      ? indexSource(node, args)
      : target + ' = ' + operation + '(' + args.join(', ') + ')') + (comment ? ' ' + comment : '')
  const next = lines.join('\n')
  runProgram(next, t)
  return next
}
export type Layout = Record<string, [number, number]>
export function project(raw: unknown, editing = false) {
  const a = raw as {
    ids?: Ids
    format: string
    source: string
    t: number
    layout: Layout
    spatial?: Record<string, [number, number, number]>
    histories?: History[]
    timeline?: Track
  }
  if (
    !a ||
    a.format !== 'tensor-space.schematic/1' ||
    !a.layout ||
    typeof a.layout !== 'object' ||
    Array.isArray(a.layout)
  )
    throw Error('Invalid schematic')
  const graph = schematicNodes(a.source, a.t)
  const layout: Layout = Object.create(null)
  const spatial: Record<string, [number, number, number]> = Object.create(null)
  if (a.spatial !== undefined) {
    if (!a.spatial || typeof a.spatial !== 'object' || Array.isArray(a.spatial))
      throw Error('Invalid spatial layout')
    for (const n of graph)
      if (Object.hasOwn(a.spatial, n.name)) {
        const p = a.spatial[n.name]
        if (
          !Array.isArray(p) ||
          p.length !== 3 ||
          !p.every((x) => Number.isFinite(x) && Math.abs(x) <= 100000)
        )
          throw Error('Invalid 3D position')
        spatial[n.name] = p
      }
  }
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
  return {
    format: a.format,
    ids: identities(graph, a.ids, editing),
    source: a.source,
    t: a.t,
    layout,
    ...(a.spatial ? { spatial } : {}),
    ...(a.histories === undefined ? {} : { histories: readHistories(a.histories, graph) }),
    ...(a.timeline === undefined ? {} : { timeline: track(a.timeline) }),
  }
}
