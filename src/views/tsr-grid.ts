import {
  coordinates,
  sizesOf,
  axesOf,
  type Program,
  type Node,
  type Result,
} from '../tensorscript/core.ts'

export function snapshot(p: Program, n: Node, r: Result) {
  const d = sizesOf(p, n),
    values = r.values[n.name]
  if (d.length < 2 || d.length > 8) throw Error('Workbench sheets accept two to eight slots.')
  const items = ['TSvalue = sheet(' + d.map((size, i) => 'ijklmnop'[i] + ':' + size).join(','), '0']
  values.forEach((v, i) => {
    if (!Number.isSafeInteger(Number(v))) throw Error('Keep large integers in TensorScript.')
    if (v !== '0')
      items.push(
        coordinates(d, i)
          .map((x) => x + 1)
          .join(',') +
          '=' +
          v,
      )
  })
  const source = items.join('; ') + ')'
  if (source.length > 16000) throw Error('Snapshot exceeds the Workbench text limit.')
  return source
}

export function grid(
  root: HTMLElement,
  p: Program,
  n: Node,
  r: Result,
  inspect: (i: number) => string,
  initial = 0,
) {
  const d = sizesOf(p, n),
    types = axesOf(n.slots!),
    row = d.at(-2)!,
    col = d.at(-1)!
  const bar = document.createElement('div'),
    table = document.createElement('div'),
    detail = document.createElement('pre')
  bar.className = 'controls'
  table.className = 'tensorGrid'
  table.style.gridTemplateColumns = 'repeat(' + col + ',minmax(44px,1fr))'
  detail.setAttribute('aria-live', 'polite')
  const position = coordinates(d, initial)
  const selectors = d.slice(0, -2).map((size, i) => {
    const label = document.createElement('label'),
      select = document.createElement('select')
    label.textContent = i + 1 + ' · ' + types[i] + ' '
    for (let j = 0; j < size; j++) select.add(new Option(String(j + 1), String(j)))
    select.selectedIndex = position[i]
    select.onchange = () => draw(0)
    label.append(select)
    bar.append(label)
    return select
  })
  bar.append('Rows ' + types.at(-2) + ' · Columns ' + types.at(-1))
  function draw(selected: number) {
    table.replaceChildren()
    const start = selectors.reduce((index, s, i) => index * d[i] + Number(s.value), 0) * row * col
    for (let i = start; i < start + row * col; i++) {
      const button = document.createElement('button')
      const v = r.values[n.name][i]
      button.textContent = v
      button.className = v === '0' ? 'zero' : v.startsWith('-') ? 'negative' : 'positive'
      button.title =
        n.name +
        '[' +
        coordinates(d, i)
          .map((x) => x + 1)
          .join(',') +
        ']'
      button.setAttribute('aria-label', button.title + ' = ' + v)
      button.onclick = () => {
        for (const b of table.children) b.setAttribute('aria-pressed', String(b === button))
        detail.textContent = inspect(i)
      }
      table.append(button)
    }
    table.querySelectorAll('button')[selected].click()
  }
  root.append(bar, table, detail)
  draw(initial % (row * col))
}
