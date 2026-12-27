import { lab } from './lab-kit.ts'
import { describe, tag } from './studio-editors.ts'
import { studioFile, check } from '../project/archive.ts'
import type { NodeResult } from '../schematic/schematic.ts'
import { reconstruct, type Experiment } from '../tensorscript/reconstruct.ts'

const presets = [
  [1, 1, 0, 0, 1, 0, 0, 0, 1],
  [1, 1, 0, 1, 0, 1, 0, 1, 1],
  [0, 0, 0, 1, 0, 1, 0, 1, 1],
]
const ones = () => Array(9).fill(1) as number[]
const start = () => ({
  values: presets[0],
  levels: ones(),
  visible: [] as number[],
  quantity: 'symmetric' as Experiment['quantity'],
  costs: ones(),
})
const coord = (i: number) => `(${1 + Math.floor(i / 3)},${1 + (i % 3)})`
const html = `<div class="obsLab">
<div class="controls"><select data-example aria-label="Observation input"><option>Shear</option><option>Symmetric</option><option>Zero row</option><option disabled>Linked snapshot</option></select>
<button data-import>Use linked 3 × 3</button><select data-quantity aria-label="Quantity">
<option value="symmetric">Symmetry · A = Aᵀ</option><option value="trace">Trace · tr A</option><option value="determinant">Determinant · det A</option><option value="area2">Squared area · rows 1, 2</option><option value="norm2">Squared Frobenius norm</option></select><button data-export>TensorScript JSON</button></div>
<small data-source></small><div class="obsLayout">
<section><h3>01　Choose what to read</h3>
<p data-hint></p>
<div class="obsGrid" data-grid></div>
<div class="controls"><button class="primary" data-step>Suggested read</button><button data-hide>Hide all</button><button data-all>Reveal all</button></div>
<details><summary>Read prices & public levels</summary><small>Each entry is either zero or the displayed level. Set a price per entry from 1 to 1000.</small><div data-prices class="obsGrid"></div></details>
</section>
<section aria-live="polite"><h3>02　What follows?</h3><strong data-result></strong>
<p data-count></p><div class="obsPair" data-pair></div><small data-reason></small>
<h3>03　Read cost</h3><div data-meter></div>
<details><summary>Cheapest extra reads for this sample</summary><p data-hindsight></p><small>Hindsight uses the hidden values. Suggested read uses only the surviving candidates, considering only entries that can change the result and favoring differently answered pairs separated per unit price.</small></details>
</section></div>
<small>Finite experiment · 512 matrices · exact binary inputs. Cost prices the current visible entries. Computation and obtaining levels are excluded. Export includes hidden values.</small>
</div>`
export function observerUI(current: () => NodeResult | undefined) {
  const { q, open } = lab('observerLab', 'Observation Laboratory · Reconstruction', html, 950)
  let input = start(),
    source = 'Shear'
  const examples = q<HTMLSelectElement>('[data-example]'),
    quantity = q<HTMLSelectElement>('[data-quantity]')
  const priceInputs = ones().map((_, i) => {
    const l = tag('label'),
      field = tag('input'),
      text = tag('span')
    field.type = 'number'
    field.min = '1'
    field.max = '1000'
    field.setAttribute('aria-label', 'Read price ' + coord(i))
    field.onchange = () => {
      const n = field.valueAsNumber
      if (Number.isInteger(n) && n >= 1 && n <= 1000) input.costs[i] = n
      render()
    }
    l.append(text, field)
    q('[data-prices]').append(l)
    return { field, text }
  })
  const buttons = ones().map((_, i) => {
    const b = tag('button')
    b.onclick = () => {
      input.visible = input.visible.includes(i)
        ? input.visible.filter((x) => x !== i)
        : [...input.visible, i]
      render()
    }
    q('[data-grid]').append(b)
    return b
  })
  function render() {
    const r = reconstruct(input)
    quantity.value = input.quantity
    q('[data-hint]').textContent =
      {
        symmetric: 'Compare (1,2) and (2,1). Does a single mismatch settle the question?',
        trace: 'Only diagonal entries contribute. Try increasing the price of (1,1).',
        determinant: 'Try Zero row. Can three reads certify a vanishing determinant?',
        area2: 'Measure the squared area spanned by rows 1 and 2. When does one row suffice?',
        norm2: 'Add the squares of all nine entries. Can any remain hidden?',
      }[input.quantity] + ' Click again to hide an entry.'
    q('[data-source]').textContent =
      source +
      ' · ' +
      (examples.selectedIndex === 3
        ? 'Snapshot. Levels are the imported nonzero entries and 1 at zeros.'
        : 'Binary entries · 0 or 1')
    for (const [i, b] of buttons.entries()) {
      const shown = input.visible.includes(i)
      b.setAttribute('aria-pressed', String(shown))
      b.title = coord(i) + ' · price ' + input.costs[i]
      b.replaceChildren(
        tag('small', '', coord(i)),
        tag('strong', '', shown ? String(input.values[i]) : '?'),
        tag('small', '', 'cost ' + input.costs[i]),
      )
      priceInputs[i].field.value = String(input.costs[i])
      priceInputs[i].text.textContent = coord(i) + ' · ' + input.levels[i]
    }
    const step = q('[data-step]')
    step.disabled = r.next === null
    step.textContent = r.next === null ? 'Determined' : 'Suggested read ' + coord(r.next)
    step.onclick = () => {
      if (r.next !== null) buttons[r.next].click()
    }
    q('[data-result]').textContent =
      r.answer === null ? 'Still ambiguous' : 'Determined · ' + r.answer
    q('[data-count]').textContent =
      `${r.candidates} compatible matrices · ${r.outcomes} possible result(s)`
    const pair = q('[data-pair]')
    pair.replaceChildren()
    for (const [j, w] of r.witness.entries()) {
      const group = tag('div'),
        grid = tag('div', 'obsGrid')
      w.values.forEach((v, i) =>
        grid.append(
          tag(
            'span',
            input.visible.includes(i) ? 'read' : v !== r.witness[1 - j].values[i] ? 'diff' : '',
            String(v),
          ),
        ),
      )
      group.append(grid, tag('strong', '', w.answer))
      pair.append(group)
    }
    q('[data-reason]').textContent =
      r.answer === null
        ? 'Both matrices agree on teal entries. Gold marks where they differ.'
        : 'Every allowed completion gives the same answer. Try hiding an entry.'
    const meter = q('[data-meter]')
    meter.replaceChildren()
    const total = input.costs.reduce((a, b) => a + b, 0)
    for (const [name, n] of [
      ['Visible', r.spent],
      ['Extra · hindsight', r.additional.cost],
      ['Fixed · all inputs', r.fixed.cost],
    ] as const) {
      const row = tag('div'),
        bar = tag('progress')
      bar.max = total
      bar.value = n
      row.append(tag('span', '', name), bar, tag('b', '', String(n)))
      meter.append(row)
    }
    q('[data-hindsight]').textContent =
      'Extra · ' +
      (r.additional.cells.map(coord).join(' ') || 'none') +
      ' / Fixed · ' +
      r.fixed.cells.map(coord).join(' ')
  }
  function load(values: number[], label: string) {
    input = { ...input, values: [...values], levels: values.map((x) => x || 1), visible: [] }
    source = label
    render()
  }
  examples.onchange = () => load(presets[examples.selectedIndex], examples.value)
  quantity.onchange = () => {
    input.quantity = quantity.value as Experiment['quantity']
    render()
  }
  q('[data-import]').onclick = () => {
    const n = current()
    if (
      !n ||
      describe(n)
        .shape.axes.map((a) => a.size)
        .join(',') !== '3,3' ||
      n.value.length !== 9 ||
      !n.value.every(Number.isFinite)
    ) {
      q('[data-source]').textContent = 'Select a finite 3 × 3 tensor. Current input unchanged.'
      return
    }
    examples.selectedIndex = 3
    load(n.value, n.name + ' · ' + n.objectId)
  }
  q('[data-all]').onclick = () => {
    input.visible = buttons.map((_, i) => i)
    render()
  }
  q('[data-hide]').onclick = () => {
    input.visible = []
    render()
  }
  q('[data-export]').onclick = () => {
    const a = tag('a')
    a.href = URL.createObjectURL(
      new Blob([JSON.stringify(input, null, 2)], { type: 'application/json' }),
    )
    a.download = 'experiment.observer.json'
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 2000)
  }
  studioFile.register(
    'observer',
    () => ({ input, source, preset: examples.selectedIndex }),
    (saved) => {
      check(
        typeof saved.source === 'string' &&
          saved.source.length <= 512 &&
          Number.isInteger(saved.preset) &&
          saved.preset >= 0 &&
          saved.preset <= 3 &&
          Array.isArray(saved.input.costs) &&
          Array.isArray(saved.input.levels),
      )
      reconstruct(saved.input)
      return () => {
        input = saved.input
        source = saved.source
        examples.selectedIndex = saved.preset
        render()
      }
    },
    () => ({ input: start(), source: 'Shear', preset: 0 }),
  )
  render()
  return { open, read: () => input }
}
