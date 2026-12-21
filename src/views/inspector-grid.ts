import type { inspectField } from '../tensorscript/fields/inspector.ts'
type Study = ReturnType<typeof inspectField>
export const fmt = (x: number) => String(+x.toPrecision(5))
export function compareGrid(
  root: HTMLElement,
  { plan, results }: Study,
  move: (probe: number, p: number[]) => void,
  drop: (i: number) => void,
) {
  const {
    vars,
    axes: [u, v],
    radius,
    order,
  } = plan
  let peak = 0,
    error = 0
  for (const r of results)
    for (const row of r.grid)
      for (const cell of row) {
        peak = Math.max(peak, Math.abs(cell.actual), Math.abs(cell.approx))
        error = Math.max(error, Math.abs(cell.residual))
      }
  root.replaceChildren()
  results.forEach(({ name, point, values, grid, errors, terms }, index) => {
    const panel = document.createElement('section')
    panel.style.cssText =
      'min-width:0;padding:12px;border:1px solid #29445b;background:#0b1827;border-radius:12px'
    panel.innerHTML = `<div class="controls"><strong></strong><button>Remove</button></div><div class="controls coords"></div>
 <div class="maps" style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:7px;margin:10px 0"></div>
 <small style="display:block;min-height:34px"></small>
 <div class="orders" style="display:grid;gap:4px"></div>
 <details><summary>Polynomial and center values</summary><pre style="white-space:pre-wrap;overflow-wrap:anywhere"></pre></details>`
    root.append(panel)
    panel.querySelector('strong')!.textContent = name + ' · max |error| ' + fmt(errors[order])
    const remove = panel.querySelector('button')!
    remove.disabled = results.length === 1
    remove.onclick = () => drop(index)
    vars.forEach((x, i) => {
      const label = document.createElement('label'),
        input = document.createElement('input')
      input.type = 'number'
      input.min = '-1000'
      input.max = '1000'
      input.step = 'any'
      input.value = String(point[i])
      input.style.width = '85px'
      input.onchange = () => {
        const p = point.slice()
        p[i] = input.valueAsNumber
        move(index, p)
      }
      label.append(x + ' ', input)
      panel.querySelector('.coords')!.append(label)
    })
    const read = panel.querySelector('small')!
    function show(x: number, y: number) {
      const p = grid[y][x]
      read.textContent =
        vars[u] +
        ' ' +
        fmt(point[u] + ((x - 8) * radius) / 8) +
        ' · ' +
        vars[v] +
        ' ' +
        fmt(point[v] + ((y - 8) * radius) / 8) +
        '　f ' +
        fmt(p.actual) +
        '　T ' +
        fmt(p.approx) +
        '　Δ ' +
        fmt(p.residual)
    }
    show(8, 8)
    for (const key of ['actual', 'approx', 'residual'] as const) {
      const block = document.createElement('div'),
        canvas = document.createElement('canvas'),
        ctx = canvas.getContext('2d')!
      const scale = key === 'residual' ? error : peak
      const title = key === 'actual' ? 'Field' : key === 'approx' ? 'Taylor ' + order : 'Residual'
      canvas.width = canvas.height = 340
      canvas.style.cssText =
        'display:block;width:100%;height:auto;aspect-ratio:1;cursor:crosshair;border-radius:6px;margin-top:5px'
      canvas.setAttribute('aria-label', name + ' ' + title)
      block.append(title, canvas)
      panel.querySelector('.maps')!.append(block)
      grid.forEach((row, y) =>
        row.forEach((cell, x) => {
          const value = cell[key],
            t = scale ? Math.abs(value) / scale : 0
          ctx.fillStyle = '#101e30'
          ctx.fillRect(x * 20, (16 - y) * 20, 20, 20)
          ctx.fillStyle = value >= 0 ? '#55eed0' : '#ffa363'
          ctx.globalAlpha = t
          ctx.fillRect(x * 20, (16 - y) * 20, 20, 20)
          ctx.globalAlpha = 1
        }),
      )
      ctx.strokeStyle = 'white'
      ctx.lineWidth = 3
      ctx.strokeRect(161, 161, 18, 18)
      function hit(e: MouseEvent) {
        const box = canvas.getBoundingClientRect(),
          cell = (f: number) => Math.max(0, Math.min(16, Math.floor(f * 17)))
        return [
          cell((e.clientX - box.left) / box.width),
          16 - cell((e.clientY - box.top) / box.height),
        ] as const
      }
      canvas.onmousemove = (e) => show(...hit(e))
      canvas.onmouseleave = () => show(8, 8)
      canvas.onclick = (e) => {
        const [x, y] = hit(e),
          p = point.slice()
        p[u] += ((x - 8) * radius) / 8
        p[v] += ((y - 8) * radius) / 8
        move(index, p)
      }
    }
    const max = Math.max(...errors)
    errors.forEach((z, k) => {
      const line = document.createElement('div')
      line.style.cssText =
        'display:grid;align-items:center;grid-template-columns:38px 1fr 98px;gap:8px;font:12px monospace'
      const bar = document.createElement('i')
      bar.style.cssText =
        'height:5px;border-radius:3px;background:' +
        (k === order ? '#ffc879' : '#488497') +
        ';width:' +
        (max ? (100 * z) / max : 0) +
        '%'
      line.append('T' + k, bar, fmt(z))
      panel.querySelector('.orders')!.append(line)
    })
    const label = (a: string, n: number) => (n ? ' Δ' + a + (n > 1 ? '^' + n : '') : '')
    panel.querySelector('pre')!.textContent =
      terms.map((t) => fmt(t.coefficient) + label(vars[u], t.i) + label(vars[v], t.j)).join('\n') +
      '\n\nCenter · row-major\n' +
      values.map(fmt).join('  ')
  })
  return { peak, error }
}
