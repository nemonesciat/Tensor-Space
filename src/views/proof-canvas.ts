import { lab } from './lab-kit.ts'
import { studioFile, check, text } from '../project/archive.ts'
import { proofExamples } from '../tensorscript/proofs/canvas-examples.ts'
import {
  readCanvas,
  printCanvas,
  connectCanvas,
  traceCanvas,
  canvasLean,
  type Canvas,
} from '../tensorscript/proofs/canvas.ts'

const html = `<div class="controls"><select data-example aria-label="Proof examples"><option value="">Examples…</option><option value="surgery">Surgery · missing premise</option><option value="chain">Maps · composition</option><option value="logic">Logic · swap</option><option value="blank">New goal</option></select>
<button data-goal>Trace goal</button><button data-arrange>Arrange</button><button data-undo>Undo</button>
<button data-open>Open .proof</button><input hidden type="file" accept=".proof,.txt" data-file><button data-save>Save .proof</button><button data-lean>Export Lean</button></div>
<div data-summary></div>
<div class="pc-grid"><div class="pc-scroll"><div data-stage></div></div>
<div class="pc-side"><b data-title></b><div data-info></div><div data-chain></div>
<small>Assumptions &amp; user rules</small><div data-givens></div><div data-missing></div>
<label>Declaration<input data-line spellcheck="false"></label>
<div class="controls"><button data-update>Update</button><button data-delete>Delete</button></div>
<b>Add a node</b><select data-kind aria-label="Node kind"><option>given</option><option>rule</option><option>pair</option><option>first</option><option>second</option><option>apply</option></select>
<input data-new aria-label="New declaration"><button data-add>+ Add node</button>
<small>Update the goal to change its proposition. Detach incompatible links first.</small></div></div>
<div data-tip aria-live="polite"></div>
<details><summary>TensorScript · edit proof source</summary>
<textarea data-source rows="10" aria-label="Proof source" spellcheck="false"></textarea><div class="controls"><button data-run>Apply source</button><button data-revert>Revert draft</button></div></details>
<details><summary>Lean · conditional theorem</summary><pre data-preview></pre></details>
<small>Drag titles to arrange. Choose an output then a matching numbered input. Click a connected input to disconnect. A complete graph checks logical wiring. Supplied rules are assumptions. Run Lean separately to check the exported theorem.</small>`
type Pos = [number, number]
type State = { source: string; positions: [string, Pos][]; focus: string }
const initial = (): State => ({ source: proofExamples.surgery, positions: [], focus: 'parent' })
function save(file: string, src: string) {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([src], { type: 'text/plain' }))
  a.download = file
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 3000)
}
export function proofUI() {
  const { q, open } = lab('proofCanvasLab', 'Mathematical proof canvas', html, 1340)
  const el = (k: string) => q<HTMLInputElement>('[data-' + k + ']')
  let g: Canvas,
    focus = '',
    pending = '',
    positions = new Map<string, Pos>(),
    canonical = ''
  const past: State[] = []
  const stage = el('stage'),
    src = el('source')
  const goal = () => g.steps.find((s) => s.kind === 'goal')!.id
  const say = (s: string) => (el('tip').textContent = s)
  const snapshot = (): State => ({ source: canonical, positions: [...positions], focus })
  function remember() {
    past.push(snapshot())
    if (past.length > 40) past.shift()
  }
  function guard(fn: () => void) {
    try {
      fn()
    } catch (e) {
      say((e as Error).message)
    }
  }
  function clean() {
    if (src.value !== canonical) throw Error('Apply or revert your source draft first.')
  }
  function arrange() {
    positions.clear()
    const cols = new Map<string, number>(),
      counts: number[] = []
    function col(id: string): number {
      if (cols.has(id)) return cols.get(id)!
      const n = Math.max(0, ...g.links.filter((l) => l.to === id).map((l) => col(l.from) + 1))
      cols.set(id, n)
      return n
    }
    for (const s of g.steps) {
      const i = col(s.id),
        y = counts[i] ?? 22
      positions.set(s.id, [18 + 244 * i, y])
      counts[i] = y + 128 + s.inputs.length * 34
    }
  }
  function paint() {
    const t = traceCanvas(g, focus),
      overall = traceCanvas(g),
      selected = g.steps.find((s) => s.id === focus)!
    const node = (s: string) => g.steps.find((n) => n.id === s)!
    el('summary').textContent = overall.open.length
      ? 'OPEN · ' + overall.open.join(' · ')
      : 'CONDITIONAL · all goal inputs wired · ' + overall.premises.length + ' premises'
    el('summary').classList.toggle('incomplete', !!overall.open.length)
    el('title').textContent = focus + ' · ' + selected.kind
    el('info').textContent = (selected.note ? selected.note + ' · ' : '') + selected.output
    el('line').value = printCanvas({ steps: [selected], links: [] }).trim()
    el('givens').textContent = t.premises.join(', ') || 'None connected'
    el('missing').textContent = t.open.join(' · ')
    el('delete').disabled = selected.kind === 'goal'
    el('undo').disabled = !past.length
    el('lean').disabled = !!overall.open.length
    el('preview').textContent = overall.open.length
      ? 'Wire the open inputs to export.'
      : canvasLean(canonical)
    el('chain').replaceChildren()
    function button(parent: HTMLElement, label: string, action: () => void, cls = '') {
      const b = document.createElement('button')
      b.className = cls
      b.textContent = label
      b.title = label
      b.onclick = () => guard(action)
      parent.append(b)
      return b
    }
    const inspect = (id: string) => {
      pending = ''
      focus = id
      paint()
    }
    for (const id of t.order)
      button(el('chain'), id, () => {
        inspect(id)
        const [x, y] = positions.get(id)!
        stage.parentElement!.scrollLeft = Math.max(0, x - 160)
        stage.parentElement!.scrollTop = Math.max(0, y - 60)
      })
    stage.replaceChildren()
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
    stage.append(svg)
    function draw() {
      svg.replaceChildren()
      const ps = [...positions.values()]
      stage.style.width = Math.max(700, ...ps.map((p) => p[0] + 226)) + 'px'
      stage.style.height = Math.max(400, ...ps.map((p) => p[1] + 320)) + 'px'
      for (const l of g.links) {
        const [x, y] = positions.get(l.from)!,
          [u, v] = positions.get(l.to)!
        const a = x + 198,
          b = y + 55,
          d = v + 89 + (l.slot - 1) * 34
        const p = document.createElementNS(svg.namespaceURI!, 'path')
        p.setAttribute(
          'd',
          `M${a} ${b} C${a + 54} ${b},${u - 54} ${d},${u - 6} ${d} M${u - 11} ${d - 4} L${u - 5} ${d} L${u - 11} ${d + 4}`,
        )
        p.setAttribute('stroke', t.order.includes(l.to) ? '#73eed7' : '#486783')
        svg.append(p)
      }
    }
    for (const s of g.steps) {
      const card = document.createElement('div')
      card.className =
        'pc-card ' +
        s.kind +
        (s.id === focus ? ' selected' : t.order.includes(s.id) ? ' traced' : '')
      stage.append(card)
      const [x, y] = positions.get(s.id)!
      card.style.left = x + 'px'
      card.style.top = y + 'px'
      const title = button(card, s.id + ' · ' + s.kind, () => inspect(s.id), 'pc-name')
      title.onpointerdown = (e) => {
        if (e.button !== 0) return
        title.setPointerCapture(e.pointerId)
        let moved = false
        title.onpointermove = (m) => {
          const dx = m.clientX - e.clientX,
            dy = m.clientY - e.clientY
          if (!moved && Math.abs(dx) + Math.abs(dy) < 4) return
          if (!moved) remember()
          moved = true
          const a = Math.min(20000, Math.max(0, x + dx)),
            b = Math.min(20000, Math.max(0, y + dy))
          positions.set(s.id, [a, b])
          card.style.left = a + 'px'
          card.style.top = b + 'px'
          draw()
        }
        title.onlostpointercapture = () => {
          title.onpointermove = null
          el('undo').disabled = !past.length
        }
      }
      const out = button(
        card,
        s.output + (s.kind === 'goal' ? '' : '  ●'),
        () => {
          if (s.kind === 'goal') return inspect(s.id)
          pending = pending === s.id ? '' : s.id
          focus = s.id
          paint()
        },
        'pc-out' + (pending === s.id ? ' pending' : ''),
      )
      out.dataset.output = s.id
      for (const [j, need] of s.inputs.entries()) {
        const link = g.links.find((l) => l.to === s.id && l.slot === j + 1)
        const port = button(
          card,
          (link ? '● ' : '○ ') + (j + 1) + '  ' + need,
          () => {
            clean()
            if (!link && !pending) throw Error('Select an output for ' + need + ' first.')
            const next = connectCanvas(g, s.id, j + 1, pending || undefined)
            commit(printCanvas(next), s.id)
          },
          'pc-in' +
            (link ? ' wired' : '') +
            (pending && node(pending).output === need ? ' match' : ''),
        )
        port.dataset.port = s.id + '.' + (j + 1)
        port.title = need + (link ? ' ← ' + link.from + ' · click to detach' : ' · open')
      }
    }
    draw()
    say(
      pending
        ? 'Wiring ' +
            pending +
            ' · ' +
            node(pending).output +
            ' → choose a highlighted input. Click the output again to cancel.'
        : 'Click a title to trace dependencies. Choose an output to wire it.',
    )
  }
  function install(next: Canvas, id: string, pos: Map<string, Pos>) {
    g = next
    focus = id
    pending = ''
    positions = pos
    if (!g.steps.every((s) => positions.has(s.id))) arrange()
    for (const k of positions.keys()) if (!g.steps.some((s) => s.id === k)) positions.delete(k)
    canonical = src.value = printCanvas(g)
    paint()
  }
  function commit(code: string, id = '', reset = false) {
    const next = readCanvas(code)
    remember()
    install(
      next,
      next.steps.some((s) => s.id === id) ? id : next.steps.find((s) => s.kind === 'goal')!.id,
      reset ? new Map() : positions,
    )
  }
  function restore(s: State) {
    install(readCanvas(s.source), s.focus, new Map(s.positions))
  }
  el('goal').onclick = () => {
    pending = ''
    focus = goal()
    paint()
  }
  el('arrange').onclick = () => {
    remember()
    arrange()
    paint()
  }
  el('undo').onclick = () =>
    guard(() => {
      clean()
      if (past.length) restore(past.pop()!)
    })
  el('example').onchange = () =>
    guard(() => {
      const key = el('example').value as keyof typeof proofExamples
      el('example').value = ''
      clean()
      if (key) commit(proofExamples[key], '', true)
    })
  el('run').onclick = () => guard(() => commit(src.value, '', true))
  el('revert').onclick = () => {
    src.value = canonical
    paint()
  }
  el('save').onclick = () => save('canvas.proof', src.value)
  el('lean').onclick = () =>
    guard(() => {
      clean()
      save('Canvas.lean', canvasLean(canonical))
    })
  el('open').onclick = () => el('file').click()
  el('file').onchange = async () => {
    const f = el('file').files?.[0]
    if (!f) return
    try {
      if (f.size > 131072) throw Error('File too large.')
      const code = await f.text()
      clean()
      commit(code, '', true)
    } catch (e) {
      say(String(e))
    } finally {
      el('file').value = ''
    }
  }
  el('kind').onchange = () => {
    const k = el('kind').value
    el('new').value =
      'step' +
      (g.steps.length + 1) +
      ' : ' +
      (k === 'given' ? 'P' : k === 'rule' ? 'P, Q => R' : 'P, Q')
  }
  el('add').onclick = () =>
    guard(() => {
      clean()
      commit(
        canonical + el('kind').value + ' ' + el('new').value,
        el('new').value.split(':')[0].trim(),
      )
      el('kind').dispatchEvent(new Event('change'))
    })
  el('delete').onclick = () =>
    guard(() => {
      clean()
      commit(
        printCanvas({
          steps: g.steps.filter((s) => s.id !== focus),
          links: g.links.filter((l) => l.from !== focus && l.to !== focus),
        }),
      )
    })
  el('update').onclick = () =>
    guard(() => {
      clean()
      const line = el('line').value.trim(),
        name = line.split(/\s+/)[1]?.split(':')[0]
      if (!name) throw Error('Enter a declaration.')
      const links = g.links.map((l) => ({
        ...l,
        from: l.from === focus ? name : l.from,
        to: l.to === focus ? name : l.to,
      }))
      const lines = canonical.trim().split('\n')
      lines[g.steps.findIndex((s) => s.id === focus)] = line
      commit(
        lines.slice(0, g.steps.length).join('\n') + '\n' + printCanvas({ steps: [], links }),
        name,
      )
    })
  studioFile.register(
    'proofCanvas',
    snapshot,
    (s: State) => {
      const parsed = readCanvas(text(s.source, 32768))
      check(
        parsed.steps.some((n) => n.id === s.focus) &&
          Array.isArray(s.positions) &&
          s.positions.length <= 64 &&
          s.positions.every(
            ([key, p]) =>
              parsed.steps.some((n) => n.id === key) &&
              Array.isArray(p) &&
              p.length === 2 &&
              p.every((x) => Number.isFinite(x) && x >= 0 && x <= 20000),
          ),
        'Invalid proof layout',
      )
      return () => {
        past.length = 0
        restore(s)
      }
    },
    initial,
  )
  restore(initial())
  el('kind').dispatchEvent(new Event('change'))
  document.getElementById('openProofCanvas')!.onclick = () => {
    document.getElementById('benchTab')!.click()
    open()
  }
  document.getElementById('bench')!.addEventListener('proof-workshop', () => {
    open()
    guard(() => {
      clean()
      commit(proofExamples.surgery, '', true)
    })
  })
  return () => {
    open()
    guard(() => {
      clean()
      commit(proofExamples.surgery + 'link right -> glue.2\n', '', true)
    })
  }
}
