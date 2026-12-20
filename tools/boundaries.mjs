import fs from 'node:fs'
import { build } from 'esbuild'
const files = fs
  .readdirSync('src', { recursive: true })
  .filter((x) => x.endsWith('.ts'))
  .map((x) => 'src/' + x.replaceAll('\\', '/'))
const {
  metafile: { inputs },
} = await build({
  entryPoints: files,
  outdir: 'unused',
  bundle: true,
  packages: 'external',
  write: false,
  metafile: true,
})
const ui = /^src\/(views|workshops)\//
const seen = new Set()
function visit(file, path = []) {
  if (path.includes(file)) throw Error('Runtime cycle: ' + path.concat(file).join(' → '))
  if (seen.has(file)) return
  seen.add(file)
  for (const dep of inputs[file].imports) {
    if (dep.external) continue
    if (!ui.test(file) && ui.test(dep.path)) throw Error(file + ' imports UI ' + dep.path)
    visit(dep.path, [...path, file])
  }
}
for (const file of files) {
  visit(file)
  if (
    !ui.test(file) &&
    /\b(window|document|localStorage|navigator)\s*\./.test(fs.readFileSync(file, 'utf8'))
  )
    throw Error('Browser global in ' + file)
}
console.log('Checked runtime imports for ' + files.length + ' modules.')
