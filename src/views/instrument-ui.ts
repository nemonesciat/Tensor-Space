import { lab } from './lab-kit.ts'
import { board, cellName, type Port } from './instrument-board.ts'
import { describe, tag } from './studio-editors.ts'
import { studioFile, check } from '../project/archive.ts'
import type { NodeResult } from '../schematic/schematic.ts'
import {
  compareInstruments,
  symmetryGates,
  type Instrument,
  type Target,
} from '../tensorscript/instrument.ts'
import type { Experiment } from '../tensorscript/reconstruct.ts'

const html = `<div class="instrument">
<div class="controls"><select data-task aria-label="Instrument quantity"><option value="symmetric">Symmetry</option><option value="trace">Trace</option><option value="determinant">Determinant</option><option value="area2">Squared area · rows 1, 2</option><option value="norm2">Squared norm</option></select>
<button data-reset>Symmetry demo</button><button data-blank>One gate</button><button data-copy>From Observation</button><button data-map>Use linked 3 × 3</button><button data-save>Export JSON</button><button data-load>Import</button><input hidden type="file" accept=".json" data-file></div>
<small data-note role="status"></small>
<div class="controls"><b data-gate></b><select data-cell aria-label="Read component"></select><button data-add>＋ Gate</button><button data-delete>Remove gate</button><button data-undo>Undo edit</button><button data-pin title="Keep this wiring for comparison on the same inputs and prices">Pin wiring</button><button data-recall>Recall</button></div>
<p>Click a branch, then a later gate title or a destination below. Solid means zero, dashed means nonzero. Teal traces your sample.</p>
<div class="instScroll"><div data-board></div></div>
<div class="controls"><strong data-port></strong><button data-stop>Stop</button><button data-auto>Auto finish</button><button data-cancel>Cancel</button></div>
<small>Stop checks whether the reads force one answer. Auto finishes at minimum average cost. ○ marks an unused gate.</small>
<div class="instSplit"><section><h3>Sample & read prices</h3><small>Toggle a value or edit its price. Each position allows 0 or its public level.</small><div data-sample></div></section>
<section><h3>Compare · 512 equally likely inputs</h3><table><thead><tr><th>Policy</th><th>Here</th><th>Mean</th><th>Worst</th><th>Solved</th></tr></thead><tbody data-reports></tbody></table>
<small>Each entry costs once per run. Arithmetic, branching and setup are excluded. Only compare complete policies as solvers.</small>
<div class="controls"><button data-back>←</button><strong data-position></strong><button data-next>→</button><button data-run>Run to end</button></div>
<div data-trace></div><p data-verdict></p><div data-failure></div></section></div></div>`
const fresh = (): Instrument => ({
  quantity: 'symmetric',
  values: [1, 1, 0, 0, 1, 0, 0, 0, 1],
  gates: symmetryGates(),
})
const labels = ['Your wiring', 'Fixed reads', 'Best mean', 'Best worst', 'Pinned wiring']
export function instrumentUI(current: () => NodeResult | undefined, observation: () => Experiment) {
  const { q, open } = lab('instrumentLab', 'Adaptive Observer · Instrument Laboratory', html, 1110)
  let spec = fresh(),
    result = compareInstruments(spec),
    selected = 0,
    port: Port | null = null,
    step = 99
  let pinned: Instrument['gates'] | null = null
  const history: Instrument[] = []
  const task = q<HTMLSelectElement>('[data-task]'),
    cell = q<HTMLSelectElement>('[data-cell]')
  const note = (s: string) => {
    q('[data-note]').textContent = s
  }
  for (let i = 0; i < 9; i++) cell.add(new Option(cellName(i), String(i)))
  function apply(next: Instrument, remember = true) {
    const checked = compareInstruments(next)
    if (remember) {
      history.push(spec)
      if (history.length > 30) history.shift()
    }
    if (pinned) checked.reports.push(compareInstruments({ ...next, gates: pinned }).reports[0])
    result = checked
    spec = next
    step = 99
    port = null
    selected = Math.min(selected, spec.gates.length - 1)
    note('')
    render()
  }
  function wire(to: Target) {
    if (!port) return
    const gates = structuredClone(spec.gates)
    gates[selected][port] = to
    apply({ ...spec, gates })
  }
  function choose(i: number, p: Port | null) {
    if (port && !p) {
      wire(i)
      return
    }
    selected = i
    port = p
    render()
  }
  function render() {
    const r = result.reports[0]
    step = Math.min(step, r.trace.length)
    const path = r.trace.slice(0, step)
    const visited = new Map(path.map((s) => [s.gate, s.value]))
    board(q('[data-board]'), spec.gates, selected, port, r.visits, visited, choose)
    task.value = spec.quantity
    cell.value = String(spec.gates[selected].cell)
    q('[data-gate]').textContent = 'Gate ' + (selected + 1) + ' · ' + r.visits[selected] + ' visits'
    q('[data-port]').textContent = port
      ? 'Wire #' + (selected + 1) + ' · ' + port + ' to'
      : 'Choose a branch'
    for (const k of ['stop', 'auto', 'cancel']) q('[data-' + k + ']').disabled = !port
    q('[data-delete]').disabled = spec.gates.length === 1
    q('[data-add]').disabled = spec.gates.length >= 31
    q('[data-pin]').textContent = pinned ? 'Unpin wiring' : 'Pin wiring'
    q('[data-recall]').disabled = !pinned
    q('[data-undo]').disabled = !history.length
    const sample = q('[data-sample]')
    sample.replaceChildren()
    spec.values.forEach((v, i) => {
      const group = tag('div'),
        toggle = tag('button', '', cellName(i) + ' · ' + v),
        price = tag('input')
      const level = spec.levels?.[i] ?? 1
      toggle.title = '0 or ' + level
      toggle.classList.toggle(
        'read',
        path.some((s) => s.cell === i),
      )
      toggle.onclick = () => {
        const values = [...spec.values]
        values[i] = v ? 0 : level
        apply({ ...spec, values })
      }
      price.type = 'number'
      price.min = '1'
      price.max = '1000'
      price.value = String(spec.costs?.[i] ?? 1)
      price.setAttribute('aria-label', cellName(i) + ' price')
      price.onchange = () => {
        if (!price.checkValidity() || !price.value) {
          render()
          return
        }
        const costs = spec.costs?.slice() ?? Array(9).fill(1)
        costs[i] = price.valueAsNumber
        apply({ ...spec, costs })
      }
      group.append(toggle, price)
      sample.append(group)
    })
    const rows = q<HTMLTableSectionElement>('[data-reports]')
    rows.replaceChildren()
    result.reports.forEach((plan, i) => {
      const row = rows.insertRow()
      for (const text of [labels[i], plan.sample, plan.mean, plan.worst, 512 - plan.unresolved])
        row.insertCell().textContent = String(text)
      row.classList.toggle('incomplete', !!plan.unresolved)
    })
    q('[data-back]').disabled = !step
    q('[data-next]').disabled = step === r.trace.length
    q('[data-position]').textContent =
      'Step ' + step + ' / ' + r.trace.length + ' · cost ' + (path.at(-1)?.total ?? 0)
    q('[data-trace]').textContent = path
      .map(
        (s) =>
          (typeof s.gate === 'number' ? '#' + (s.gate + 1) : 'auto') +
          ' ' +
          cellName(s.cell) +
          ' = ' +
          s.value +
          ' (' +
          (s.price ? '+' + s.price : 'cached') +
          ')',
      )
      .join(' → ')
    q('[data-verdict]').textContent =
      step === r.trace.length
        ? 'Sample · ' + (r.answer ?? 'unresolved')
        : 'Next · ' + cellName(r.trace[step].cell)
    const failure = q('[data-failure]')
    failure.replaceChildren()
    if (r.witness) {
      failure.append(
        tag(
          'b',
          '',
          'Incomplete · ' +
            r.unresolved +
            ' inputs. These samples follow the same path. Click to replay.',
        ),
      )
      for (const w of r.witness) {
        const b = tag(
          'button',
          '',
          [0, 3, 6].map((i) => w.values.slice(i, i + 3).join('  ')).join('\n') + '\n→ ' + w.answer,
        )
        b.onclick = () => apply({ ...spec, values: w.values })
        failure.append(b)
      }
    } else failure.append(tag('b', '', 'Complete · every reached stop determines the result.'))
  }
  task.onchange = () => apply({ ...spec, quantity: task.value as Instrument['quantity'] })
  cell.onchange = () => {
    const gates = structuredClone(spec.gates)
    gates[selected].cell = Number(cell.value)
    apply({ ...spec, gates })
  }
  q('[data-reset]').onclick = () => {
    selected = 0
    apply(fresh())
  }
  q('[data-blank]').onclick = () =>
    apply({ ...spec, gates: [{ cell: 0, zero: 'stop', nonzero: 'stop' }] })
  q('[data-add]').onclick = () => {
    const gates = structuredClone(spec.gates)
    if (port) gates[selected][port] = gates.length
    selected = gates.length
    gates.push({ cell: 0, zero: 'stop', nonzero: 'stop' })
    apply({ ...spec, gates })
    q('[data-board]').children[selected + 1]?.scrollIntoView?.({
      block: 'nearest',
      inline: 'nearest',
    })
  }
  q('[data-delete]').onclick = () => {
    const gates = structuredClone(spec.gates)
    gates.splice(selected, 1)
    for (const g of gates)
      for (const p of ['zero', 'nonzero'] as const) {
        const t = g[p]
        if (typeof t === 'number' && t >= selected) g[p] = t === selected ? 'stop' : t - 1
      }
    apply({ ...spec, gates })
  }
  q('[data-pin]').onclick = () => {
    pinned = pinned ? null : structuredClone(spec.gates)
    apply(spec, false)
    if (pinned) note('Pinned wiring uses the same quantity, levels and prices as your edits.')
  }
  q('[data-recall]').onclick = () => {
    if (pinned) apply({ ...spec, gates: structuredClone(pinned) })
  }
  q('[data-undo]').onclick = () => apply(history.pop()!, false)
  q('[data-stop]').onclick = () => wire('stop')
  q('[data-auto]').onclick = () => wire('auto')
  q('[data-cancel]').onclick = () => {
    port = null
    render()
  }
  q('[data-back]').onclick = () => {
    step--
    render()
  }
  q('[data-next]').onclick = () => {
    step++
    render()
  }
  q('[data-run]').onclick = () => {
    step = 99
    render()
  }
  q('[data-copy]').onclick = () => {
    const { values, levels, quantity, costs } = observation()
    apply(structuredClone({ values, levels, quantity, costs, gates: spec.gates }))
    note('Copied Observation input and prices. Every policy starts with no reads.')
  }
  q('[data-map]').onclick = () => {
    const n = current()
    if (
      !n ||
      describe(n)
        .shape.axes.map((a) => a.size)
        .join(',') !== '3,3' ||
      !n.value.every(Number.isFinite)
    ) {
      note('Select a finite 3 × 3 tensor.')
      return
    }
    apply({ ...spec, values: [...n.value], levels: n.value.map((x) => x || 1) })
    note('Snapshot of ' + n.name + '. Levels are nonzero entries or 1 at zeros.')
  }
  q('[data-save]').onclick = () => {
    const a = tag('a')
    a.href = URL.createObjectURL(
      new Blob([JSON.stringify(spec, null, 2)], { type: 'application/json' }),
    )
    a.download = 'observer.instrument.json'
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 2000)
  }
  const file = q<HTMLInputElement>('[data-file]')
  q('[data-load]').onclick = () => file.click()
  file.onchange = async () => {
    try {
      const f = file.files?.[0]
      if (!f) return
      if (f.size > 64000) throw Error('Use an instrument smaller than 64 KB.')
      apply(JSON.parse(await f.text()))
    } catch (e) {
      note(String(e))
    } finally {
      file.value = ''
    }
  }
  studioFile.register(
    'instrument',
    () => ({ spec, pinned }),
    (saved) => {
      check(!!saved)
      compareInstruments(saved.spec)
      if (saved.pinned !== null) compareInstruments({ ...saved.spec, gates: saved.pinned })
      return () => {
        history.length = 0
        selected = 0
        pinned = saved.pinned
        apply(saved.spec, false)
      }
    },
    () => ({ spec: fresh(), pinned: null as Instrument['gates'] | null }),
  )
  render()
  return open
}
