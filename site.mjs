import { publish } from './tools/pages/experiments.mjs'
import fs from 'node:fs'
import { lessons } from './src/library/lessons.ts'

// Stage only public artifacts. The source index.html is a build template.
const out = new URL('./site/', import.meta.url)
fs.mkdirSync(out, { recursive: true })
fs.copyFileSync(new URL('./Tensor Space.html', import.meta.url), new URL('index.html', out))
fs.copyFileSync(new URL('index.html', out), new URL('manifold-051.html', out))
fs.copyFileSync(new URL('index.html', out), new URL('sculpt-052.html', out))
fs.copyFileSync(new URL('index.html', out), new URL('direction-053.html', out))
fs.copyFileSync(new URL('index.html', out), new URL('calculus-054.html', out))
fs.copyFileSync(new URL('index.html', out), new URL('sheets-055.html', out))
fs.copyFileSync(new URL('index.html', out), new URL('studio-056.html', out))
fs.copyFileSync(new URL('index.html', out), new URL('project-057.html', out))
fs.copyFileSync(new URL('index.html', out), new URL('tools-058.html', out))
fs.copyFileSync(new URL('index.html', out), new URL('stokes-059.html', out))
fs.copyFileSync(new URL('index.html', out), new URL('film-060.html', out))
fs.copyFileSync(new URL('index.html', out), new URL('seams-061.html', out))
fs.copyFileSync(new URL('index.html', out), new URL('loops-062.html', out))
fs.copyFileSync(new URL('index.html', out), new URL('paths-063.html', out))
fs.copyFileSync(new URL('index.html', out), new URL('atlas-064.html', out))
fs.copyFileSync(new URL('index.html', out), new URL('sculptor-065.html', out))
fs.copyFileSync(new URL('index.html', out), new URL('diagrams-066.html', out))
fs.copyFileSync(new URL('index.html', out), new URL('ribbon-067.html', out))
fs.copyFileSync(new URL('index.html', out), new URL('atlas-network-068.html', out))
fs.copyFileSync(new URL('index.html', out), new URL('living-069.html', out))
fs.copyFileSync(new URL('index.html', out), new URL('dynamic-070.html', out))
fs.copyFileSync(new URL('index.html', out), new URL('repair-070.html', out))
fs.copyFileSync(new URL('index.html', out), new URL('shared-071.html', out))
fs.copyFileSync(new URL('index.html', out), new URL('board-072.html', out))
fs.copyFileSync(new URL('index.html', out), new URL('world-096.html', out))
fs.copyFileSync(new URL('index.html', out), new URL('wires-097.html', out))
fs.copyFileSync(new URL('index.html', out), new URL('find-098.html', out))
fs.copyFileSync(new URL('index.html', out), new URL('identity-099.html', out))
fs.copyFileSync(new URL('index.html', out), new URL('actions-100.html', out))
fs.copyFileSync(new URL('index.html', out), new URL('phase-101.html', out))
fs.copyFileSync(new URL('index.html', out), new URL('proof-103.html', out))
fs.copyFileSync(new URL('index.html', out), new URL('qed-104.html', out))
fs.copyFileSync(new URL('index.html', out), new URL('cohomology-105.html', out))
fs.copyFileSync(new URL('index.html', out), new URL('arithmetic-106.html', out))
fs.copyFileSync(new URL('index.html', out), new URL('sections-107.html', out))
fs.copyFileSync(new URL('index.html', out), new URL('covers-108.html', out))
fs.copyFileSync(new URL('index.html', out), new URL('descent-109.html', out))
fs.copyFileSync(new URL('index.html', out), new URL('displays-110.html', out))
fs.copyFileSync(new URL('index.html', out), new URL('geometry-observer-114.html', out))
fs.copyFileSync(new URL('index.html', out), new URL('instrument-113.html', out))
fs.copyFileSync(new URL('index.html', out), new URL('observe-112.html', out))
fs.copyFileSync(new URL('index.html', out), new URL('linked-111.html', out))
fs.copyFileSync(new URL('index.html', out), new URL('translator-102.html', out))
fs.copyFileSync(new URL('index.html', out), new URL('workshop-095.html', out))
fs.copyFileSync(new URL('index.html', out), new URL('studio-094.html', out))
fs.copyFileSync(new URL('index.html', out), new URL('shared-093.html', out))
fs.copyFileSync(new URL('index.html', out), new URL('gluing-092.html', out))
fs.copyFileSync(new URL('index.html', out), new URL('atlas-091.html', out))
fs.copyFileSync(new URL('index.html', out), new URL('geodesic-090.html', out))
fs.copyFileSync(new URL('index.html', out), new URL('covariant-089.html', out))
fs.copyFileSync(new URL('index.html', out), new URL('inspector-088.html', out))
fs.copyFileSync(new URL('index.html', out), new URL('intersections-087.html', out))
fs.copyFileSync(new URL('index.html', out), new URL('topology-086.html', out))
fs.copyFileSync(new URL('index.html', out), new URL('spacetime-085.html', out))
fs.copyFileSync(new URL('index.html', out), new URL('metric-084.html', out))
fs.copyFileSync(new URL('index.html', out), new URL('connection-083.html', out))
fs.copyFileSync(new URL('index.html', out), new URL('bianchi-082.html', out))
fs.copyFileSync(new URL('index.html', out), new URL('algebra-081.html', out))
fs.copyFileSync(new URL('index.html', out), new URL('discover-080.html', out))
fs.copyFileSync(new URL('index.html', out), new URL('notebook-079.html', out))
fs.copyFileSync(new URL('index.html', out), new URL('loops-078.html', out))
fs.copyFileSync(new URL('index.html', out), new URL('live-077.html', out))
fs.copyFileSync(new URL('index.html', out), new URL('proof-076.html', out))
fs.copyFileSync(new URL('index.html', out), new URL('surgery-075.html', out))
fs.copyFileSync(new URL('index.html', out), new URL('flow-074.html', out))
fs.copyFileSync(new URL('index.html', out), new URL('solid-073.html', out))
const escape = (s) => s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
const groups = [...new Set(lessons.map((l) => l.group))]
if (
  lessons.some((l) => !/^[A-Za-z0-9_-]+$/.test(l.id)) ||
  new Set(lessons.map((l) => l.id)).size !== lessons.length
)
  throw Error('Invalid lesson links')
const sections = groups
  .map(
    (group, i) =>
      '<section id="g' +
      i +
      '"><h2>' +
      escape(group) +
      '</h2><div>' +
      lessons
        .filter((l) => l.group === group)
        .map(
          (l) =>
            '<a href="app.html#' +
            l.id +
            '"><b>' +
            escape(l.name) +
            '</b><span>' +
            escape(l.question) +
            '</span><code>#' +
            l.id +
            '</code></a>',
        )
        .join('') +
      '</div></section>',
  )
  .join('')
const nav = groups.map((title, i) => '<a href="#g' + i + '">' + escape(title) + '</a>').join('')
const page = `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Tensor Space · Experiments</title>
<style>
body{background:#080d16;color:#f2f6ff;font:16px/1.5 system-ui;max-width:1080px;margin:auto;padding:5vh 5vw}
h1{font-size:clamp(28px,5vw,56px);margin:0}h2{margin:2em 0 .5em}
a,code{color:#83e9d2}p,span{color:#bfcedf}
nav,div{display:flex;flex-wrap:wrap;gap:12px}
div{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,290px),1fr))}
div a{display:grid;grid-template-rows:auto 1fr auto;gap:8px;padding:18px;text-decoration:none;background:#101b2a;border:1px solid #2a4057;border-radius:12px}
div a:hover,div a:focus-visible{border-color:#83e9d2;background:#132a31}b{color:white;font-size:18px}
</style>
<a href="index.html">Tensor Space ↗</a>
<h1>Choose an experiment</h1>
<p>${lessons.length} guided examples. Each link opens the starting state of a lesson. Edits stay in the workspace.</p>
<nav>${nav}</nav><main>${sections}</main></html>`
fs.writeFileSync(new URL('lessons.html', out), page)
console.log(
  'Staged site/index.html and site/lessons.html with ' + lessons.length + ' lesson links.',
)

fs.copyFileSync(
  new URL('./public/atlas.catalog.json', import.meta.url),
  new URL('atlas.catalog.json', out),
)

fs.copyFileSync(new URL('./LICENSE', import.meta.url), new URL('LICENSE.txt', out))

publish(lessons)
await import('./tools/pages/check.mjs')
