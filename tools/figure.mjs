import { existsSync, writeFileSync } from 'node:fs'
import { figure } from '../src/publication/figure.ts'
export function exportFigure(raw, args) {
  const replay = raw?.format === 'tensor-space.figure/1'
  const options = replay ? { ...raw.options } : {}
  let prefix,
    format,
    force = false
  while (args.length) {
    const key = args.shift()
    if (key === '--force') {
      force = true
      continue
    }
    const value = args.shift()
    if (!value) throw Error('Missing value for ' + key)
    if (key === '--out') prefix = value
    else if (key === '--format') format = value
    else if (key === '--probe')
      options.probe = value.split(',').map((v) => (v.trim() ? Number(v) : NaN))
    else if (key === '--yaw' || key === '--pitch') options[key.slice(2)] = Number(value)
    else if (key === '--number') options.number = Number(value)
    else if (['--style', '--title', '--node', '--view', '--link', '--caption'].includes(key))
      options[key.slice(2)] = value
    else throw Error('Unknown figure flag ' + key)
  }
  const bundle = figure(replay ? raw.input : raw, options)
  const types = ['svg', 'pdf', 'tex', 'json']
  if (format && !types.includes(format)) throw Error('Use svg, pdf, tex or json.')
  if (!prefix) {
    process.stdout.write(Buffer.from(bundle[format || 'svg']))
    return
  }
  const files = (format ? [format] : types).map((ext) => [prefix + '.' + ext, bundle[ext]])
  if (!force && files.some(([name]) => existsSync(name)))
    throw Error('Output exists. Choose a new prefix or --force.')
  for (const [name, data] of files) writeFileSync(name, data, { flag: force ? 'w' : 'wx' })
  console.log(
    JSON.stringify({ files: files.map(([name]) => name), evidence: bundle.manifest.evidence }),
  )
}
