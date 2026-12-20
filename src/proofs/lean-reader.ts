export type Expr = { head: string; text: string; type: string; cut: boolean; args: Expr[] }
type Binding = { name: string; type: string }
export type Statement = {
  format: string
  lean: string
  name: string
  params: Binding[]
  references: Binding[]
  goal: Expr
  axioms: string[]
}
export function statement(data: Statement) {
  const text = (s: string) => typeof s === 'string' && s.length <= 16000
  const bindings = (a: Binding[]) =>
    Array.isArray(a) && a.length <= 128 && a.every((e) => text(e.name) && text(e.type))
  let count = 0
  function expr(e: Expr, d = 0): boolean {
    return (
      ++count <= 512 &&
      d <= 9 &&
      text(e.head) &&
      text(e.text) &&
      text(e.type) &&
      typeof e.cut === 'boolean' &&
      Array.isArray(e.args) &&
      e.args.length <= 12 &&
      e.args.every((a) => expr(a, d + 1))
    )
  }
  if (
    data.format !== 'lean.statement/1' ||
    !text(data.name) ||
    !text(data.lean) ||
    !bindings(data.params) ||
    !bindings(data.references) ||
    !Array.isArray(data.axioms) ||
    !data.axioms.every(text) ||
    !expr(data.goal)
  )
    throw Error('Invalid declaration')
  return data
}
// A source outline only. Mask comments and strings before locating named declarations.
export function outline(source: string) {
  let depth = 0,
    quoted = false
  const lines = source.replace(/\r/g, '').split('\n')
  const masked = lines.map((line) => {
    let out = ''
    for (let i = 0; i < line.length; i++) {
      const ch = line[i],
        two = line.slice(i, i + 2)
      if (quoted) {
        if (ch === '\\') i++
        else if (ch === '"') quoted = false
        out += ' '
        continue
      }
      if (two === '/-') {
        depth++
        i++
        out += '  '
        continue
      }
      if (depth) {
        if (two === '-/') {
          depth--
          i++
        }
        out += ' '
        continue
      }
      if (two === '--') break
      if (ch === '"') {
        quoted = true
        out += ' '
        continue
      }
      out += ch
    }
    return out
  })
  const starts = masked
    .map((s, i) => ({
      match: s.match(
        /^\s*(?:@\[.*?\]\s*)?(?:(?:private|protected|noncomputable)\s+)*(theorem|lemma|def|abbrev|example|end|namespace|section|instance|axiom|structure|class|inductive)\b\s*([^\s(:{\[]*)/u,
      ),
      i,
    }))
    .filter((a) => a.match)
  return starts.flatMap(({ match, i }, n) => {
    if (!match || !['theorem', 'lemma'].includes(match[1])) return []
    const end = starts[n + 1]?.i ?? lines.length
    const tactics = []
    for (let j = i; j < end; j++) {
      const tag = masked[j].match(
        /^\s*(?:[·|]\s*)?(induction|rw|simp|exact|apply|have|refine|intro|cases|ring|linarith|rfl|calc|constructor|sorry|admit|unfold|funext|ext)\b/,
      )
      if (tag) tactics.push({ name: tag[1], line: j + 1, text: lines[j].trim() })
    }
    return [{ name: match[2], line: i + 1, source: lines.slice(i, end).join('\n').trim(), tactics }]
  })
}
export function products(a: number[], b: number[]) {
  return b.flatMap((j, row) => a.map((i, col) => ({ row, col, degree: i + j })))
}
