import { execution, reading, sweep, sumTrace } from '../schematic/instruments.ts'
import { el, button, choose, heat, download, type Session } from './ui.ts'
export function debuggerView(box: HTMLElement, { nodes, node, t, source }: Session) {
  const steps = execution(nodes),
    panel = el('div'),
    plot = el('div')
  const paths = steps.map((s) => s.path),
    menu = choose(paths, select),
    stop = choose(paths, () => {}),
    index = document.createElement('input')
  index.type = 'number'
  index.min = '1'
  index.value = '1'
  index.style.width = '88px'
  index.oninput = render
  menu.value = node.name
  stop.value = paths.at(-1)!
  function select() {
    index.value = '1'
    render()
  }
  function move(i: number) {
    menu.selectedIndex = Math.max(0, Math.min(i, steps.length - 1))
    select()
  }
  function render() {
    plot.replaceChildren()
    const { node: n, scope, path } = steps[menu.selectedIndex]
    index.max = String(n.value.length)
    const k = +index.value - 1
    panel.replaceChildren()
    try {
      const r = reading(n, k)
      panel.append(
        el(
          'pre',
          path +
            ' = ' +
            n.body +
            '\n' +
            n.kind +
            ' · t = ' +
            t +
            ' · inputs ' +
            (n.deps.join(', ') || '—') +
            '\n' +
            Object.entries(r)
              .map(([key, v]) => key + '   ' + v.toPrecision(6))
              .join('     '),
        ),
      )
      const terms = sumTrace(n, scope, k)
      if (terms.length)
        panel.append(
          el(
            'pre',
            terms.map((x) => x.term + ' = ' + x.value).join('\n') +
              '\nSum = ' +
              terms.reduce((a, b) => a + b.value, 0),
          ),
        )
      const view = el('div')
      if (n.value.length <= 256) {
        heat(
          view,
          n.value,
          n.kind === 'map' ? 3 : (n.axes?.sizes.at(-1) ?? Math.min(9, n.value.length)),
        )
        const cell = view.querySelectorAll('span')[k]
        cell.style.outline = '2px solid #ffbf69'
        panel.append(view)
      }
      panel.append(
        button('Sweep t from −2 to 2', () => {
          const rows = sweep(source, path, k)
          plot.replaceChildren()
          const bad = rows.find((x) => 'error' in x)
          if (bad) plot.append(el('p', 'First failed sample at ' + bad.t + ' · ' + bad.error))
          for (const key of Object.keys(r)) {
            const values = rows.map((x) => ('error' in x ? undefined : Number(Reflect.get(x, key))))
            const peak = Math.max(
              0,
              ...values
                .filter((v): v is number => typeof v === 'number' && Number.isFinite(v))
                .map(Math.abs),
            )
            const strip = el('div')
            strip.style.cssText =
              'height:72px;display:flex;gap:2px;background:#081422;align-items:center'
            values.forEach((v, i) => {
              const bar = el('span')
              bar.title = 't = ' + rows[i].t + ' · ' + key + ' = ' + (v ?? 'undefined')
              bar.style.cssText =
                'flex:1;background:' +
                (v == null ? '#ee597a' : v < 0 ? '#ffba71' : '#69e4eb') +
                ';height:' +
                (v == null ? 100 : 2 + (96 * Math.abs(v)) / (peak || 1)) +
                '%'
              strip.append(bar)
            })
            plot.append(el('p', key + ' · absolute height · peak ' + peak.toPrecision(5)), strip)
          }
          plot.append(
            button('Export readings', () =>
              download('readings.json', JSON.stringify({ path, component: k + 1, rows }, null, 2)),
            ),
          )
        }),
      )
    } catch (e) {
      panel.textContent = (e as Error).message
    }
  }
  box.append(
    el('h2', 'Diagram debugger'),
    el(
      'p',
      'Step through dependencies, including compound calls. Set a destination and jump to that breakpoint in the evaluated graph. Components use one-based flat row order.',
    ),
    button('←', () => move(menu.selectedIndex - 1)),
    menu,
    button('→', () => move(menu.selectedIndex + 1)),
    el('span', ' Break at '),
    stop,
    button('Jump', () => move(stop.selectedIndex)),
    el('span', ' Component '),
    index,
    panel,
    el(
      'small',
      'Sweeps sample 41 values. Cyan is nonnegative, amber negative and red undefined. Hover a bar to read it.',
    ),
    plot,
  )
  render()
}
