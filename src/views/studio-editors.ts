import type { NodeResult } from '../schematic/schematic.ts'
import { componentPlane, viewPlan, type ViewShape } from '../tensorscript/fields/views.ts'
import type { Tab, Desk } from '../project/studio.ts'
import { field, direction, drawField } from './studio-field.ts'
export function tag<K extends keyof HTMLElementTagNameMap>(kind: K, cls = '', label = '') {
  const el = document.createElement(kind)
  el.className = cls
  el.textContent = label
  return el
}
export function button(label: string, run: () => void, title = label) {
  const b = tag('button', '', label)
  b.title = title
  b.setAttribute('aria-label', title)
  b.onclick = run
  return b
}
export function menu(title: string, items: string[], value: string, run: (v: string) => void) {
  const s = tag('select')
  s.title = title
  s.setAttribute('aria-label', title)
  for (const item of items) s.add(new Option(item, item))
  s.value = value
  s.onchange = () => {
    const v = s.value
    s.value = value
    run(v)
  }
  return s
}
const fmt = (v: number) => String(+v.toPrecision(5))
export function describe(n: NodeResult) {
  const sizes =
    n.axes?.sizes ??
    (n.kind === 'map'
      ? [3, 3]
      : n.kind === 'scalar'
        ? []
        : n.kind === 'bilinear'
          ? [3, 3, 3]
          : [n.value.length])
  const shape: ViewShape = {
    kind: n.kind === 'function' || n.kind === 'bilinear' ? 'array' : n.kind,
    axes: sizes.map((size, i) => ({ size, label: n.axes?.labels[i] || 'ijklmnop'[i] })),
    frame: !n.axes && (n.kind === 'map' || n.kind === 'vector') ? 'euclidean3' : 'components',
    unit: n.annotation?.unit || '1',
  }
  return viewPlan(shape, n.value.length)
}
export function content(
  box: HTMLElement,
  n: NodeResult,
  nodes: NodeResult[],
  t: Tab,
  d: Desk,
  select: (s: string) => void,
  edit: undefined | (() => void),
  refresh: () => void,
) {
  const title = tag('div', 'sdLine'),
    v = n.value
  title.append(tag('b', '', n.name), tag('small', '', n.kind + '  ·  ' + n.op))
  if (edit) title.append(button('Edit matrix', edit))
  box.append(title)
  if (t.view === 'Expression') {
    box.append(
      tag('pre', 'sdFormula', n.name + ' = ' + n.body),
      tag('p', '', n.help),
      tag('small', '', 'Source line ' + n.line),
    )
    return
  }
  if (t.view === 'Schematic') {
    const graph = tag('div', 'sdGraph')
    for (const [i, list] of [
      nodes.filter((a) => n.deps.includes(a.name)),
      [n],
      nodes.filter((a) => a.deps.includes(n.name)),
    ].entries()) {
      const col = tag('div')
      col.append(tag('small', '', ['Inputs', 'Object', 'Used by'][i]))
      for (const a of list) col.append(button(a.name + ' · ' + a.op, () => select(a.name)))
      if (i) graph.append(tag('span', '', '→'))
      graph.append(col)
    }
    box.append(graph)
    return
  }
  if (!v.length) {
    box.append(tag('p', '', 'No numeric entries. Choose Expression to inspect this definition.'))
    return
  }
  const plan = describe(n)
  if (t.view === 'Measures') {
    const stats = [
      ['Entries', String(v.length)],
      ['Component norm', fmt(Math.hypot(...v))],
      ['Unit', plan.shape.unit],
      ['Largest |entry|', fmt(Math.max(...v.map(Math.abs)))],
    ]
    if (n.kind === 'map') {
      const [a, b, c, e, f, g, h, i, j] = v
      stats.push(
        ['Trace', fmt(a + f + j)],
        ['Determinant', fmt(a * (f * j - g * i) - b * (e * j - g * h) + c * (e * i - f * h))],
      )
    }
    for (const [k, x] of stats) {
      const row = tag('div', 'sdStat')
      row.append(tag('span', '', k), tag('b', '', x))
      box.append(row)
    }
    return
  }
  if (t.view === 'Components') {
    t.prefix = plan.leading.map((a, i) => Math.min(a.size, t.prefix[i] || 1))
    const { values, columns } = componentPlane(plan.shape, v, t.prefix)
    const axes = tag('div', 'sdLine')
    axes.append(
      tag(
        'small',
        '',
        plan.shape.axes.map((a) => a.label + ' × ' + a.size).join('   ·   ') || 'Scalar',
      ),
    )
    plan.leading.forEach((a, i) =>
      axes.append(
        menu(
          'Slice ' + a.label,
          Array.from({ length: a.size }, (_, k) => a.label + ' = ' + (k + 1)),
          a.label + ' = ' + t.prefix[i],
          (s) => {
            t.prefix[i] = Number(s.split(' = ')[1])
            refresh()
          },
        ),
      ),
    )
    const grid = tag('div', 'sdMatrix'),
      out = tag('output', 'sdValue', 'Select an entry for full precision')
    grid.style.gridTemplateColumns = 'repeat(' + columns + ',minmax(66px,1fr))'
    const max = Math.max(...values.map(Math.abs)) || 1
    values.forEach((x, i) => {
      const indices = [...t.prefix, Math.floor(i / columns) + 1, (i % columns) + 1].slice(
        2 - Math.min(2, plan.shape.axes.length),
      )
      const name = n.name + '[' + indices.join(', ') + '] = ' + x
      const b = button(
        fmt(x),
        () => {
          out.textContent = name
        },
        name,
      )
      b.style.background =
        'rgba(' +
        (x < 0 ? '241,140,82' : '29,201,181') +
        ',' +
        (0.055 + (0.38 * Math.abs(x)) / max) +
        ')'
      grid.append(b)
    })
    box.append(axes, grid, out)
    if (!plan.geometry && n.kind === 'map') {
      const u = direction(d.lon, d.lat)
      box.append(tag('div', 'sdValue', n.name + 'u = (' + field(n, u).map(fmt).join(', ') + ')'))
    }
    return
  }
  if (plan.geometry) {
    box.append(
      tag('p', '', plan.geometry),
      button('Show components', () => {
        t.view = 'Components'
        refresh()
      }),
    )
    return
  }
  const canvas = tag('canvas'),
    foot = tag('div', 'sdFoot'),
    u = direction(d.lon, d.lat),
    f = field(n, u)
  const probe = (lon: number, lat: number) => {
    d.lon = lon
    d.lat = lat
    refresh()
  }
  canvas.tabIndex = 0
  canvas.setAttribute('aria-label', 'Pick a direction with the arrow keys or click')
  canvas.onkeydown = (e) => {
    const step = PI / 36
    if (!e.key.startsWith('Arrow')) return
    e.preventDefault()
    const x = d.lon + (e.key === 'ArrowLeft' ? -step : e.key === 'ArrowRight' ? step : 0)
    probe(
      Math.atan2(Math.sin(x), Math.cos(x)),
      Math.max(
        -PI / 2,
        Math.min(PI / 2, d.lat + (e.key === 'ArrowUp' ? step : e.key === 'ArrowDown' ? -step : 0)),
      ),
    )
  }
  const PI = Math.PI
  if (t.view === 'Sphere')
    title.append(
      button('Fit', () => {
        t.pitch = 0.32
        t.yaw = -0.47
        t.zoom = 1
        refresh()
      }),
      button(
        'Center',
        () => {
          t.yaw = -d.lon
          t.pitch = Math.min(1.57, Math.max(-1.57, d.lat))
          refresh()
        },
        'Center on probe',
      ),
    )
  foot.append(
    tag(
      'div',
      'sdRamp',
      !v.some(Boolean)
        ? 'Zero field · ‖F‖ = 0'
        : (n.kind === 'vector' ? 'Constant v' : 'F(u) = ' + n.name + 'u') +
            '   ·   ‖F‖ / ‖' +
            n.name +
            '‖   0 ▰ 1',
    ),
    tag('div', '', 'u = (' + u.map(fmt).join(', ') + ')   ·   ‖F‖ = ' + fmt(Math.hypot(...f))),
    tag(
      'small',
      '',
      t.view === 'Chart'
        ? 'Longitude × latitude · poles stretched · click to probe'
        : 'Unit sphere · drag to orbit · wheel to zoom · click to probe',
    ),
  )
  box.classList.add('sdVisual')
  box.append(canvas, foot)
  return drawField(canvas, n, t, d, probe)
}
