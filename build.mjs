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
    .replace('<!--lab-->', () => fs.readFileSync('src/views/lab.html', 'utf8'))
    .replace('/*lab*/', () => fs.readFileSync('src/views/lab.css', 'utf8'))
    .replace('<!--curve-->', () => fs.readFileSync('src/views/curve.html', 'utf8'))
    .replace('/*curve*/', () => fs.readFileSync('src/views/curve.css', 'utf8'))
    .replace('<!--model-->', () => fs.readFileSync('src/views/model.html', 'utf8'))
    .replace('<!--walk-->', () => fs.readFileSync('src/views/walk.html', 'utf8'))
    .replace('<!--bench-->', () => fs.readFileSync('src/views/bench.html', 'utf8'))
    .replace('<!--probe-->', () => fs.readFileSync('src/views/probe.html', 'utf8'))
    .replace('/*bench*/', () =>
      ['bench', 'tsr-fields', 'dissect', 'history', 'spectrum', 'manifold', 'studio','workshop','world']
        .map((name) => fs.readFileSync('src/views/' + name + '.css', 'utf8'))
        .join('\n'),
    )
    .replace('<!--library-->', () => fs.readFileSync('src/views/library.html', 'utf8'))
    .replace('/*library*/', () => fs.readFileSync('src/views/library.css', 'utf8'))
    .replace('/*desk*/', () => fs.readFileSync('src/views/desk.css', 'utf8'))
    .replace('<!--desk-->', () => fs.readFileSync('src/views/desk.html', 'utf8'))
    .replace(
      '<script>/*app*/',
      () =>
        '<template id="notices"><pre>' +
        (fs.readFileSync('LICENSE', 'utf8') + '\n' + fs.readFileSync('THIRD-PARTY.md', 'utf8'))
          .replaceAll('&', '&amp;')
          .replaceAll('<', '&lt;') +
        '</pre></template><script>/*app*/',
    )
    .replace('/*fonts*/', () => css)
    .replace('/*app*/', () => js.replace(/<\/script/gi, '<\\/script')),
)
