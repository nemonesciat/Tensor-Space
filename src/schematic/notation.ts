import { indexForm } from './indices.ts'
import { operations, project, type Kind } from './schematic.ts'

export const transcriptionGuide =
  'Transcribe this image as plain equations, one per line. Use C[i,k] = A[i,j] B[j,k] for joined legs, s = A[j,j] for a trace. List free legs in output order and use a distinct lowercase letter per wire. Preserve visible upper and lower indices with ^ and _ when present. Name intermediate tensors. Report uncertain labels, crossings, metrics, derivatives and unsupported operations separately. Do not invent components or silently change index order.'
function normalize(row: string) {
  const parts = row
    .replaceAll('$', '')
    .replace(/\\(?:cdot|times|,|;|!|quad\b)|[·*]/g, ' ')
    .split('=')
  if (parts.length !== 2) throw Error('Use one equality per line.')
  const variance = new Map<string, string[]>()
  function side(text: string, left: boolean) {
    let rest = text.trim()
    const factors: string[] = []
    while (rest) {
      const match = rest.match(/^([A-Za-z][A-Za-z0-9]*)\s*/)
      if (!match) throw Error('Expected a named factor at ' + rest.slice(0, 24))
      rest = rest.slice(match[0].length)
      const labels: string[] = []
      const bracket = rest.match(/^\[([a-z, ]*)\]/)
      if (bracket) {
        if (bracket[1].trim() && !/^\s*[a-z](?:\s*,\s*[a-z])*\s*$/.test(bracket[1]))
          throw Error('Use comma-separated slots.')
        labels.push(...bracket[1].replace(/[, ]/g, ''))
        rest = rest.slice(bracket[0].length).trim()
      } else
        while (rest.startsWith('_') || rest.startsWith('^')) {
          const script = rest.match(/^([_^])\s*(?:\{([a-z ]+)\}|([a-z]+))/)
          if (!script) throw Error('Use lowercase Latin indices, for example A^{i}_{j}.')
          for (const k of (script[2] || script[3]).replaceAll(' ', '')) {
            labels.push(k)
            variance.set(k, [...(variance.get(k) ?? []), (left ? 'out' : 'in') + script[1]])
          }
          rest = rest.slice(script[0].length).trim()
        }
      if (!left && !labels.length) throw Error('Missing slots on ' + match[1])
      factors.push(match[1] + '[' + labels.join(',') + ']')
    }
    return factors.join(' ')
  }
  const normalized = side(parts[0], true) + ' = ' + side(parts[1], false)
  const f = indexForm(normalized)
  if ([...variance.values()].flat().some((v) => v.endsWith('^'))) {
    for (const k of [...f.free, ...f.sum]) {
      const [a, b] = variance.get(k) ?? []
      if (!a || !b || (a.at(-1) === b.at(-1)) !== f.free.includes(k))
        throw Error(
          'Check variance on ' + k + '. Use one upper and one lower slot per contraction.',
        )
    }
  }
  return { normalized, f }
}
export function transcribe(text: string) {
  if (typeof text !== 'string' || text.length > 12000) throw Error('Use up to 12000 characters.')
  const rows = text
    .split('\n')
    .map((v) => v.trim())
    .filter(Boolean)
    .map(normalize)
  if (!rows.length) throw Error('Enter an indexed equation.')
  const defined = new Set(rows.map((r) => r.f.name))
  const inputs = new Map<string, Kind>()
  for (const { f } of rows) {
    const kinds = operations.get(f.operation)!.inputs
    f.args.forEach((name, i) => {
      if (defined.has(name)) return
      if (inputs.has(name) && inputs.get(name) !== kinds[i])
        throw Error('Inconsistent input type for ' + name)
      inputs.set(name, kinds[i])
    })
  }
  const definitions: string[] = []
  let counter = 0
  for (const [name, kind] of inputs) {
    if (kind === 'bilinear') {
      const slices = Array.from({ length: 3 }, (_, i) => {
        let id: string
        do {
          id = 'Slice' + ++counter
        } while (defined.has(id) || inputs.has(id))
        definitions.push(id + ' = stretch(' + [0, 1, 2].map((j) => Number(i === j)).join(',') + ')')
        return id
      })
      definitions.push(name + ' = slices(' + slices.join(',') + ')')
    } else
      definitions.push(
        name +
          ' = ' +
          (kind === 'map' ? (counter++ % 2 ? 'rotate(0.8)' : 'shear(t)') : kind + '(1,2,3)'),
      )
  }
  const source = [...definitions, ...rows.map((r) => r.normalized)].join('\n')
  return {
    scene: project({ format: 'tensor-space.schematic/1', source, t: 0.5, layout: {} }),
    samples: [...inputs.keys()],
    result: rows.at(-1)!.f.name,
  }
}
