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
    .replace('<!--model-->', () => fs.readFileSync('model.html', 'utf8'))
    .replace('<!--walk-->', () => fs.readFileSync('walk.html', 'utf8'))
    .replace('<!--bench-->', () => fs.readFileSync('bench.html', 'utf8'))
    .replace('<!--probe-->', () => fs.readFileSync('probe.html', 'utf8'))
    .replace('/*bench*/', () => fs.readFileSync('bench.css', 'utf8'))
    .replace('<!--library-->', () => fs.readFileSync('library.html', 'utf8'))
    .replace('/*library*/', () => fs.readFileSync('library.css', 'utf8'))
    .replace('/*desk*/', () => fs.readFileSync('desk.css', 'utf8'))
    .replace('<!--desk-->', () => fs.readFileSync('desk.html', 'utf8'))
    .replace(
      '<script>/*app*/',
      () =>
        '<template id="notices"><pre>' +
        fs.readFileSync('THIRD-PARTY.md', 'utf8').replaceAll('&', '&amp;').replaceAll('<', '&lt;') +
        '</pre></template><script>/*app*/',
    )
    .replace('/*fonts*/', () => css)
    .replace('/*app*/', () => js.replace(/<\/script/gi, '<\\/script')),
)
