import { prove } from '../proofs/statements.ts'
import { blocks, project, runProgram } from '../schematic/schematic.ts'
import { importLibrary } from '../schematic/compounds.ts'
import { frameAt, readProof } from '../proofs/timeline.ts'
type RecordFile = { source: string; format: string; definitions: string; scene: { source: string } }
export function verdict(record: unknown) {
  const { c, history: h } = readProof(record)
  const branches = h.routes.map((r, active) => {
    const f = frameAt(c, { ...h, active, step: r.moves.length + 1 })
    return {
      name: r.name,
      cancellations: r.moves.length,
      remaining: f.remaining.length,
      established: f.proved,
    }
  })
  return { claim: c.left + ' = ' + (c.right || '0'), branches }
}
function describe(record: RecordFile) {
  switch (record.format) {
    case 'tensor-space.lemmas/1': {
      if (typeof record.source !== 'string') throw Error('Missing lemma source.')
      return [
        'lemmas',
        ...prove(record.source).results.map(
          (r) => r.name + (r.conditions.length ? ' (conditional)' : ''),
        ),
      ]
    }

    case 'tensor-space.proof/1': {
      const { claim, branches } = verdict(record)
      return [
        'proof',
        claim,
        branches.filter((b) => b.established).length +
          '/' +
          branches.length +
          ' branches established',
        ...blocks(record.scene.source).library.keys(),
      ]
    }
    case 'tensor-space.schematic/1': {
      const s = project(record)
      return [
        'schematic',
        ...runProgram(s.source, s.t).map(
          (n) => n.name + ':' + n.kind + (n.axes ? ' ' + n.axes.sizes.join('×') : ''),
        ),
      ]
    }
    case 'tensor-space.library/1': {
      importLibrary('CatalogProbe = shear(0)', 0, record)
      return ['definitions', ...blocks(record.definitions).library.keys()]
    }
    default:
      throw Error('Unsupported Tensor Space record.')
  }
}
export function catalog(input: unknown) {
  const pack = input as { format: string; entries: { id: string; record: RecordFile }[] }
  if (
    pack?.format !== 'tensor-space.catalog/1' ||
    !Array.isArray(pack.entries) ||
    !pack.entries.length ||
    pack.entries.length > 128
  )
    throw Error('Use 1 to 128 records.')
  const ids = new Set()
  return pack.entries.map(({ id, record }) => {
    if (
      typeof id !== 'string' ||
      !id.trim() ||
      id.length > 160 ||
      /[\u0000-\u001f]/.test(id) ||
      ids.has(id)
    )
      throw Error('Use distinct file names.')
    ids.add(id)
    return { id, record, summary: [id, ...describe(record)].join(' · ') }
  })
}
