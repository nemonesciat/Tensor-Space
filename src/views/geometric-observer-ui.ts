import { lab } from './lab-kit.ts'
import { tag } from './studio-editors.ts'
import { studioFile } from '../project/archive.ts'
import { seamDiagram } from './seam-diagram.ts'
import { geometricObserver, type SeamExperiment } from '../tensorscript/geometric-observer.ts'

function demo(k = 0): SeamExperiment {
  const list = k === 2 ? 'AB BC CD DE' : k === 3 ? 'AB BC CD AD AC' : 'AB BC AC CD DE EF DF'
  return {
    goal: 'detect',
    visible: [],
    seams: list.split(' ').map((edge, i) => ({
      edge,
      sign: edge === 'CD' || (k === 0 && edge === 'AC') || (k === 3 && edge === 'AB') ? -1 : 1,
      cost: k < 2 ? [1, 1, 1, 9, 2, 2, 2][i] : i + 1,
    })),
  }
}
const html = `<div class="geoObserve">
<div class="controls">
<select aria-label="Seam example" data-demo><option>Two loops · obstruction</option><option>Two loops · compatible</option><option>Tree · no loops</option><option>Shared diagonal</option><option disabled>Custom graph</option></select>
<select aria-label="Observer objective" data-goal><option value="detect">Detect obstruction</option><option value="reconstruct">Reconstruct section</option></select>
<button data-hide>Hide all</button><button data-all>Reveal all</button><button data-export>Export JSON</button><button data-import>Import</button><input type="file" accept=".json" data-file hidden>
</div>
<small data-notice role="status"></small>
<div class="geoSplit">
<section>
<h3>01　Inspect a seam</h3>
<small>Start at the gold patch with +1. Each seam preserves or reverses the sign. Click a label to read or hide it. The last number is the price.</small>
<div data-world></div>
<div class="controls"><button data-next></button><button data-worst></button><button data-finish>Finish · best mean</button><button data-back>Undo read</button></div>
<p data-path></p>
<details><summary>Edit seams · reveals the full sample</summary>
<p>Use two alphabetically ordered letters per seam. Enter sign and price. Applying resets all reads.</p>
<textarea data-editor rows="8" aria-label="Edit seam sign and price"></textarea>
<button data-apply>Apply graph</button><small data-error></small>
</details>
</section>
<section>
<h3>02　Evidence</h3>
<strong data-answer></strong><p data-count></p><div data-certificate></div>
<h3>03　Inspection costs</h3>
<div data-spent></div>
<table><thead><tr><th>Objective</th><th>At start</th><th>Remaining</th></tr></thead><tbody data-costs></tbody></table>
<small data-fixed></small>
<p>Mean and worst are separate optima for independent fair signs. Only visible reads are priced.</p>
<details><summary>Cheapest extra evidence · uses hidden signs</summary><p data-best></p></details>
</section></div>
<details><summary>Verify in Sheaves · reveals the full sample</summary>
<p>View every seam equation over the rationals, including hidden signs. This replaces the current Sheaves experiment. Unrun drafts are protected.</p>
<button data-send>Open full descent</button><small data-message></small><pre data-code></pre></details>
</div>`
export function geometricUI(send: (source: string) => void) {
  const { open, q } = lab('geometricLab', 'Geometric Observer · Reconstruction', html, 1090)
  let s = demo()
  const preset = q<HTMLSelectElement>('[data-demo]'),
    goal = q<HTMLSelectElement>('[data-goal]'),
    editor = q<HTMLTextAreaElement>('[data-editor]')
  function read(e: string) {
    s.visible = s.visible.includes(e) ? s.visible.filter((x) => x !== e) : [...s.visible, e]
    render()
  }
  function set(input: SeamExperiment, index = 4) {
    geometricObserver(input)
    s = structuredClone(input)
    preset.selectedIndex = index
    editor.value = s.seams.map((a) => a.edge + ' ' + a.sign + ' ' + a.cost).join('\n')
    q('[data-error]').textContent = ''
    q('[data-notice]').textContent = ''
    render()
  }
  function render() {
    const r = geometricObserver(s)
    goal.value = s.goal
    seamDiagram(q('[data-world]'), s, r, read)
    q('[data-message]').textContent = ''
    const path = q('[data-path]')
    path.replaceChildren()
    for (const { edge, cost, sign } of s.seams) {
      const b = tag(
        'button',
        '',
        edge + ' ' + (s.visible.includes(edge) ? (sign > 0 ? '+1' : '−1') : '?') + ' · ' + cost,
      )
      b.setAttribute('aria-pressed', String(s.visible.includes(edge)))
      b.onclick = () => read(edge)
      path.append(b)
    }
    for (const [key, edge] of [
      ['next', r.remaining.nextMean],
      ['worst', r.remaining.nextWorst],
    ] as const) {
      const b = q('[data-' + key + ']')
      b.textContent = (key === 'next' ? 'Best mean' : 'Best worst') + ' · ' + (edge ?? 'done')
      b.disabled = !edge
      b.onclick = () => {
        if (edge) read(edge)
      }
    }
    q('[data-finish]').disabled = !r.remaining.nextMean
    q('[data-finish]').onclick = () => {
      let edge = r.remaining.nextMean
      while (edge) {
        s.visible.push(edge)
        edge = geometricObserver(s).remaining.nextMean
      }
      render()
    }
    q('[data-back]').disabled = !s.visible.length
    const answer = q('[data-answer]')
    answer.textContent =
      r.status === 'obstructed'
        ? 'Seed cannot extend'
        : r.status === 'unknown'
          ? 'Still undecided'
          : r.section
            ? 'Section reconstructed'
            : 'Extension guaranteed · values still open'
    answer.classList.toggle('blocked', !!r.cycle.length)
    q('[data-count]').textContent =
      r.extensions +
      ' of ' +
      r.compatible +
      ' compatible sign patterns admit a section with ' +
      r.patches[0] +
      ' = +1.'
    const cert = q('[data-certificate]')
    cert.replaceChildren()
    if (r.cycle.length)
      cert.append(
        tag('strong', '', r.cycle.join(' → ')),
        tag(
          'p',
          '',
          'Loop product −1. Transport returns the opposite sign. No nonzero seed on this connected graph can satisfy every seam.',
        ),
      )
    else if (r.section)
      cert.append(tag('strong', '', r.patches.map((p, i) => p + ' = ' + r.section![i]).join(' · ')))
    else if (r.witnesses.length) {
      cert.append(
        tag(
          'small',
          '',
          'Two possible completions agree on all reads. Columns follow the seam order.',
        ),
      )
      cert.append(
        tag(
          'pre',
          '',
          s.seams.map((x) => x.edge).join(' ') +
            '\n' +
            r.witnesses
              .map(
                (w) =>
                  w.signs.map((v) => (v === 1 ? '+1' : '−1')).join(' ') +
                  '\n' +
                  (w.section ? 'Section · ' + w.section.join(', ') : 'Obstructed'),
              )
              .join('\n'),
        ),
      )
    } else
      cert.append(
        tag('p', '', 'Switch to Reconstruct section to locate any missing transport signs.'),
      )
    q('[data-spent]').textContent =
      'Spent ' + r.spent + ' · ' + (s.visible.join(' → ') || 'no reads')
    const table = q<HTMLTableSectionElement>('[data-costs]')
    table.replaceChildren()
    for (const row of [
      [
        'Fixed mask',
        r.fixed.cost,
        r.fixed.edges
          .filter((e) => !s.visible.includes(e))
          .reduce((n, e) => n + s.seams.find((x) => x.edge === e)!.cost, 0),
      ],
      ['Best mean', r.initial.mean, r.remaining.mean],
      ['Best worst', r.initial.worst, r.remaining.worst],
    ]) {
      const tr = table.insertRow()
      for (const x of row) tr.insertCell().textContent = String(x)
    }
    q('[data-fixed]').textContent =
      'Fixed plan · ' +
      (r.fixed.edges.join(', ') || 'no reads') +
      '. Remaining fixed price completes the original mask.'
    q('[data-best]').textContent =
      r.hindsight.cost + ' · ' + (r.hindsight.edges.join(', ') || 'no additional reads')
    q('[data-code]').textContent = r.source
    q('[data-send]').onclick = () => {
      try {
        send(r.source)
      } catch (e) {
        q('[data-message]').textContent = String(e)
      }
    }
  }
  preset.onchange = () => set(demo(preset.selectedIndex), preset.selectedIndex)
  goal.onchange = () => {
    s.goal = goal.value as SeamExperiment['goal']
    render()
  }
  q('[data-back]').onclick = () => {
    s.visible.pop()
    render()
  }
  q('[data-all]').onclick = () => {
    s.visible = s.seams.map((x) => x.edge)
    render()
  }
  q('[data-hide]').onclick = () => {
    s.visible = []
    render()
  }
  q('[data-apply]').onclick = () => {
    try {
      const seams = editor.value
        .trim()
        .split(/\r?\n/)
        .map((line) => {
          const parts = line.trim().split(/\s+/)
          if (parts.length !== 3) throw Error('Use one seam per line, for example AB -1 3.')
          return { edge: parts[0], sign: Number(parts[1]), cost: Number(parts[2]) }
        })
      set({ seams, visible: [], goal: s.goal })
    } catch (e) {
      q('[data-error]').textContent = String(e)
    }
  }
  const file = q<HTMLInputElement>('[data-file]')
  q('[data-import]').onclick = () => file.click()
  file.onchange = async () => {
    try {
      const f = file.files?.[0]
      if (!f) return
      if (f.size > 64000) throw Error('Choose a file smaller than 64 KB.')
      set(JSON.parse(await f.text()))
    } catch (e) {
      q('[data-notice]').textContent = String(e)
    } finally {
      file.value = ''
    }
  }
  q('[data-export]').onclick = () => {
    const a = tag('a')
    a.href = URL.createObjectURL(
      new Blob([JSON.stringify(s, null, 2)], { type: 'application/json' }),
    )
    a.download = 'seams.observer.json'
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 2000)
  }
  studioFile.register(
    'geometricObserver',
    () => s,
    (saved) => {
      geometricObserver(saved)
      return () => set(saved)
    },
    () => demo(),
  )
  set(s, 0)
  return open
}
