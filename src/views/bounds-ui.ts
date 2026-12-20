import { analyze, conditionalLean } from '../tensorscript/proofs/bounds.ts'
import { maps } from '../tensorscript/proofs/examples.ts'
import { lab } from './lab-kit.ts'

export function boundsUI() {
  const { q } = lab(
    'boundsLab',
    'Proof maps',
    `
 <div class="controls"><select aria-label="Proof example"></select><button class="reset">Reset</button></div>
 <small>Which assumptions carry the conclusion? Disable a premise to test it. All domain statements below are assumptions.</small>
 <div class="measures"></div>
 <strong>Premises</strong><div class="given"></div>
 <section aria-live="polite"><h3></h3><div class="routes"></div></section>
 <details><summary>Edit TensorScript bounds</summary>
 <textarea rows="11" spellcheck="false" aria-label="Bounds source" wrap="off"></textarea>
 <small>Describe each measure and premise after |. Use = or &lt;= and finish with a goal.</small>
 <div class="controls"><button class="run">Check map</button><button class="save">Save .bounds</button><button class="open">Open .bounds</button><input hidden type="file" accept=".bounds,.txt"></div>
 </details>
 <div class="controls"><button class="lean">Export conditional Lean</button></div>
 <small>The export assumes the premises on the displayed paths and the laws of a partial order. A 0/1 example tests logic only. It need not describe a real tensor or curve.</small>`,
    760,
  )
  const menu = q<HTMLSelectElement>('select'),
    input = q<HTMLTextAreaElement>('textarea'),
    status = q('[role=status]'),
    out = q('.routes'),
    given = q('.given'),
    measures = q('.measures'),
    title = q('h3'),
    file = q<HTMLInputElement>('input')
  const disabled = new Set<string>()
  const drafts = maps.map((m) => m.source)
  let index = 0
  maps.forEach((m) => menu.add(new Option(m.title)))
  function clear() {
    for (const el of [given, out, measures, title, status]) el.replaceChildren()
    q('.lean').disabled = true
  }
  function run() {
    clear()
    try {
      const p = analyze(input.value, [...disabled])
      for (const m of p.measures) {
        const el = document.createElement('span')
        el.textContent = m.name + ' · ' + m.meaning
        el.title = m.unit
        measures.append(el)
      }
      p.premises.forEach((h, i) => {
        const label = document.createElement('label'),
          box = document.createElement('input'),
          text = document.createElement('div'),
          note = document.createElement('small')
        box.type = 'checkbox'
        box.checked = !disabled.has(h.name)
        label.className = box.checked ? (p.used.includes(i) ? 'used' : 'available') : 'off'
        box.onchange = () => {
          if (box.checked) disabled.delete(h.name)
          else disabled.add(h.name)
          run()
          given.querySelectorAll('input')[i]?.focus()
        }
        text.textContent = h.name + '   ·   ' + h.left + (h.equal ? ' = ' : ' ≤ ') + h.right
        note.textContent = h.source
        text.append(note)
        label.append(box, text)
        given.append(label)
      })
      const goal = p.goal.left + (p.goal.equal ? ' = ' : ' ≤ ') + p.goal.right
      title.textContent =
        goal + (p.entailed ? '   ·   Follows from enabled premises' : '   ·   Missing implication')
      title.className = p.entailed ? 'ok' : 'gap'
      for (const r of p.routes) {
        const row = document.createElement('div')
        row.className = 'path'
        const add = (label: string, cls: string) => {
          const el = document.createElement('span')
          el.textContent = label
          el.className = cls
          row.append(el)
        }
        add(r.from, 'measure')
        if (r.path) {
          if (!r.path.length) add('≤ itself by reflexivity', 'edge')
          for (const e of r.path) {
            add('≤  ' + p.premises[e.index].name + '  →', 'edge')
            add(e.to, 'measure')
          }
        } else {
          add('⇏   missing ≤', 'gap')
          add(r.to, 'measure')
          add(
            'Counterexample to this inference · ' +
              Object.entries(r.witness!)
                .map(([k, v]) => k + ' = ' + v)
                .join('   ·   '),
            'witness',
          )
        }
        out.append(row)
      }
      q('.lean').disabled = !p.entailed
      if (input.value.includes('Mordell–Weil'))
        status.textContent =
          'Rank equality outline only. Both inequalities come from the cited preprint. This map does not check its arithmetic arguments.'
    } catch (e) {
      status.textContent = (e as Error).message
    }
  }
  function load(source: string) {
    input.value = source
    disabled.clear()
    run()
  }
  menu.onchange = () => {
    drafts[index] = input.value
    index = menu.selectedIndex
    load(drafts[index])
  }
  input.oninput = () => {
    disabled.clear()
    clear()
    status.textContent = 'Source changed. Check map to refresh.'
  }
  q('.reset').onclick = () => load(maps[index].source)
  q('.run').onclick = () => run()
  function save(name: string, text: string) {
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([text], { type: 'text/plain' }))
    a.download = name
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 3000)
  }
  q('.save').onclick = () => save('proof.bounds', input.value)
  q('.lean').onclick = () => save('Conditional.lean', conditionalLean(input.value, [...disabled]))
  q('.open').onclick = () => file.click()
  file.onchange = async () => {
    const f = file.files?.[0]
    file.value = ''
    if (!f) return
    try {
      if (f.size > 131072) throw Error('Maximum file size is 128 KiB.')
      const source = await f.text()
      analyze(source)
      load(source)
    } catch (e) {
      status.textContent = (e as Error).message
    }
  }
  load(drafts[0])
}
