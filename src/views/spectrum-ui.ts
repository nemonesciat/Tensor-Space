import type { NodeResult } from '../schematic/schematic.ts'
import { analyze, compressionSource, reconstruct } from '../schematic/spectrum.ts'
import { historyMap } from './history-map.ts'

const fmt = (v: number) => String(+v.toPrecision(5))
function item<K extends keyof HTMLElementTagNameMap>(
  parent: HTMLElement,
  tag: K,
  text = '',
  style = '',
) {
  const node = document.createElement(tag)
  node.textContent = text
  node.className = style
  parent.append(node)
  return node
}

export function spectrumPanel(
  node: NodeResult,
  source: string,
  t: number,
  insert: (code: string, name: string) => string,
) {
  const axes = node.axes!,
    sizes = axes.sizes
  const panel = document.createElement('dialog')
  panel.id = 'spectra'
  panel.setAttribute('aria-label', 'Tensor spectroscopy')
  document.getElementById('bench')!.append(panel)
  panel.onclose = () => panel.remove()
  const head = item(panel, 'div', '', 'controls')
  item(
    head,
    'strong',
    'Tensor spectroscopy · ' + node.name + '  /  ' + sizes.join(' × ') + '  /  t = ' + fmt(t),
  )
  item(head, 'button', 'Close').onclick = () => panel.close()
  panel.showModal()
  try {
    const data = analyze(axes, node.value)
    const rank = data.map((d) => d.rank)
    item(
      panel,
      'small',
      'Multilinear rank (' +
        rank.join(', ') +
        ') · σ > 10⁻¹⁰ σ₁ per slot · Euclidean coordinates. Choose a bar to keep directions through it.',
    )
    const presets = item(panel, 'div', '', 'controls')
    const two = sizes.map((n) => Math.min(2, n))
    let keep = two.slice()
    function preset(label: string, ks: number[]) {
      item(presets, 'button', label).onclick = () => {
        keep = ks.slice()
        paint()
      }
    }
    preset('First slot only', [two[0], ...sizes.slice(1)])
    preset('Two per slot', two)
    preset(
      'Leading only',
      sizes.map(() => 1),
    )
    preset('Numerical rank', rank)
    preset('Full', sizes)
    const slots = item(panel, 'div', '', 'slots')
    const controls = data.map(({ modes }, i) => {
      const card = item(slots, 'section')
      const label = item(card, 'strong')
      const bars = item(card, 'div', '', 'bars')
      const direction = item(card, 'code')
      function show(j: number) {
        const m = modes[j]
        direction.textContent = 'u' + (j + 1) + ' = (' + m.unit.map(fmt).join(', ') + ')'
      }
      const buttons = modes.map(({ sigma }, j) => {
        const b = item(bars, 'button', String(j + 1))
        b.style.setProperty('--height', (100 * sigma) / (modes[0].sigma || 1) + '%')
        b.title = axes.labels[i] + ' · σ' + (j + 1) + ' = ' + fmt(sigma)
        b.setAttribute('aria-label', b.title + ' · keep ' + (j + 1))
        b.onfocus = b.onpointerenter = () => show(j)
        b.onclick = () => {
          keep[i] = j + 1
          paint()
        }
        return b
      })
      const slider = item(card, 'input')
      slider.type = 'range'
      slider.setAttribute('aria-label', 'Directions kept for ' + axes.labels[i])
      slider.min = '0'
      slider.max = String(sizes[i])
      slider.oninput = () => {
        keep[i] = slider.valueAsNumber
        paint()
      }
      item(card, 'small', 'σ  ' + modes.map((m) => fmt(m.sigma)).join(' · '))
      const tail = item(card, 'div')
      return (cost: number) => {
        label.textContent = axes.labels[i] + '  ·  ' + keep[i] + ' / ' + sizes[i] + ' kept'
        slider.value = String(keep[i])
        buttons.forEach((b, j) => b.setAttribute('aria-pressed', String(j < keep[i])))
        show(Math.max(0, keep[i] - 1))
        tail.textContent = 'Discarded norm  ' + fmt(cost)
      }
    })
    const stats = item(panel, 'div', '', 'stats')
    stats.setAttribute('aria-live', 'polite')
    const notice = item(panel, 'div')
    notice.setAttribute('role', 'status')
    const map = item(panel, 'div')
    const actions = item(panel, 'div', '', 'controls')
    const apply = item(actions, 'button', 'Insert reconstruction + residual', 'on')
    const code = item(actions, 'code')
    const error = item(panel, 'div')
    error.setAttribute('role', 'alert')
    function paint() {
      const r = reconstruct(axes, node.value, data, keep)
      controls.forEach((update, i) => update(r.tails[i]))
      stats.replaceChildren()
      function metric(label: string, value: string) {
        const cell = item(stats, 'div')
        item(cell, 'small', label)
        item(cell, 'strong', value)
      }
      metric('Kept dimensions', '(' + keep.join(', ') + ')')
      metric('Energy retained', r.energy === null ? 'Zero input' : fmt(100 * r.energy) + '%')
      metric('Measured ‖T − T̂‖F', fmt(r.error))
      if (keep.filter((k, i) => k !== sizes[i]).length <= 1) metric('Predicted error', fmt(r.upper))
      else metric('Predicted bounds', fmt(r.lower) + ' – ' + fmt(r.upper))
      const repeated = data.filter((d) =>
        d.modes.some((m, j) => j > 0 && d.modes[j - 1].sigma - m.sigma <= d.tolerance),
      )
      notice.textContent = r.ties.length
        ? 'Cut through tied or nearly tied directions in ' +
          r.ties.join(', ') +
          '. The retained subspace can depend on the basis.'
        : repeated.length
          ? 'Repeated or close singular values. Individual directions may rotate within their subspace.'
          : ''
      const witness = r.residual.reduce(
        (p, v, i) => (Math.abs(v) > Math.abs(r.residual[p]) ? i : p),
        0,
      )
      historyMap(map, axes, node.value, r.values, r.residual, witness, [
        'Original',
        'Reconstruction',
        'Residual',
      ])
      code.textContent = 'compress(' + [node.name, ...keep].join(',') + ')'
      error.textContent = ''
    }
    apply.onclick = () => {
      const draft = compressionSource(source, node.name, keep)
      const reason = insert(draft.code, draft.name)
      if (reason) error.textContent = reason
      else panel.close()
    }
    paint()
  } catch (e) {
    item(panel, 'p', String(e))
  }
}
