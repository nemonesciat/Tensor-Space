import { build } from 'esbuild'
import fs from 'node:fs'
let options = { bundle: true, write: false, minify: true }
let js = (await build({ ...options, entryPoints: ['main.ts'] })).outputFiles[0].text
let css = fs
  .readFileSync('node_modules/katex/dist/katex.min.css', 'utf8')
  .replace(
    /url\((fonts\/[^)]+\.woff2)\) format\("woff2"\)[^;}]*/g,
    (_, file) =>
      'url(data:font/woff2;base64,' +
      fs.readFileSync('node_modules/katex/dist/' + file).toString('base64') +
      ') format("woff2")',
  )
fs.writeFileSync(
  'Tensor Space.html',
  fs
    .readFileSync('index.html', 'utf8')
    .replace('<!--lab-->', () => fs.readFileSync('lab.html', 'utf8'))
    .replace('/*lab*/', () => fs.readFileSync('lab.css', 'utf8'))
    .replace('<!--curve-->', () => fs.readFileSync('curve.html', 'utf8'))
    .replace('/*curve*/', () => fs.readFileSync('curve.css', 'utf8'))
    .replace('/*fonts*/', () => css)
    .replace('/*app*/', () => js.replace(/<\/script/gi, '<\\/script')),
)
