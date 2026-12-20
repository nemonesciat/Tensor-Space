import fs from 'node:fs'
import { execFileSync } from 'node:child_process'
import { leanSource } from '../src/proofs/lean-export.ts'
import { scripts } from '../src/proofs/statements.ts'
const arg = process.argv[2],
  check = arg === '--check'
const read = (file) => fs.readFileSync(file, 'utf8').replaceAll('\r\n', '\n')
const examples = Object.entries(scripts).map(([title, source], i) => ({
  title,
  source,
  file: 'formal/Notebook' + (i + 1) + '.lean',
  code: leanSource(source),
}))
if (check) {
  const prior = JSON.parse(read('formal/checked.json'))
  if (
    prior.examples.length !== examples.length ||
    examples.some(
      ({ file, code, source }, i) =>
        read(file) !== code ||
        prior.examples[i].code !== code ||
        prior.examples[i].source !== source,
    ) ||
    prior.arithmetic !== read('formal/Arithmetic.lean')
  )
    throw Error('Stale Lean report. Run npm run lean.')
} else {
  const lean = process.env.LEAN_BIN || 'lean'
  const run = (args) =>
    execFileSync(lean, args, { encoding: 'utf8', timeout: 90000, windowsHide: true })
      .trim()
      .replaceAll('\r\n', '\n')
  const version = run(['--version'])
  console.log(version)
  function verify(file) {
    const output = run([file])
    if (/sorryAx|declaration uses .sorry.|error:/i.test(output)) throw Error('Incomplete proof.')
    console.log(output)
    return output
  }
  if (arg) {
    const input = JSON.parse(read(arg))
    if (input.format !== 'tensor-space.lemmas/1' || typeof input.source !== 'string')
      throw Error('Expected a saved notebook.')
    const file = 'node_modules/TensorSpaceCandidate.lean'
    fs.writeFileSync(file, leanSource(input.source))
    verify(file)
  } else {
    const arithmetic = read('formal/Arithmetic.lean')
    const report = { version, arithmetic, output: verify('formal/Arithmetic.lean'), examples }
    for (const e of examples) {
      fs.writeFileSync(e.file, e.code)
      e.output = verify(e.file)
    }
    fs.writeFileSync('formal/checked.json', JSON.stringify(report, null, 2) + '\n')
  }
}
