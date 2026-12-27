import { observeTensor, observationLean } from '../tensorscript/observation.ts'
import type { NodeResult } from '../schematic/schematic.ts'
import { describe, tag, button } from './studio-editors.ts'
function download(name: string, data: string) {
  const a = tag('a')
  a.href = URL.createObjectURL(new Blob([data], { type: 'text/plain' }))
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 1500)
}
export function linkedProof(box: HTMLElement, n: NodeResult, rows: number[], refresh: () => void) {
  const shape = describe(n).shape.axes.map((a) => a.size)
  const width = shape.at(-1) ?? 1,
    count = n.value.length / width
  const bar = tag('div', 'linkBar')
  if (count > 1) {
    if (rows.length !== 2 || rows.some((i) => i > count)) rows.splice(0, rows.length, 1, 2)
    bar.append(tag('small', '', 'Rows · last axis varies fastest'))
    for (const i of [0, 1]) {
      const input = tag('input')
      input.type = 'number'
      input.min = '1'
      input.max = String(count)
      input.value = String(rows[i])
      input.setAttribute('aria-label', i ? 'Second row' : 'First row')
      input.onchange = () => {
        const x = input.valueAsNumber
        if (Number.isInteger(x) && x >= 1 && x <= count && x !== rows[1 - i]) rows[i] = x
        refresh()
      }
      bar.append(input)
    }
  }
  box.append(tag('strong', '', n.name + ' · component identity'), bar)
  const report = observeTensor({
    id: n.objectId!,
    name: n.name,
    shape,
    values: n.value,
    rows: count > 1 ? rows : [1],
  })
  const a = report.offsets.map((i) => n.value[i])
  const vector = (x: number[]) => '[ ' + x.join('  ') + ' ]'
  box.append(
    tag(
      'pre',
      '',
      'a = ' + vector(a.slice(0, width)) + (count > 1 ? '\nb = ' + vector(a.slice(width)) : ''),
    ),
  )
  const gram = report.kind === 'gram'
  box.append(
    tag('p', '', gram ? '(a·a)(b·b) − (a·b)² = Σᵢ<ⱼ (aᵢbⱼ − aⱼbᵢ)²' : 'a·a = Σᵢ aᵢ²'),
    tag(
      'strong',
      'linkResult',
      (gram ? 'Gram determinant' : 'Sum of squares') + ' = ' + report.result,
    ),
  )
  const math = tag('details')
  math.append(tag('summary', '', 'Exact arithmetic · scaled by D = ' + report.denominator))
  math.append(
    tag(
      'pre',
      '',
      'D × entries = ' +
        vectorText(report.scaled) +
        (gram
          ? '\nD² × [aa, ab, bb] = ' +
            vectorText(report.dots) +
            '\nD² × minors = ' +
            vectorText(report.minors) +
            '\nD⁴ × result = '
          : '\nD² × result = ') +
        report.numerator,
    ),
  )
  const table = tag('table')
  for (const line of [
    ['Method', 'Reads', '×', '+ or −'],
    ...report.costs.map((c) => [c.method, c.reads, c.products, c.additions]),
  ]) {
    const row = table.insertRow()
    for (const v of line) row.insertCell().textContent = String(v)
  }
  const controls = tag('div', 'linkBar')
  controls.append(
    button('Snapshot JSON', () =>
      download('tensor.observation.json', JSON.stringify(report.snapshot, null, 2)),
    ),
    button('Lean equations', () => download('Observation.lean', observationLean(report.snapshot))),
  )
  box.append(
    math,
    table,
    tag(
      'small',
      '',
      'Reads count distinct components. Arithmetic counts describe these formulas only. The dot product uses the displayed coordinates.',
    ),
    controls,
    tag(
      'small',
      '',
      'Exact for the stored binary values. Lean checks these scaled integer equations after export. A later edit requires a new snapshot.',
    ),
  )
}
function vectorText(v: string[]) {
  return '[ ' + v.join('  ') + ' ]'
}
