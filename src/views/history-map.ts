import { coords, type Axes } from '../schematic/sheets.ts'

// Keep the last slot horizontal and fold all preceding slots into rows.
// Page around the strongest difference, while retaining the sheet address.
export function historyMap(
  root: HTMLElement,
  axes: Axes,
  left: number[],
  right: number[],
  delta: number[],
  witness: number,
  labels = ['Current', 'Reference', 'Difference'],
) {
  root.replaceChildren()
  const cols = axes.sizes.at(-1)!,
    height = left.length / cols
  const rows = Math.min(10, height)
  let start = Math.floor(witness / rows / cols) * rows
  const max = Math.max(...left.map(Math.abs))
  const peak = Math.max(max, ...right.map(Math.abs), ...delta.map(Math.abs)) || 1
  const nav = document.createElement('div'),
    panes = document.createElement('div'),
    readout = document.createElement('code')
  nav.className = 'controls'
  panes.className = 'heat'
  root.append(nav, panes, readout)
  const fmt = (x: number) => String(+x.toPrecision(5))
  function paint() {
    panes.replaceChildren()
    nav.replaceChildren()
    const end = Math.min(height, start + rows)
    const prev = document.createElement('button'),
      next = document.createElement('button')
    prev.textContent = '↑'
    next.textContent = '↓'
    prev.disabled = !start
    next.disabled = end === height
    prev.onclick = () => {
      start -= rows
      paint()
    }
    next.onclick = () => {
      start += rows
      paint()
    }
    nav.append(
      prev,
      next,
      'Rows ' +
        (start + 1) +
        '–' +
        end +
        ' of ' +
        height +
        ' · columns ' +
        axes.labels.at(-1) +
        ' · amber − / cyan + · ±' +
        fmt(peak),
    )
    const cells = new Map<number, HTMLElement[]>()
    let selected = -1
    function inspect(k: number) {
      cells.get(selected)?.forEach((b) => b.classList.remove('selected'))
      selected = k
      cells.get(k)?.forEach((b) => b.classList.add('selected'))
      readout.textContent =
        '[' +
        coords(axes, k).join(', ') +
        ']   ' +
        fmt(left[k]) +
        ' − (' +
        fmt(right[k]) +
        ') = ' +
        fmt(delta[k])
    }
    ;[left, right, delta].forEach((values, index) => {
      const pane = document.createElement('div'),
        grid = document.createElement('div')
      pane.textContent = labels[index]
      grid.style.gridTemplateColumns = 'repeat(' + cols + ',1fr)'
      pane.append(grid)
      panes.append(pane)
      for (let k = start * cols; k < end * cols; k++) {
        const b = document.createElement('button'),
          x = values[k]
        b.style.backgroundColor =
          'rgba(' + (x < 0 ? '255,174,100' : '76,219,218') + ',' + Math.abs(x) / peak + ')'
        b.title = '[' + coords(axes, k) + '] ' + fmt(x)
        b.setAttribute('aria-label', b.title)
        if (cols <= 4 && rows <= 4) b.textContent = fmt(x)
        b.onfocus = b.onpointerenter = b.onclick = () => inspect(k)
        if (!cells.has(k)) cells.set(k, [])
        cells.get(k)!.push(b)
        grid.append(b)
      }
    })
    inspect(cells.has(witness) ? witness : start * cols)
  }
  paint()
}
