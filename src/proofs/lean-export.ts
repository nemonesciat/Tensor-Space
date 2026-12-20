import { prove, type Expr, type Rule } from './statements.ts'
function term(x: Expr): string {
  if (typeof x === 'string') return x === '0' ? '(0 : R)' : 'v_' + x
  const a = term(x.a),
    b = term(x.b)
  return x.op === 'br' ? '(bracket ' + a + ' ' + b + ')' : '(' + a + ' ' + x.op + ' ' + b + ')'
}
const eq = (rule: Rule) => term(rule.lhs) + ' = ' + term(rule.rhs)
export function leanSource(source: string) {
  const { declarations } = prove(source)
  const parts = [
    'import Std',
    'open Lean.Grind',
    'namespace TensorSpace',
    'variable {R : Type} [Ring R]',
    'def bracket (a b : R) := a*b-b*a',
  ]
  for (const { name, rule, given, steps } of declarations) {
    const params = '(' + rule.args.map((x) => 'v_' + x).join(' ') + ' : R)'
    const assumptions = given.map((r, i) => '(h' + (i + 1) + ' : ' + eq(r) + ')').join(' ')
    parts.push(
      'theorem ts_' + name + ' ' + params + ' ' + assumptions + ' : ' + eq(rule) + ' := by',
    )
    for (const s of steps) {
      const ref = s.name.startsWith('assumption')
        ? 'h' + s.name.slice(10)
        : 'ts_' + s.name + ' ' + s.args.map(term).join(' ')
      parts.push('  conv => lhs; rw [' + ref + ']')
    }
    parts.push(
      '  all_goals try unfold bracket at *',
      '  all_goals grind',
      '#print axioms ts_' + name,
    )
  }
  return parts.concat('end TensorSpace', '').join('\n')
}

export function matchReport<T extends { source: string; code: string }>(
  source: string,
  examples: T[],
) {
  const code = leanSource(source)
  return examples.find((e) => e.source === source && e.code === code)
}
