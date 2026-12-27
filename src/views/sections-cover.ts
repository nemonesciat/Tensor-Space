import { lab } from './lab-kit.ts'
import { covers, coversLean } from '../tensorscript/c1/covers.ts'
import { coverExamples } from '../tensorscript/c1/cover-examples.ts'

function draw(cells: string[][], parents?: Record<string, string>, highlight = '') {
  const nodes = cells[0]
  const positions = new Map(
    nodes.map((v, i) => {
      const angle = (i * 2 * Math.PI) / nodes.length - Math.PI / 2
      return [v, [180 + 128 * Math.cos(angle), 132 + 94 * Math.sin(angle)]]
    }),
  )
  const points = (s: string) => [...s].map((v) => positions.get(v)!.join(',')).join(' ')
  return `<svg viewBox="0 0 360 272" role="img" aria-label="Nerve of ${nodes.join(', ')}">
${(cells[2] ?? []).map((s) => `<polygon points="${points(s)}" fill="${s === highlight ? '#ffb45d' : '#45c9bc'}" opacity=".28"><title>Triple ${s}</title></polygon>`).join('')}
${(cells[1] ?? []).map((s) => `<polyline points="${points(s)}" stroke="${s === highlight ? '#ffb45d' : '#67c7e7'}" stroke-width="${s === highlight ? 5 : 2}"><title>${s}</title></polyline>`).join('')}
${nodes
  .map((v) => {
    const [x, y] = positions.get(v)!
    return `<g transform="translate(${x} ${y})" text-anchor="middle"><circle r="15" fill="#122f42" stroke="#7debd5"/><text y="5" fill="white">${v}</text>${parents ? `<text y="31" fill="#ffcc86">↦ ${parents[v]}</text>` : ''}</g>`
  })
  .join('')}
</svg><small>Triples · ${cells[2]?.join(' ') || 'none'} &nbsp; Quadruples · ${cells[3]?.join(' ') || 'none'}</small>`
}
const html = `<style>
#coverLab .experiment{container-type:inline-size;overflow-wrap:anywhere}
#coverLab [hidden]{display:none!important}
#coverLab .duo{display:grid;grid-template-columns:1fr 1fr;gap:12px}
#coverLab article,#coverLab [data-finding]{min-width:0;padding:14px;border-radius:10px;background:#0a1726;border:1px solid #29445e}
#coverLab svg{display:block;width:100%;max-height:268px}
#coverLab [data-finding]{border-left:4px solid #66deca;line-height:1.6}
#coverLab [data-finding].bad{border-left-color:#ffb45d}
#coverLab [data-error],#coverLab .bad b{color:#ffbd73}
#coverLab textarea{width:100%;box-sizing:border-box;font:14px monospace}
#coverLab [data-fields] input{width:72px;background:#0d2133;border:1px solid #47637e;color:white;padding:6px}
#coverLab [data-fields] label{display:inline-flex;align-items:center;gap:6px}
#coverLab table{width:100%;text-align:center;border-collapse:collapse}
#coverLab td,#coverLab th{padding:6px;border-bottom:1px solid #243b54}
#coverLab tr.selected{background:#154044}
@container(max-width:620px){#coverLab .duo{grid-template-columns:1fr}}
</style>
<div class="controls"><select data-ex aria-label="Refinement example">${coverExamples.map((e, i) => `<option value="${i}">${e.title}</option>`).join('')}<option value="" disabled>Custom</option></select><button data-reset>Reset</button><button data-fill></button><button data-repair>Try exact data</button><button data-c1>Fine complex ↗</button></div>
<div data-error role="alert"></div>
<div class="duo"><article><strong>01 &nbsp; Coarse cover</strong><div data-a></div></article>
<article><strong>02 &nbsp; Fine cover · ↦ parent</strong><div data-b></div></article></div>
<small data-question></small>
<div class="controls" data-fields></div>
<div data-finding role="status"></div>
<div class="duo"><article><strong>Refinement · rational cohomology</strong><table><thead><tr><th>Degree</th><th>Coarse</th><th>Fine</th><th>Rank</th><th>Lost</th><th>New</th></tr></thead><tbody data-table></tbody></table><p data-summary></p><details><summary>Pullback and witnesses</summary><pre data-maps></pre></details></article>
<article><strong>TensorScript · finite nerve</strong><p>AB AC BC gives a loop. ABC also fills it. Each fine patch needs one coarse parent.</p><textarea rows="6" data-code spellcheck="false" aria-label="Cover source"></textarea><div class="controls"><button data-run>Run</button><button data-revert>Revert</button><button data-json>Report JSON</button><button data-lean>Lean witness</button></div></article></div>`

export function coverUI(toC1: (s: string, k: number) => void) {
  const { root, q, open } = lab('coverLab', 'Cover refinement · higher gluing', html, 1000)
  const el = (k: string) => q('[data-' + k + ']')
  let source = '',
    preset = 0,
    r: ReturnType<typeof covers>
  const matrix = (m: string[][]) => m.map((row) => '[ ' + row.join('  ') + ' ]').join('\n') || '∅'
  function run(s: string) {
    const next = covers(s)
    source = s
    r = next
    const { fine, coarse, degree: k, probe: p, comparison } = r
    el('code').value = source
    el('ex').value = String(coverExamples.findIndex((x) => x.source === s)).replace('-1', '')
    el('a').innerHTML = draw(coarse)
    el('b').innerHTML = draw(fine, r.parents)
    el('question').textContent =
      'Can these values come from ' +
      (k === 1 ? 'patches' : k === 2 ? 'pairs' : 'triples') +
      '? Edit a value and press Enter or leave the field.'
    el('fields').innerHTML = fine[k]
      .map((cell, i) => `<label>${cell}<input data-cell="${cell}" value="${p.vector[i]}"></label>`)
      .join('')
    const full = fine[0].join('')
    el('fill').hidden =
      k >= 3 ||
      fine[0].length !== k + 2 ||
      fine[k].length !== k + 2 ||
      !coarse.some((c) => c.includes([...new Set(Object.values(r.parents))].sort().join('')))
    el('fill').textContent = (fine[k + 1] ? 'Remove ' : 'Fill ') + full
    const ok = p.status === 'boundary'
    el('finding').classList.toggle('bad', !ok)
    const finding = r.defect.length
      ? 'Local inconsistency'
      : ok
        ? 'Reconstructed'
        : 'Global obstruction'
    const detail = r.defect.length
      ? 'Alternating sum on ' +
        r.defect.map((x) => x.cell + ' = ' + x.value).join(', ') +
        '. These data do not define a class.'
      : 'primitive' in p && ok
        ? 'One solution on ' +
          fine[k - 1].join(', ') +
          ' is [' +
          p.primitive.join(', ') +
          ']. Adding any cocycle of degree ' +
          (k - 1) +
          ' gives another solution.'
        : 'detector' in p
          ? 'All overlap tests pass. The row [' +
            p.detector!.join(', ') +
            '] kills every boundary but pairs with these data to give ' +
            p.pairing +
            '. ' +
            (r.pairings?.some((x) => x !== '0')
              ? 'This class has no coarse preimage.'
              : 'This class lifts from the coarse cover.')
          : ''
    el('finding').innerHTML = '<b>' + finding + '</b> · ' + detail
    if (r.defect.length || ('detector' in p && p.detector)) {
      const weights = r.defect.length
        ? fine[k].map((cell) => {
            const s = r.defect[0].cell
            const j = [...s].findIndex((_, i) => s.slice(0, i) + s.slice(i + 1) === cell)
            return j < 0 ? '0' : String((-1) ** j)
          })
        : 'detector' in p
          ? p.detector!
          : []
      const line = document.createElement('pre')
      line.textContent =
        weights
          .map((w, i) => (w === '0' ? '' : '(' + w + ')·' + fine[k][i]))
          .filter(Boolean)
          .join(' + ') +
        ' = ' +
        (r.defect[0]?.value ?? ('pairing' in p ? p.pairing : ''))
      el('finding').append(line)
    }
    el('table').innerHTML = comparison
      .map(
        (c) =>
          `<tr class="${c.degree === k ? 'selected' : ''}"><td>H${c.degree}</td><td>${c.coarse}</td><td>${c.fine}</td><td>${c.rank}</td><td>${c.lost.length}</td><td>${c.detectors.length}</td></tr>`,
      )
      .join('')
    el('summary').textContent =
      (comparison.every((c) => !c.lost.length && !c.detectors.length)
        ? 'All induced maps are isomorphisms.'
        : 'Lost counts coarse classes sent to zero. New counts independent fine classes outside the image.') +
      ' This compares finite nerves only.'
    el('maps').textContent = comparison
      .map(
        (c) =>
          'Degree ' +
          c.degree +
          ' · pullback\n' +
          matrix(c.map) +
          '\nInduced\n' +
          matrix(c.induced) +
          '\nLost basis\n' +
          matrix(c.lost) +
          '\nImage annihilator\n' +
          matrix(c.detectors),
      )
      .join('\n\n')
  }

  function attempt(fn: () => void, draft = false) {
    try {
      el('error').textContent = ''
      if (!draft && el('code').value !== source)
        throw Error('Run or revert the source draft first.')
      fn()
    } catch (e) {
      el('error').textContent = String(e)
      el('ex').value = String(coverExamples.findIndex((x) => x.source === source)).replace('-1', '')
      root
        .querySelectorAll<HTMLInputElement>('[data-cell]')
        .forEach((box, i) => (box.value = r.probe.vector[i]))
    }
  }
  function data(v: string[]) {
    run(source.replace(/^[ \t]*data = .*$/m, () => 'data = ' + v.join(',')))
  }
  el('fields').onchange = () =>
    attempt(() =>
      data(Array.from(root.querySelectorAll<HTMLInputElement>('[data-cell]'), (x) => x.value)),
    )
  el('fields').onkeydown = (e) => {
    if (e.key === 'Enter') (e.target as HTMLInputElement).blur()
  }
  el('fields').addEventListener('focusin', (e) => {
    el('b').innerHTML = draw(r.fine, r.parents, (e.target as HTMLInputElement).dataset.cell)
  })
  el('ex').onchange = () =>
    attempt(() => {
      preset = +el('ex').value
      run(coverExamples[preset].source)
    })
  el('fill').onclick = () =>
    attempt(() => {
      const { fine, degree: k } = r
      run(
        source.replace(
          /^[ \t]*fine = .*$/m,
          'fine = ' + (fine[k + 1] ? fine[k].join(' ') : fine[0].join('')),
        ),
      )
    })
  el('repair').onclick = () =>
    attempt(() => {
      const { fine, degree: k } = r
      const first = fine[k][0].slice(1)
      data(
        fine[k].map((s) => {
          const j = [...s].findIndex((_, i) => s.slice(0, i) + s.slice(i + 1) === first)
          return j < 0 ? '0' : String((-1) ** j)
        }),
      )
    })
  el('reset').onclick = () => attempt(() => run(coverExamples[preset].source))
  el('run').onclick = () => attempt(() => run(el('code').value), true)
  el('revert').onclick = () => attempt(() => run(source), true)
  el('c1').onclick = () => attempt(() => toC1(r.fineSource, r.degree))
  for (const ext of ['json', 'lean'])
    el(ext).onclick = () =>
      attempt(() => {
        const a = document.createElement('a')
        a.href = URL.createObjectURL(
          new Blob(
            [ext === 'json' ? JSON.stringify({ source, ...r }, null, 2) : coversLean(source)],
            { type: 'text/plain' },
          ),
        )
        a.download = 'Refinement.' + ext
        a.click()
        setTimeout(() => URL.revokeObjectURL(a.href), 1000)
      })
  run(coverExamples[0].source)
  return open
}
