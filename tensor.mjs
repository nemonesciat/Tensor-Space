import { frames, csv, sample } from './src/motion/track.ts'
import { transcribe } from './src/schematic/notation.ts'
import { exportFigure } from './tools/figure.mjs'
import { readFileSync, statSync } from 'node:fs'
import { basename } from 'node:path'
import { project, runProgram } from './src/schematic/schematic.ts'
import { importLibrary } from './src/schematic/compounds.ts'
import { catalog, verdict } from './src/library/catalog.ts'
import { readProof } from './src/proofs/timeline.ts'

const [cmd, file, ...args] = process.argv.slice(2)
const help = `Tensor Space · offline tools
  transcribe EQUATIONS.txt   create an editable project with sample inputs
  figure INPUT.json [--out PREFIX] [--format svg|pdf|tex|json] [--node NAME] [--style mono|color]
  sweep PROJECT.json      evaluate timeline pins as CSV
  run PROJECT.json [t]   evaluate a schematic or proof
  check PROOF.json       check every recorded branch
  pack FILE...           write a portable catalog to stdout
  list CATALOG [query]   search names, claims and definitions
  get CATALOG ID         write one original record to stdout
  use PROGRAM.txt LIBRARY.json...  build a schematic with imported compounds`
function read(path) {
  if (!path || statSync(path).size > 5000000) throw Error('Expected a local file up to 5 MB.')
  return readFileSync(path, 'utf8').replace(/^\uFEFF/, '')
}
const json = (path) => JSON.parse(read(path))
const print = (data) => console.log(JSON.stringify(data, null, 2))
try {
  if (cmd === 'sweep') {
    const { timeline, source } = project(json(file))
    if (!timeline) throw Error('Save a project with a timeline first.')
    const rows = frames(timeline.keys).map((t) =>
      sample(t, timeline.pins, (t) => runProgram(source, t)),
    )
    console.log(csv(rows, timeline.pins))
    if (rows.some((r) => r.error)) process.exitCode = 2
  } else if (cmd === 'transcribe') {
    const { scene, samples } = transcribe(read(file))
    console.error('Sample inputs: ' + samples.join(', '))
    print(scene)
  } else if (cmd === 'figure') exportFigure(json(file), args)
  else if (cmd === 'run') {
    const data = json(file)
    const scene = data.format === 'tensor-space.proof/1' ? readProof(data).scene : project(data)
    const t = args.length ? Number(args[0]) : scene.t
    print(
      runProgram(scene.source, t).map(({ name, kind, value, axes }) => ({
        name,
        kind,
        value,
        axes,
      })),
    )
  } else if (cmd === 'check') {
    const result = verdict(json(file))
    print(result)
    if (!result.branches.some((b) => b.established)) process.exitCode = 2
  } else if (cmd === 'pack') {
    const entries = [file, ...args].map((path) => ({ id: basename(path), record: json(path) }))
    const data = { format: 'tensor-space.catalog/1', entries }
    catalog(data)
    const encoded = JSON.stringify(data)
    if (Buffer.byteLength(encoded) > 4999990) throw Error('Catalog exceeds 5 MB.')
    console.log(encoded)
  } else if (cmd === 'list' || cmd === 'get') {
    const entries = catalog(json(file))
    if (cmd === 'list') {
      for (const entry of entries)
        if (entry.summary.toLowerCase().includes(args.join(' ').toLowerCase()))
          console.log(entry.summary)
    } else {
      const entry = entries.find((e) => e.id === args[0])
      if (!entry) throw Error('Unknown catalog ID.')
      print(entry.record)
    }
  } else if (cmd === 'use') {
    const source = args.reduce((src, path) => importLibrary(src, 0.5, json(path)), read(file))
    print(project({ format: 'tensor-space.schematic/1', source, t: 0.5, layout: {} }))
  } else {
    console.log(help)
    if (cmd && cmd !== 'help') process.exitCode = 1
  }
} catch (e) {
  console.error(e.message)
  process.exitCode = 1
}
