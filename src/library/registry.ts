import { experiments } from '../motion/experiments.ts'
import { track } from '../motion/track.ts'
import { programs, runProgram } from '../schematic/schematic.ts'
import { scripts, prove } from '../proofs/statements.ts'
import { atlas } from './atlas.ts'
export function notebook(source: string) {
  if (typeof source !== 'string') throw Error('Expected lemma source.')
  prove(source)
  return { format: 'tensor-space.lemmas/1', source }
}
export function collection() {
  const entries = [
    ...Object.entries(programs).map(([id, source]) => ({
      id: id + '.schematic.json',
      record: {
        format: 'tensor-space.schematic/1',
        source,
        t: 0.5,
        layout: {},
        ...(Object.hasOwn(experiments, id)
          ? {
              t: experiments[id as keyof typeof experiments].keys[0],
              timeline: track(experiments[id as keyof typeof experiments]),
            }
          : {}),
      },
    })),
    ...Object.entries(scripts).map(([name, source]) => ({
      id: name + '.lemmas.json',
      record: notebook(source),
    })),
  ]
  return { format: 'tensor-space.catalog/1', entries }
}
export function describeSource(source: string, lemma: boolean, t = 0.5) {
  if (lemma)
    return prove(source).results.map((r) => ({
      key: r.name,
      kind: r.conditions.length ? 'Conditional' : 'Symbolic',
      deps: r.uses.filter((x) => !x.startsWith('assumption')),
      detail: r.conditions.length
        ? 'Assumes ' + r.conditions.join(' and ')
        : 'Checked by ordered expansion',
    }))
  return runProgram(source, t).map((n) => ({
    key: n.name,
    kind: n.kind,
    deps: n.deps,
    detail: n.body,
  }))
}
export function title(id: string) {
  const x = atlas.find((a) => id === a.id + '.schematic.json')
  return x ? x.area + ' · ' + x.name : id.replace(/\.(schematic|lemmas)\.json$/, '')
}
