import { field, charts, readChart } from '../geometry/fields.ts'
import { el, button, choose, download } from './ui.ts'
export function fields(box: HTMLElement) {
  const area = el('div'),
    controls = el('div'),
    result = el('pre'),
    scene = el('div'),
    drawing = el('div')
  area.className = 'duo'
  const chart = choose(Object.keys(charts), load)
  const inputs = ['x', 'y', 'z', 'Xᵘ', 'Xᵛ', 'αᵤ', 'αᵥ'].map((label) => {
    const item = el('label', label),
      input = document.createElement('input')
    input.style.width = '80%'
    input.onchange = paint
    item.style.display = 'block'
    item.append(input)
    controls.append(item)
    return input
  })
  const sliders = ['u', 'v', 't', 'Orbit'].map((title, i) => {
    const l = el('label', title),
      x = document.createElement('input')
    x.type = 'range'
    x.min = '-1'
    x.max = '1'
    x.step = '.01'
    x.value = ['.5', '.2', '0', '.18'][i]
    l.append(x)
    scene.append(l)
    x.oninput = paint
    return x
  })
  function load() {
    inputs.forEach((x, i) => (x.value = charts[chart.value as keyof typeof charts][i]))
    paint()
  }
  function paint() {
    try {
      const [u, v, t, turn] = sliders.map((x) => +x.value),
        a = Math.PI * turn,
        c = Math.cos(a),
        s = Math.sin(a)
      const F = field(
          inputs.map((x) => x.value),
          t,
        ),
        r = F.sample(u, v)
      const proj = ([x, y, z]: number[]) => [c * x - s * y, 0.56 * (s * x + c * y) - 0.83 * z]
      let extent = 1e-6
      const paths: { points: number[][]; color: string; width: number }[] = []
      function path(points: number[][], color: string, width: number) {
        const screen = points.map(proj)
        extent = Math.max(extent, ...screen.flat().map(Math.abs))
        paths.push({ points: screen, color, width })
      }
      for (let i = -10; i <= 10; i++) {
        const row = Array.from({ length: 57 }, (_, j) => j / 28 - 1)
        path(
          row.map((w) => F.pos(i / 10, w)),
          '#395976',
          1,
        )
        path(
          row.map((w) => F.pos(w, i / 10)),
          '#395976',
          1,
        )
      }
      const arrows: number[][][] = []
      for (let i = -4; i <= 4; i++)
        for (let j = -4; j <= 4; j++) {
          const q = F.sample(i / 5, j / 5)
          if (Math.hypot(...q.vector) < 1e-9) continue
          arrows.push(
            [q.pos, q.pos.map((x, k) => x + (q.vector[k] * 0.095) / Math.hypot(...q.vector))].map(
              proj,
            ),
          )
        }
      path(F.flow(u, v), '#ffc578', 3)
      const pt = ([x, y]: number[]) =>
        [250 + (222 * x) / extent, 250 + (222 * y) / extent].join(',')
      const [cx, cy] = pt(proj(r.pos)).split(',')
      drawing.innerHTML =
        '<svg viewBox="0 0 500 500" style="display:block;width:100%;max-height:44vh;background:#081422" role="img" aria-label="Projected surface with cyan tangents and gold integral curve"><defs><marker id="vfTip" markerWidth="5" markerHeight="5" refX="4" refY="2" orient="auto"><path d="M0 0L4 2L0 4Z" fill="#61ecdb"/></marker></defs>' +
        paths
          .map(
            (p) =>
              '<polyline fill="none" stroke="' +
              p.color +
              '" stroke-width="' +
              p.width +
              '" points="' +
              p.points.map(pt).join(' ') +
              '"/>',
          )
          .join('') +
        arrows
          .map(
            (v) =>
              '<polyline stroke="#61ecdb" stroke-width="1.6" marker-end="url(#vfTip)" points="' +
              v.map(pt).join(' ') +
              '"/>',
          )
          .join('') +
        '<circle fill="white" cx="' +
        cx +
        '" cy="' +
        cy +
        '" r="5"/></svg>'
      const pair = (v: number[]) => v.map((x) => +x.toPrecision(5)).join(', ')
      result.textContent =
        '(u,v,t) = ' +
        pair([u, v, t]) +
        '\nArea density = ' +
        r.area.toPrecision(5) +
        '\ndα = ' +
        r.exterior.toPrecision(5) +
        ' du ∧ dv\nLie derivative = (' +
        pair(r.lie) +
        ')\nd(ιX α) + ιX dα = (' +
        pair(r.cartan) +
        ')\nResidual = ' +
        r.error.toExponential(2)
    } catch (e) {
      drawing.replaceChildren()
      result.textContent = (e as Error).message
    }
  }
  const file = document.createElement('input')
  file.type = 'file'
  file.accept = '.json'
  file.hidden = true
  file.onchange = async () => {
    const f = file.files?.[0]
    file.value = ''
    if (!f) return
    try {
      if (f.size > 16000) throw Error('Chart exceeds 16 KB.')
      const data = readChart(JSON.parse(await f.text()))
      inputs.forEach((x, i) => (x.value = data.expressions[i]))
      sliders.forEach((x, i) => (x.value = String(data.sliders[i])))
      chart.selectedIndex = -1
      paint()
    } catch (e) {
      result.textContent = (e as Error).message
    }
  }
  controls.prepend(
    chart,
    file,
    button('Open chart', () => file.click()),
  )
  scene.prepend(drawing)
  scene.append(result)
  controls.append(
    button('Evaluate', paint),
    button('Save chart', () =>
      download(
        'chart.json',
        JSON.stringify({
          expressions: inputs.map((x) => x.value),
          sliders: sliders.map((x) => +x.value),
        }),
      ),
    ),
  )
  area.append(controls, scene)
  box.append(
    el('h2', 'Fields on a surface'),
    el(
      'p',
      'Edit a chart, vector field X and one-form α using u, v and t. Cyan arrows show tangent direction. The gold curve follows X from the white probe until the chart boundary or step limit.',
    ),
    area,
    el(
      'small',
      'Coordinates range from −1 to 1. Central differences use h = 10⁻⁵ and sample just beyond the boundary. Agreement tests Cartan’s formula numerically.',
    ),
  )
  load()
}
