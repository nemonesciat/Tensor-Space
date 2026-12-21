import { coordinate, type Axis } from '../project/experiments.ts'
import type { Sample } from '../tensorscript/discovery.ts'
import { fmtScan, measures, type Measure } from './discovery-plot.ts'
import { tag, button } from './studio-editors.ts'

export const phaseControls = `<div class="controls"><label>Vertical axis <select data-y><option value="">Off · one sweep</option></select></label><span data-yrange hidden>From <input aria-label="Vertical start" type="number" data-ymin value="-2"> To <input aria-label="Vertical end" type="number" data-ymax value="2"> Rows <input aria-label="Vertical samples" type="number" min="3" max="101" data-rows value="33"></span><button data-demo>Phase example</button></div>`
export function phaseMap(host: HTMLElement, select: (row: number, index: number) => void) {
  const left = tag('section'),
    canvas = tag('canvas'),
    legend = tag('small'),
    right = tag('section'),
    table = tag('div', 'sampleList'),
    caption = tag('strong')
  canvas.width = 760
  canvas.height = 480
  canvas.tabIndex = 0
  canvas.setAttribute('aria-label', 'Phase diagram. Arrow keys select a sample.')
  left.append(canvas, legend)
  right.append(caption, table)
  host.append(left, right)
  let grid: Sample[][] = [],
    r = 0,
    i = 0,
    key: Measure = 'norm',
    base: Axis,
    y: Axis | undefined
  const x0 = 88,
    y0 = 24,
    w = 640,
    h = 396
  function setup(scan: Axis, axis: Axis | undefined, data: Sample[][]) {
    base = scan
    y = axis
    grid = data
    left.hidden = !y
    host.classList.toggle('oneAxis', !y)
    table.replaceChildren()
  }
  function draw() {
    if (!y) return
    const ctx = canvas.getContext('2d')!,
      dx = w / base.count,
      dy = h / y.count
    const values = grid
      .flatMap((line) => line.map((a) => a.reading?.[key]))
      .filter((x): x is number => x !== undefined)
    const scale = Math.max(...values.map(Math.abs)) || 1
    ctx.fillStyle = '#081522'
    ctx.fillRect(0, 0, 760, 480)
    grid.forEach((line, b) =>
      line.forEach((sample, a) => {
        const value = sample.reading?.[key]
        ctx.fillStyle =
          value === undefined
            ? '#f56a75'
            : value === 0
              ? '#203047'
              : value > 0
                ? '#54ddc4'
                : '#ffa560'
        ctx.globalAlpha =
          value === undefined || value === 0 ? 1 : 0.16 + 0.84 * Math.sqrt(Math.abs(value) / scale)
        ctx.fillRect(x0 + a * dx, y0 + h - (b + 1) * dy, dx + 0.3, dy + 0.3)
      }),
    )
    ctx.globalAlpha = 1
    const x = x0 + (i + 0.5) * dx,
      z = y0 + h - (r + 0.5) * dy
    ctx.fillStyle = '#ffffff88'
    ctx.fillRect(x - 1, y0, 2, h)
    ctx.fillRect(x0, z - 1, w, 2)
    ctx.strokeStyle = '#fff'
    ctx.lineWidth = 3
    ctx.strokeRect(x - dx / 2, z - dy / 2, dx, dy)
    ctx.font = '18px monospace'
    ctx.fillStyle = '#d1e6ff'
    ctx.textAlign = 'center'
    for (const j of [0, Math.floor(base.count / 2), base.count - 1])
      ctx.fillText(fmtScan(coordinate(base, j)), x0 + (j + 0.5) * dx, 445, 86)
    ctx.fillText(base.parameter, x0 + w / 2, 472)
    ctx.textAlign = 'right'
    for (const j of [0, Math.floor(y.count / 2), y.count - 1])
      ctx.fillText(fmtScan(coordinate(y, j)), x0 - 10, y0 + h - (j + 0.5) * dy + 6, 75)
    ctx.fillText(y.parameter, x0 - 8, 18, 80)
    legend.textContent =
      measures[key] +
      ' · teal + / amber − / navy zero / red unavailable · peak |value| ' +
      fmtScan(scale) +
      ' · square-root brightness'
  }
  canvas.onclick = (e) => {
    if (!y) return
    const rect = canvas.getBoundingClientRect(),
      u = (((e.clientX - rect.left) * 760) / rect.width - x0) / w,
      v = (((e.clientY - rect.top) * 480) / rect.height - y0) / h
    if (u >= 0 && u < 1 && v >= 0 && v < 1)
      select(y.count - 1 - Math.floor(v * y.count), Math.floor(u * base.count))
  }
  canvas.onkeydown = (e) => {
    const dir = (
      { ArrowLeft: [0, -1], ArrowRight: [0, 1], ArrowUp: [1, 0], ArrowDown: [-1, 0] } as Record<
        string,
        number[]
      >
    )[e.key]
    if (!dir) return
    e.preventDefault()
    e.stopPropagation()
    select(
      Math.max(0, Math.min(grid.length - 1, r + dir[0])),
      Math.max(0, Math.min(base.count - 1, i + dir[1])),
    )
  }
  function show(row: number, index: number, measure: Measure) {
    const rebuild = r !== row || key !== measure || !table.children.length
    r = row
    i = index
    key = measure
    if (rebuild) {
      caption.textContent =
        (y ? y.parameter + ' = ' + fmtScan(coordinate(y, r)) + ' · ' : '') +
        base.parameter +
        ' / ' +
        (measures[key] ?? 'Sample')
      table.replaceChildren(
        ...grid[r].map((a, j) => {
          const value = a.reading?.[key]
          const b = button(
            fmtScan(a.x) + '　 ' + (value === undefined ? '—' : fmtScan(value)),
            () => select(r, j),
            a.error || a.events.join(', ') || String(a.x),
          )
          if (a.events.length) b.append(tag('small', '', ' ◆'))
          return b
        }),
      )
    }
    Array.from(table.children).forEach((b, j) => b.setAttribute('aria-pressed', String(i === j)))
    const current = table.children[i] as HTMLElement
    if (
      current.offsetTop < table.scrollTop ||
      current.offsetTop + current.offsetHeight > table.scrollTop + table.clientHeight
    )
      table.scrollTop = current.offsetTop - table.clientHeight / 2
    draw()
  }
  return { setup, show }
}
