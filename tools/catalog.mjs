import fs from 'node:fs'
import { collection } from '../src/library/registry.ts'
import { catalog } from '../src/library/catalog.ts'
const pack = collection()
for (const id of ['jacobi.proof.json', 'brackets.library.json'])
  pack.entries.push({ id, record: JSON.parse(fs.readFileSync('examples/' + id, 'utf8')) })
const entries = catalog(pack)
const path = 'public/atlas.catalog.json',
  data = JSON.stringify(pack, null, 2) + '\n'
if (process.argv.includes('--check')) {
  if (fs.readFileSync(path, 'utf8').replaceAll('\r\n', '\n') !== data)
    throw Error('Regenerate the public catalog with npm run catalog.')
} else fs.writeFileSync(path, data)
console.log('Checked ' + entries.length + ' catalog records.')
