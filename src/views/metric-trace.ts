import { metricGeometry } from '../tensorscript/fields/metric-chart.ts'
type Geometry = ReturnType<typeof metricGeometry>
function numberAt(q: string) {
  const [a, b = 1] = q.split('/').map(Number)
  return a / b
}
const ink = ['#57e5cf', '#ffb862', '#bf9aff']
// The picture uses sample values only. Exact expression strings decide closure.
function diagram(samples: string[], result: string) {
  const points = [0]
  for (const q of samples) points.push(points.at(-1)! + numberAt(q))
  points[3] = numberAt(result)
  const lo = Math.min(...points),
    hi = Math.max(...points)
  const x = (v: number) => (hi === lo ? 270 : 44 + (452 * (v - lo)) / (hi - lo))
  let svg =
    '<svg viewBox="0 0 540 152" style="display:block;width:100%;background:#091626;border-radius:10px" role="img" aria-label="Cumulative divergence terms at the probe"><path stroke="#7392ae" stroke-dasharray="3 4" d="M' +
    x(0) +
    ' 8 V133"/>'
  for (let i = 0; i < 3; i++) {
    const a = x(points[i]),
      b = x(points[i + 1]),
      y = 27 + 42 * i,
      d = Math.sign(b - a)
    svg +=
      '<text x="10" y="' +
      (y + 4) +
      '" fill="' +
      ink[i] +
      '" font-size="13">' +
      (i + 1) +
      '</text><path d="M' +
      a +
      ' ' +
      y +
      ' H' +
      b +
      '" stroke="' +
      ink[i] +
      '" stroke-width="4"/>'
    if (Math.abs(a - b) > 12)
      svg += '<path d="M' + b + ' ' + y + ' l' + -10 * d + ' -6 v12 Z" fill="' + ink[i] + '"/>'
    else svg += '<circle cx="' + b + '" cy="' + y + '" r="4" fill="' + ink[i] + '"/>'
    if (i < 2) svg += '<path stroke="#64849e" d="M' + b + ' ' + y + ' v42" stroke-dasharray="3 3"/>'
  }
  return (
    svg +
    '<circle cx="' +
    x(points[3]) +
    '" cy="111" r="8" fill="none" stroke="#fff"/><text fill="#b4ccdf" font-size="12" y="146" text-anchor="middle" x="' +
    x(0) +
    '">0</text></svg>'
  )
}

export function renderMetric(root: HTMLElement, source: string, status: HTMLElement) {
  const r = metricGeometry(source),
    n = r.vars.length
  root.innerHTML = `<div style="overflow-wrap:anywhere">
<p data-domain></p><div data-chain class="controls"></div>
<div class="controls"><button data-prev>‹</button><strong data-label></strong><button data-next>Next ›</button><select data-slice aria-label="Component slice"></select></div>
<p data-formula style="color:#a7c6df"></p><div data-grid style="display:grid;gap:5px"></div>
<pre data-entry style="white-space:pre-wrap;overflow-wrap:anywhere;max-height:140px;overflow:auto"></pre>
<div class="controls" data-probe><strong>Point</strong></div><small data-sample></small>
</div>`
  const q = (s: string) => root.querySelector<HTMLElement>('[data-' + s + ']')!
  const slice = q('slice') as HTMLSelectElement
  const pass = r.compatible && r.closed && r.contracted
  status.style.color = pass ? '#67e6ca' : '#ffc073'
  status.textContent =
    (r.compatible ? '∇g = 0' : 'Compatibility failed') +
    '   ·   ' +
    (r.contracted ? 'div Ric = ½ dS' : 'Contracted identity failed') +
    '   ·   div ' +
    (r.target === 'einstein' ? 'G' : 'Ric') +
    (r.closed ? ' = 0' : ' ≠ 0 as a field')
  q('domain').textContent = 'Regular chart · det g = ' + r.determinant + ' ≠ 0'
  let sampled: Geometry | undefined,
    step = 7,
    offset = 0
  const coords = r.vars.map((v, i) => {
    const label = document.createElement('label'),
      input = document.createElement('input')
    input.type = 'number'
    input.min = '-100'
    input.max = '100'
    input.step = '1'
    input.style.width = '62px'
    input.value = i ? '1' : '2'
    input.onchange = probe
    label.append(v + ' ', input)
    q('probe').append(label)
    return input
  })
  const buttons = r.nodes.map((node, i) => {
    const b = document.createElement('button')
    b.textContent = node.name
    b.onclick = () => select(i)
    q('chain').append(b)
    return b
  })
  function probe() {
    sampled = undefined
    try {
      sampled = metricGeometry(
        source,
        coords.map((c) => c.valueAsNumber),
      )
      q('sample').textContent =
        'Exact sample at (' + sampled.point!.join(', ') + ') · teal positive, amber negative'
    } catch (e) {
      q('sample').textContent = String(e)
    }
    draw()
  }
  const index = (k: number, rank: number) =>
    Array.from({ length: rank }, (_, i) => r.vars[Math.floor(k / n ** (rank - 1 - i)) % n])
  function select(i: number) {
    step = i
    buttons.forEach((b, j) => b.classList.toggle('active', j === step))
    const node = r.nodes[i],
      rank = node.slots.length
    offset = Math.max(
      0,
      node.components.findIndex((s) => s !== '0'),
    )
    slice.replaceChildren()
    slice.hidden = rank < 3
    if (rank >= 3) {
      for (let k = 0; k < n ** (rank - 2); k++)
        slice.add(new Option('First indices · ' + index(k, rank - 2).join(', ')))
      slice.selectedIndex = Math.floor(offset / (n * n))
    }
    draw()
  }
  function draw() {
    const node = r.nodes[step],
      rank = node.slots.length,
      grid = q('grid')
    const start = Math.floor(offset / (n * n)) * n * n
    q('label').textContent = step + 1 + ' / ' + r.nodes.length + ' · ' + node.name
    q('formula').textContent = node.formula
    grid.replaceChildren()
    grid.style.gridTemplateColumns = 'repeat(' + (rank ? n : 1) + ',minmax(0,1fr))'
    node.components.slice(start, start + n * n).forEach((c, i) => {
      const b = document.createElement('button'),
        k = start + i,
        at = sampled?.nodes[step].values?.[k]
      const v = at ? numberAt(at) : 0
      b.textContent = c
      b.title = node.name + '[' + index(k, rank).join(', ') + '] = ' + c
      b.style.cssText =
        'padding:9px 4px;font:13px monospace;white-space:nowrap;min-width:0;overflow:hidden;text-overflow:ellipsis;background:' +
        (v > 0 ? '#125958' : v < 0 ? '#68412b' : '#142436')
      if (offset === k) b.style.outline = '2px solid #ffd18a'
      b.onclick = () => {
        offset = k
        draw()
      }
      grid.append(b)
    })
    q('entry').textContent =
      node.name +
      (rank ? '[' + index(offset, rank).join(', ') + ']' : '') +
      ' = ' +
      node.components[offset] +
      (sampled ? '   ·   at point ' + sampled.nodes[step].values![offset] : '')
  }
  slice.onchange = () => {
    offset = slice.selectedIndex * n * n
    draw()
  }
  q('prev').onclick = () => select((step + r.nodes.length - 1) % r.nodes.length)
  q('next').onclick = () => select((step + 1) % r.nodes.length)
  select(step)
  probe()
  return { r, coords, select, probe, getSample: () => sampled }
}

export function divergenceView(root: HTMLElement, trace: ReturnType<typeof renderMetric>) {
  const { r, coords, getSample } = trace
  root.innerHTML = `<div class="controls"><strong data-title></strong><select data-axis aria-label="Divergence component"></select></div>
<p>∇ᵢTⁱⱼ = ∂ᵢTⁱⱼ + Γⁱᵢₖ Tᵏⱼ − Γᵏᵢⱼ Tⁱₖ</p><div data-plot></div><div data-list></div>
<pre data-balance style="white-space:pre-wrap;overflow-wrap:anywhere;max-height:180px;overflow:auto"></pre>
<small>Arrows accumulate the three terms at the selected point. The ring marks their sum. The symbolic check uses every polynomial coefficient on the regular chart.</small>`
  const axis = root.querySelector<HTMLSelectElement>('[data-axis]')!
  const q = (s: string) => root.querySelector<HTMLElement>('[data-' + s + ']')!
  q('title').textContent = 'Divergence · ' + (r.target === 'einstein' ? 'Einstein' : 'Ricci')
  r.vars.forEach((v) => axis.add(new Option('j = ' + v)))
  function draw() {
    const j = axis.selectedIndex,
      a = getSample(),
      values = a?.samples?.[j]
    const plot = q('plot'),
      list = q('list')
    plot.replaceChildren()
    list.replaceChildren()
    if (values && a) plot.innerHTML = diagram(values, a.nodes.at(-1)!.values![j])
    else plot.textContent = 'Choose a regular point to draw the arrows.'
    r.parts[j].forEach((expr, i) => {
      const row = document.createElement('div')
      row.style.cssText =
        'margin:8px 0;overflow-wrap:anywhere;max-height:88px;overflow:auto;font:13px/1.5 monospace;color:' +
        ink[i]
      row.textContent =
        i +
        1 +
        ' · ' +
        ['Partial', 'Upper slot', 'Lower slot'][i] +
        '   ' +
        expr +
        (values ? '   →   ' + values[i] : '')
      list.append(row)
    })
    q('balance').textContent =
      'Sum = ' +
      r.nodes.at(-1)!.components[j] +
      '\n\ndiv Ric = ' +
      r.ricciDivergence[j] +
      '\n½ dS    = ' +
      r.halfGradient[j]
  }
  axis.onchange = draw
  coords.forEach((c) => c.addEventListener('change', draw))
  draw()
}
