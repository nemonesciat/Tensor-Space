// Vendoring keeps the release HTML usable without a network connection.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
const target = 'src/tensorscript/'
const manifest = target + 'upstream.json'
const files = [
  'core.ts',
  'language/wire.ts',
  'language/domains.ts',
  'language/local.ts',
  'lean-components.ts',
  'proofs/bounds.ts',
  'proofs/examples.ts',
  'bridge.ts',
  'lean.ts',
  'lean-named.ts',
  'language/types.ts',
  'language/indices.ts',
  'language/parser.ts',
  'language/catalog.ts',
  'language/imports.ts',
  'language/functions.ts',
  'language/syntax.ts',
  'language/runtime.ts',
]
const normalize = (s) => s.replaceAll('\r\n', '\n')
const digest = (s) => createHash('sha256').update(normalize(s)).digest('hex')
const [action, root] = process.argv.slice(2)
if (action === '--update' && root) {
  const git = (...args) => execFileSync('git', ['-C', root, ...args], { encoding: 'utf8' })
  if (git('status', '--porcelain').trim()) throw Error('Start with a clean TensorScript checkout.')
  const commit = git('rev-parse', 'HEAD').trim()
  if (
    !/^https:\/\/github.com\/nemonesciat\/TensorScript(?:\.git)?$/i.test(
      git('remote', 'get-url', 'origin').trim(),
    )
  )
    throw Error('Unexpected upstream.')
  mkdirSync(target + 'proofs', { recursive: true })
  mkdirSync(target + 'language', { recursive: true })
  const hashes = {}
  for (const file of files) {
    const source = normalize(git('show', commit + ':src/' + file))
    hashes[file] = digest(source)
    writeFileSync(target + file, source)
  }
  writeFileSync(manifest, JSON.stringify({ commit, hashes }, null, 2) + '\n')
}
const pin = JSON.parse(readFileSync(manifest, 'utf8'))
for (const file of files) {
  if (pin.hashes[file] !== digest(readFileSync(target + file, 'utf8')))
    throw Error(file + ' differs from the pinned TensorScript source.')
}
console.log('TensorScript pin ' + pin.commit)
