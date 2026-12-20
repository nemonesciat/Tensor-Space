// Single-sorted equational calculus for endomorphisms. No numerical evaluation.
export type Expr = string | { op: string; a: Expr; b: Expr }
export type Rule = { args: string[]; lhs: Expr; rhs: Expr }
export const scripts = {
  'Product of three': `lemma Product(X,Y,Z): [X,Y*Z] = [X,Y]*Z + Y*[X,Z]
check
lemma Triple(A,B,C,D): [A,B*(C*D)] = [A,B]*(C*D) + B*([A,C]*D + C*[A,D])
use Product(A,B,C*D)
use Product(A,C,D)
check`,
  'Commuting maps': `lemma Commute(A,B,C): (A*B)*C = (B*A)*C
assume A*B = B*A
use assumption1()
check`,
  Jacobi: `lemma Jacobi(A,B,C): [A,[B,C]] + [B,[C,A]] + [C,[A,B]] = 0
check`,
  'ATG · polarization': `lemma Polar(X,Y): (X+Y)*(X+Y) - X*X - Y*Y = X*Y + Y*X
check`,
}
function parser(src: string, vars: string[]) {
  const t = src.match(/[A-Za-z]\w*|[^\s]/g) ?? []
  if (t.length > 320) throw Error('Expression too large.')
  let i = 0
  function take(s: string) {
    if (t[i++] !== s) throw Error('Expected ' + s)
  }
  function read(p = 0): Expr {
    const k = t[i++]
    let x: Expr
    if (k === '(') {
      x = read()
      take(')')
    } else if (k === '[') {
      const a = read()
      take(',')
      const b = read()
      take(']')
      x = { op: 'br', a, b }
    } else if (k === '0' || vars.includes(k)) x = k
    else throw Error('Expected a declared map, got ' + (k ?? 'end'))
    while (true) {
      const op = t[i],
        level = op === '*' ? 2 : op === '+' || op === '-' ? 1 : 0
      if (level <= p) return x
      i++
      x = { op, a: x, b: read(level) }
    }
  }
  function end() {
    if (i !== t.length) throw Error('Unexpected ' + t[i])
  }
  return {
    equation() {
      const lhs = read()
      take('=')
      const rhs = read()
      end()
      return { lhs, rhs }
    },
    args() {
      const a: Expr[] = []
      while (i < t.length) {
        if (a.length) take(',')
        a.push(read())
      }
      return a
    },
  }
}
function show(x: Expr): string {
  return typeof x === 'string'
    ? x
    : x.op === 'br'
      ? '[' + show(x.a) + ',' + show(x.b) + ']'
      : '(' + show(x.a) + x.op + show(x.b) + ')'
}
function size(x: Expr): number {
  return typeof x === 'string' ? 1 : 1 + size(x.a) + size(x.b)
}
function words(x: Expr): [string, number][] {
  if (typeof x === 'string') return x === '0' ? [] : [[x, 1]]
  const a = words(x.a),
    b = words(x.b)
  if (Math.max(a.length + b.length, a.length * b.length * (x.op === 'br' ? 2 : 1)) > 4096)
    throw Error('Expansion limit exceeded.')
  const product = (l: typeof a, r: typeof b, sign: number) =>
    l.flatMap(([u, s]) => r.map(([v, t]): [string, number] => [u + ' ' + v, s * t * sign]))
  if (x.op === '*') return product(a, b, 1)
  if (x.op === 'br') return product(a, b, 1).concat(product(b, a, -1))
  return a.concat(b.map(([v, t]): [string, number] => [v, x.op === '+' ? t : -t]))
}
export function prove(src: string) {
  if (src.length > 12000) throw Error('Limit 12,000 characters.')
  const declarations: {
    name: string
    rule: Rule
    given: Rule[]
    steps: { name: string; args: Expr[] }[]
  }[] = []
  let steps: { name: string; args: Expr[] }[] = []
  const rules = new Map<string, Rule>(),
    log: string[] = [],
    results: { name: string; conditions: string[]; uses: string[] }[] = []
  let current: Rule | undefined,
    name = '',
    left: Expr = '0',
    conditions: string[] = [],
    uses: string[] = [],
    given: Rule[] = []
  for (const [line, raw] of src.split('\n').entries()) {
    const text = raw.trim()
    if (!text) continue
    try {
      const m = text.match(/^lemma (\w+)\(([^)]*)\):\s*(.+)$/)
      if (m) {
        if (current) throw Error('Check the preceding lemma first.')
        name = m[1]
        if (
          !/^[A-Za-z]\w*$/.test(name) ||
          name.startsWith('assumption') ||
          results.some((r) => r.name === name)
        )
          throw Error('Choose a unique lemma name.')
        const args = m[2].split(',').map((v) => v.trim())
        if (new Set(args).size !== args.length || args.some((k) => !/^[A-Za-z]\w*$/.test(k)))
          throw Error('Declare distinct map variables.')
        current = { args, ...parser(m[3], args).equation() }
        left = current.lhs
        steps = []
        given = []
        uses = []
        conditions = []
        log.push(name + ' · ' + show(left) + ' =? ' + show(current.rhs))
        continue
      }
      if (!current) throw Error('Start with lemma Name(A,B): ... = ...')
      if (text.startsWith('assume ')) {
        given.push({ args: [], ...parser(text.slice(7), current.args).equation() })
        conditions.push(text.slice(7))
        log.push('Given ' + conditions.at(-1))
        continue
      }
      const u = text.match(/^use (\w+)\((.*)\)$/)
      if (u) {
        const rule =
          rules.get(u[1]) ??
          (/^assumption[1-9]\d*$/.test(u[1]) ? given[+u[1].slice(10) - 1] : undefined)
        if (!rule) throw Error('Unknown or conditional lemma ' + u[1])
        const args = parser(u[2], current.args).args()
        if (args.length !== rule.args.length) throw Error('Wrong argument count.')
        let budget = 1200
        function sub(x: Expr): Expr {
          if (--budget < 0) throw Error('Substitution too large.')
          if (typeof x === 'string') {
            const v = args[rule!.args.indexOf(x)] ?? x
            budget -= size(v)
            return v
          }
          return { op: x.op, a: sub(x.a), b: sub(x.b) }
        }
        const from = sub(rule.lhs),
          to = sub(rule.rhs)
        if (size(from) + size(to) > 1600) throw Error('Substitution too large.')
        const key = show(from)
        let found = false
        function rewrite(x: Expr): Expr {
          if (found) return x
          if (show(x) === key) {
            found = true
            return to
          }
          return typeof x === 'string' ? x : { op: x.op, a: rewrite(x.a), b: rewrite(x.b) }
        }
        left = rewrite(left)
        if (!found) throw Error('No occurrence of ' + key + ' on the left.')
        if (size(left) > 900) throw Error('Result too large.')
        steps.push({ name: u[1], args })
        uses.push(u[1])
        log.push(text + ' → ' + show(left))
        continue
      }
      if (text !== 'check') throw Error('Use assume, use or check.')
      const diff = new Map<string, number>()
      for (const [key, n] of words({ op: '-', a: left, b: current.rhs }))
        diff.set(key, (diff.get(key) ?? 0) + n)
      const first = [...diff].find(([, n]) => n)
      if (first) throw Error('Unresolved coefficient ' + first[1] + ' on ' + first[0])
      if (!conditions.length) rules.set(name, current)
      log.push('✓ ' + name + (conditions.length ? ' under stated assumptions' : ' · reusable'))
      declarations.push({ name, rule: current, given, steps })
      results.push({ name, conditions, uses })
      current = undefined
    } catch (e) {
      throw Error('Line ' + (line + 1) + ' · ' + (e as Error).message)
    }
  }
  if (current || !results.length) throw Error('Finish each lemma with check.')
  return { log, results, declarations }
}
