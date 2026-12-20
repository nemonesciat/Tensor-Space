import { signature } from '../schematic/typed.ts'
import {
  parameters,
  parseSheet,
  shape,
  sheetSource,
  dimensions,
  count,
  offset,
  type Sheet,
} from '../schematic/sheets.ts'
import { runProgram, type NodeResult } from '../schematic/schematic.ts'
const $ = (id: string) => document.getElementById(id)!
const input = (id: string) => $(id) as HTMLInputElement
const btn = (id: string) => $(id) as HTMLButtonElement
const templates = [
  'i:3,j:3,k:3,l:3; 0',
  'i:3,j:3; max(0,1-abs(i-j))',
  'i:3,j:3,k:3; (j-i)*(k-i)*(k-j)/2',
  'i:3,j:3,k:3,l:3; t*(max(0,1-abs(i-k))*max(0,1-abs(j-l))-max(0,1-abs(i-l))*max(0,1-abs(j-k)))',
  'i:2,j:2,k:2,l:2,m:2,n:2; (i+j+k-l-m-n)*t',
]
export function sheetEditor(
  source: string,
  t: number,
  nodes: NodeResult[],
  node: NodeResult | undefined,
  apply: (text: string, name: string) => void,
) {
  const dialog = $('sheetEditor') as HTMLDialogElement,
    grid = $('sheetGrid'),
    nav = $('sheetNav'),
    msg = $('sheetMessage'),
    name = input('sheetName'),
    axes = input('sheetAxes'),
    base = input('sheetBase'),
    preset = $('sheetPreset') as HTMLSelectElement
  const params = input('sheetParams')
  params.value = ''
  const readonly = !!node && !node.sheet
  let s: Sheet = node?.sheet
    ? structuredClone(node.sheet)
    : node?.axes
      ? { ...node.axes, base: '0', cells: new Map() }
      : parseSheet(templates[0])
  let row = 0,
    col = 1,
    at = s.labels.map(() => 1)
  const undo: Sheet[] = []
  function record() {
    undo.push(structuredClone(s))
    if (undo.length > 40) undo.shift()
    btn('sheetUndo').disabled = false
  }
  function unique(stem: string) {
    let key = stem,
      k = 1
    while (nodes.some((v) => v.name === key) || key === name.value) key = stem + k++
    return key
  }
  name.value = ''
  name.value = node?.name ?? unique('T')
  name.disabled = !!node
  for (const control of [
    axes,
    params,
    base,
    preset,
    btn('sheetResize'),
    btn('sheetClear'),
    btn('sheetCommit'),
  ])
    control.disabled = readonly
  preset.selectedIndex = 0
  btn('sheetUndo').disabled = true
  function error(e: unknown) {
    msg.textContent = (e as Error).message
    msg.classList.add('error')
  }
  const point = (i: number, j: number) => at.map((x, k) => (k === row ? i : k === col ? j : x))
  function text() {
    if (readonly) return source
    if (!/^[A-Za-z]\w{0,31}$/.test(name.value))
      throw Error('Choose a short name starting with a letter.')
    if (axes.value.replaceAll(' ', '') !== shape(s))
      throw Error('Choose Set axes to confirm the dimensions first.')
    if ([s.base, ...s.cells.values()].some((x) => /[;#\r\n]/.test(x)))
      throw Error('Use one formula per cell.')
    const line =
      parameters(params.value, s) +
      name.value +
      ' = ' +
      (node?.annotation
        ? 'typedSheet(' + signature(node.annotation) + sheetSource(s).slice(6)
        : sheetSource(s))
    if (!node) return source + '\n' + line
    const lines = source.split('\n')
    const comment = lines[node.line - 1].match(/#.*/)?.[0]
    lines[node.line - 1] = line + (comment ? ' ' + comment : '')
    return lines.join('\n')
  }
  function preview() {
    try {
      const v = readonly
        ? node!.value
        : runProgram(text(), t).find((n) => n.name === name.value)!.value
      const max = Math.max(1e-12, ...v.map(Math.abs))
      for (const cell of grid.querySelectorAll('input')) {
        const address = cell.dataset.address!
        const x = v[offset(s, address.split(',').map(Number))]
        const out = cell.nextElementSibling as HTMLElement
        out.textContent = String(+x.toPrecision(5))
        out.title = String(x)
        cell.parentElement!.style.background =
          'rgba(' +
          (x < 0 ? '255,163,86' : '70,200,235') +
          ',' +
          (0.05 + (0.34 * Math.abs(x)) / max) +
          ')'
      }
      msg.classList.remove('error')
      msg.textContent = readonly
        ? 'Derived tensor · edit the original sheet to change these values.'
        : s.cells.size +
          ' overrides · t = ' +
          t +
          ' · ' +
          s.sizes[row] +
          ' rows × ' +
          s.sizes[col] +
          ' columns'
      return true
    } catch (e) {
      for (const cell of grid.querySelectorAll('output')) {
        cell.textContent = '—'
        cell.parentElement!.style.background = ''
      }
      error(e)
      return false
    }
  }
  function draw() {
    nav.replaceChildren()
    $('sheetStats').textContent = 'Order ' + s.labels.length + ' · ' + count(s) + ' components'
    btn('sheetPlane').disabled = s.sizes[row] !== 3 || s.sizes[col] !== 3
    btn('sheetTrace').disabled = s.sizes.length < 4 || s.sizes[row] !== s.sizes[col]
    btn('sheetTrace').textContent = 'Apply + trace ' + s.labels[row] + ', ' + s.labels[col]
    function choice(label: string, values: string[], index: number, change: (v: number) => void) {
      const l = document.createElement('label'),
        select = document.createElement('select')
      l.textContent = label
      values.forEach((k) => select.add(new Option(k)))
      select.selectedIndex = index
      select.onchange = () => {
        change(select.selectedIndex)
        draw()
      }
      l.append(select)
      nav.append(l)
    }
    choice('Rows', s.labels, row, (i) => {
      if (i === col) col = row
      row = i
    })
    choice('Columns', s.labels, col, (i) => {
      if (i === row) row = col
      col = i
    })
    s.labels.forEach((label, k) => {
      if (k !== row && k !== col)
        choice(
          label,
          Array.from({ length: s.sizes[k] }, (_, i) => String(i + 1)),
          at[k] - 1,
          (i) => (at[k] = i + 1),
        )
    })
    grid.replaceChildren()
    grid.style.gridTemplateColumns = '44px repeat(' + s.sizes[col] + ',minmax(102px,1fr))'
    const header = (text: string) => {
      const b = document.createElement('b')
      b.textContent = text
      grid.append(b)
    }
    header(s.labels[row] + ' / ' + s.labels[col])
    for (let j = 1; j <= s.sizes[col]; j++) header(String(j))
    for (let i = 1; i <= s.sizes[row]; i++) {
      header(String(i))
      for (let j = 1; j <= s.sizes[col]; j++) {
        const key = point(i, j).join(','),
          box = document.createElement('div'),
          cell = document.createElement('input'),
          out = document.createElement('output')
        cell.dataset.address = key
        cell.value = s.cells.get(key) ?? ''
        cell.disabled = readonly
        cell.maxLength = 256
        cell.placeholder = readonly ? 'derived' : 'default'
        cell.title = name.value + '[' + key + ']'
        cell.setAttribute('aria-label', cell.title)
        cell.onfocus = () => {
          if (!msg.classList.contains('error'))
            msg.textContent = cell.title + ' · ' + (s.cells.get(key) ?? s.base)
        }
        cell.oninput = () => {
          if (cell.value !== (s.cells.get(key) ?? '')) {
            record()
            if (cell.value.trim()) s.cells.set(key, cell.value.trim())
            else s.cells.delete(key)
            preview()
          }
        }
        cell.onpaste = (e) => {
          const data = e.clipboardData?.getData('text/plain')?.replace(/\r?\n$/, '')
          if (!data || !/[\t\n]/.test(data)) return
          e.preventDefault()
          const rows = data.split(/\r?\n/).map((line) => line.split('\t'))
          if (
            rows.length + i - 1 > s.sizes[row] ||
            rows.some((v) => v.length !== rows[0].length || v.length + j - 1 > s.sizes[col])
          )
            return error(Error('Paste a rectangle that fits the visible slice.'))
          record()
          rows.forEach((a, y) =>
            a.forEach((v, x) => {
              const k = point(i + y, j + x).join(',')
              if (v.trim()) s.cells.set(k, v.trim())
              else s.cells.delete(k)
            }),
          )
          draw()
        }
        cell.onkeydown = (e) => {
          if (e.key === 'Enter') {
            e.preventDefault()
            grid
              .querySelector<HTMLInputElement>('[data-address="' + point(i + 1, j).join(',') + '"]')
              ?.focus()
          }
        }
        box.append(cell, out)
        grid.append(box)
      }
    }
    preview()
  }
  function reset() {
    row = 0
    col = 1
    at = s.labels.map(() => 1)
    axes.value = shape(s)
    base.value = readonly ? 'Derived' : s.base
    draw()
  }
  base.oninput = () => {
    record()
    s.base = base.value
    preview()
  }
  params.oninput = preview
  name.oninput = preview
  $('sheetRefresh').onclick = preview
  $('sheetResize').onclick = () => {
    try {
      const next = dimensions(axes.value)
      if (s.cells.size && shape(next) !== shape(s))
        throw Error('Reset overrides before changing axes, or start a new sheet.')
      record()
      s = { ...s, ...next }
      reset()
    } catch (e) {
      error(e)
    }
  }
  preset.onchange = () => {
    if (preset.selectedIndex) {
      record()
      s = parseSheet(templates[preset.selectedIndex - 1])
      preset.selectedIndex = 0
      reset()
    }
  }
  $('sheetClear').onclick = () => {
    record()
    for (const cell of grid.querySelectorAll('input')) s.cells.delete(cell.dataset.address!)
    draw()
  }
  $('sheetUndo').onclick = () => {
    if (undo.length) {
      const prev = undo.pop()!
      const same = shape(prev) === shape(s)
      s = prev
      if (same) {
        base.value = s.base
        draw()
      } else reset()
      btn('sheetUndo').disabled = !undo.length
    }
  }
  function save(op = '') {
    if (!preview()) return
    try {
      let code = text(),
        key = name.value
      if (op) {
        key = unique(op === 'plane' ? 'Slice' : 'Trace')
        const args = [
          name.value,
          row + 1,
          col + 1,
          ...(op === 'plane' ? at.filter((_, k) => k !== row && k !== col) : []),
        ]
        code += '\n' + key + ' = ' + op + '(' + args.join(',') + ')'
      }
      runProgram(code, t)
      apply(code, key)
      dialog.close()
    } catch (e) {
      error(e)
    }
  }
  $('sheetCommit').onclick = () => save()
  $('sheetPlane').onclick = () => save('plane')
  $('sheetTrace').onclick = () => save('traceAxes')
  reset()
  dialog.showModal()
}
