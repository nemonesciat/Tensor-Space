import { runProgram, type NodeResult } from './schematic.ts'

// Only expose entries that correspond directly to a constructor argument.
export function editableCells(n: NodeResult) {
  if (n.inner || n.indices) return []
  if (n.op === 'matrix') return [0, 1, 2, 3, 4, 5, 6, 7, 8]
  if (n.op === 'shear') return [1]
  if (n.op === 'stretch') return [0, 4, 8]
  return []
}

export function previewMatrix(
  source: string,
  t: number,
  node: NodeResult,
  args: string[],
  snapshot = false,
) {
  const lines = source.split('\n')
  const at = node.line - 1
  if (node.kind !== 'map' || (!snapshot && !editableCells(node).length && node.op !== 'rotate'))
    throw Error('Make an explicit snapshot to edit a derived map.')
  const op = snapshot ? 'matrix' : node.op
  const entries = args.map((s) => s.trim())
  if (entries.some((s) => !s || /[\r\n#]/.test(s)))
    throw Error('Enter a scalar expression in every box.')
  const comment = lines[at].match(/#.*/)?.[0]
  const indent = lines[at].match(/^\s*/)?.[0] ?? ''
  lines[at] =
    indent +
    node.name +
    ' = ' +
    op +
    '(' +
    entries.join(', ') +
    ')' +
    (comment ? ' ' + comment : '')
  const code = lines.join('\n')
  const updated = runProgram(code, t).find((n) => n.name === node.name)
  if (
    !updated ||
    updated.op !== op ||
    updated.args.length !== entries.length ||
    updated.args.some((s, i) => s !== entries[i])
  )
    throw Error('Use one expression per box.')
  return { code, node: updated }
}
