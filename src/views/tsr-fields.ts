import { inspectionSource } from '../tensorscript/fields/inspector.ts'
import { type FieldProgram, sampleField } from '../tensorscript/fields/calculus.ts'
import { jumpToLine } from './tsr-calls.ts'

const side = 320,
  inset = 20,
  span = side - inset * 2
const pixel = (x: number) => side / 2 + (x * span) / 4
const coordinate = (x: number) =>
  Math.max(-2, Math.min(2, Math.round(((x - side / 2) * 400) / span) / 100))
const show = (x: number) => (Number.isFinite(x) ? String(Number(x.toPrecision(6))) : 'undefined')

// Keep the heat map independent of the probe so dragging in-plane costs one sample.
function makeSlice(
  program: FieldProgram,
  node: FieldProgram['nodes'][number],
  point: number[],
  index: number,
  h: number,
) {
  const layer = document.createElement('canvas')
  layer.width = layer.height = side * 2
  const c = layer.getContext('2d')!
  c.scale(2, 2)
  const count = 28,
    width = span / count
  let peak = 0,
    longest = 0
  const tiles = Array.from({ length: count * count }, (_, i) => {
    const row = Math.floor(i / count),
      col = i % count
    const p = [((col + 0.5) * 4) / count - 2, 2 - ((row + 0.5) * 4) / count, ...point.slice(2)]
    const { values } = sampleField(program, node.name, p, h)
    const value = values[index]
    if (Number.isFinite(value)) peak = Math.max(peak, Math.abs(value))
    const arrow = node.kind === 'vector' && row % 2 === 0 && col % 2 === 0
    const length = arrow ? Math.hypot(values[0], values[1]) : 0
    if (Number.isFinite(length)) longest = Math.max(longest, length)
    return { x: pixel(p[0]), y: pixel(-p[1]), value, length, values }
  })
  for (const { x, y, value } of tiles) {
    c.fillStyle = Number.isFinite(value) ? (value < 0 ? '#f59058' : '#37ebd0') : '#778899'
    c.globalAlpha = !Number.isFinite(value)
      ? 0.6
      : peak
        ? 0.07 + (0.61 * Math.abs(value)) / peak
        : 0.07
    c.fillRect(x - width / 2, y - width / 2, width, width)
  }
  c.globalAlpha = 1
  c.fillStyle = '#c7deed'
  c.font = '11px monospace'
  c.textAlign = 'center'
  for (const tick of [-2, -1, 0, 1, 2]) {
    const x = pixel(tick)
    c.strokeStyle = tick ? '#e0f4ff42' : '#e0f4ff91'
    c.beginPath()
    c.moveTo(x, inset)
    c.lineTo(x, side - inset)
    c.moveTo(inset, x)
    c.lineTo(side - inset, x)
    c.stroke()
    c.fillText(String(tick), x, side - 6)
    c.fillText(String(-tick), 9, x + 4)
  }
  c.fillText(program.vars[0], side - 10, side / 2 + 4, 18)
  c.fillText(program.vars[1], side / 2, 13, span)
  c.strokeStyle = '#eaffff'
  c.lineWidth = 1.25
  for (const { x, y, length, values } of tiles) {
    if (!length || !Number.isFinite(length)) continue
    const half = (8 * length) / longest
    c.save()
    c.translate(x, y)
    c.rotate(Math.atan2(-values[1], values[0]))
    c.beginPath()
    c.moveTo(-half, 0)
    c.lineTo(half, 0)
    const tip = Math.min(half, 3)
    c.lineTo(half - tip, -tip)
    c.moveTo(half, 0)
    c.lineTo(half - tip, tip)
    c.stroke()
    c.restore()
  }
  return { layer, peak }
}

export function renderFields(
  root: HTMLElement,
  source: HTMLTextAreaElement,
  program: FieldProgram,
  score: HTMLElement,
): void {
  const { nodes, checks, vars } = program
  score.textContent =
    program.chart +
    ' · ' +
    vars.join(', ') +
    ' · ' +
    (checks.length
      ? checks.filter((c) => c.pass).length + ' / ' + checks.length + ' symbolic equalities matched'
      : 'No equality requested')
  if (program.film) score.textContent += ' · Area ' + show(program.film.area)
  if (program.integral || program.film) {
    const { circulation, surface, gap } = program.integral ?? program.film!
    score.textContent +=
      ' · Numerical ∮ ' + show(circulation) + ' · ∫ ' + show(surface) + ' · gap ' + show(gap)
  }
  root.replaceChildren()
  if (!nodes.length) return
  const panel = document.createElement('div')
  panel.className = 'fieldExplorer'
  root.append(panel)
  panel.innerHTML = `<div class="controls"><select aria-label="Field"></select>
    <button class="compareTaylor">Compare neighborhoods</button><button class="fieldSource"></button><button class="fieldReset">Reset probe</button></div>
    <div class="fieldSplit">
      <div>
        <canvas role="img"></canvas>
        <div class="fieldScale"><span></span><i></i>0<i></i><span></span></div>
        <small class="fieldCaption"></small>
      </div>
      <div class="fieldData">
        <strong>Probe coordinates</strong>
        <div class="fieldAxes"></div>
        <div class="fieldCells"></div>
        <code class="fieldFormula"></code>
        <div class="fieldTest">
          <label>Centered difference · h <select aria-label="Difference step"></select></label>
          <output></output>
        </div>
      </div>
    </div>
    <div class="controls fieldChecks"></div>
    <small>Color shows the selected component on this slice. Drag the white point or use the sliders. Numerical samples illustrate behavior. Symbolic comparisons use the component formulas.</small>`
  const get = <T extends HTMLElement = HTMLElement>(selector: string) =>
    panel.querySelector<T>(selector)!
  const menu = get<HTMLSelectElement>('select'),
    step = get<HTMLSelectElement>('.fieldTest select')
  const canvas = get<HTMLCanvasElement>('canvas'),
    context = canvas.getContext('2d')!
  canvas.width = canvas.height = side * 2
  context.scale(2, 2)
  const initial = [0.75, 0.5, 0.25].slice(0, vars.length),
    point = initial.slice()
  const inputs = vars.map((name, i) => {
    const label = document.createElement('label'),
      input = document.createElement('input'),
      out = document.createElement('output')
    Object.assign(input, { type: 'range', min: '-2', max: '2', step: '0.01' })
    label.append(name, input, out)
    get('.fieldAxes').append(label)
    input.oninput = () => {
      point[i] = input.valueAsNumber
      update(i === 2)
    }
    return { input, out }
  })
  nodes.forEach((n) => menu.add(new Option(n.name + ' · ' + n.kind + ' · ' + n.op, n.name)))
  for (const h of ['0.5', '0.1', '0.01', '0.001', '0.0001', '0.000001']) step.add(new Option(h, h))
  step.value = '0.1'
  const gradient = nodes.findIndex((n) => n.op === 'grad')
  menu.selectedIndex =
    gradient >= 0
      ? gradient
      : Math.max(
          0,
          nodes.findIndex((n) => n.kind === 'vector'),
        )
  let node = nodes[menu.selectedIndex],
    index = 0,
    slice: ReturnType<typeof makeSlice>
  let cells: HTMLButtonElement[] = []

  function update(refresh = false) {
    const h = Number(step.value)
    const { values, slopes, errors } = sampleField(program, node.name, point, h)
    inputs.forEach(({ input, out }, i) => {
      input.value = String(point[i])
      out.value = point[i].toFixed(2)
    })
    cells.forEach((button, i) => {
      button.setAttribute('aria-pressed', String(i === index))
      button.lastElementChild!.textContent = show(values[i])
    })
    const label = node.kind === 'scalar' ? node.name : node.name + '[' + node.labels[index] + ']'
    get('.fieldFormula').textContent = label + ' = ' + node.components[index]
    get('.fieldTest').hidden = !(slopes && errors)
    if (slopes && errors)
      get('.fieldTest output').textContent =
        'Approx. ' + show(slopes[index]) + ' · |error| ' + show(errors[index])
    if (refresh) {
      slice = makeSlice(program, node, point, index, h)
      get('.fieldScale span').textContent = show(-slice.peak)
      get('.fieldScale span:last-child').textContent = show(slice.peak)
      const caption =
        label +
        (point.length === 3 ? ' at ' + vars[2] + ' = ' + point[2].toFixed(2) : '') +
        (node.kind === 'vector' ? ' · Arrows show the in-plane vector at a shared scale.' : '')
      get('.fieldCaption').textContent = caption
      canvas.setAttribute('aria-label', caption)
    }
    context.clearRect(0, 0, side, side)
    context.drawImage(slice.layer, 0, 0, side, side)
    context.beginPath()
    context.arc(pixel(point[0]), pixel(-point[1]), 5, 0, 2 * Math.PI)
    context.strokeStyle = '#061326'
    context.lineWidth = 3
    context.stroke()
    context.fillStyle = 'white'
    context.fill()
  }

  function select() {
    node = nodes[menu.selectedIndex]
    get('.fieldSource').textContent = 'Source · L' + node.line
    index = 0
    const grid = get('.fieldCells')
    grid.replaceChildren()
    grid.style.gridTemplateColumns =
      'repeat(' + Math.min(vars.length, node.components.length) + ', minmax(0,1fr))'
    cells = node.components.map((expr, i) => {
      const b = document.createElement('button'),
        name = document.createElement('span')
      name.textContent = node.labels[i] || node.name
      b.append(name, document.createElement('b'))
      b.title = expr
      b.onclick = () => {
        index = i
        update(true)
      }
      grid.append(b)
      return b
    })
    update(true)
  }

  function probe(e: PointerEvent) {
    const box = canvas.getBoundingClientRect()
    point[0] = coordinate(((e.clientX - box.left) * side) / box.width)
    point[1] = -coordinate(((e.clientY - box.top) * side) / box.height)
    update()
  }
  canvas.onpointerdown = (e) => {
    canvas.setPointerCapture(e.pointerId)
    probe(e)
  }
  canvas.onpointermove = (e) => {
    if (canvas.hasPointerCapture(e.pointerId)) probe(e)
  }
  menu.onchange = select
  step.onchange = () => update()
  get('.fieldReset').onclick = () => {
    point.splice(0, point.length, ...initial)
    update(true)
  }
  get('.compareTaylor').onclick = () => {
    const n = node.components.length
    const text = inspectionSource({
      name: node.name,
      vars,
      shape: n === 1 ? [] : node.kind === 'matrix' ? [vars.length, vars.length] : [n],
      components: node.components,
      component: index + 1,
      axes: [0, 1],
      order: 2,
      radius: 0.5,
      probes: [
        { name: 'A', point },
        { name: 'B', point: point.map((x, i) => (i ? x : x + 0.5)) },
      ],
    })
    document
      .getElementById('bench')!
      .dispatchEvent(new CustomEvent('inspector-workshop', { detail: text }))
  }
  get('.fieldSource').onclick = () => jumpToLine(source, node.line)
  for (const check of checks) {
    const b = document.createElement('button')
    b.textContent = check.left + ' = ' + check.right + (check.pass ? ' · matched' : ' · open')
    b.title = check.right === 'zero' ? 'Inspect ' + check.left : 'Switch between the two fields'
    b.className = check.pass ? 'ok' : 'gap'
    b.onclick = () => {
      menu.value = check.right !== 'zero' && menu.value === check.left ? check.right : check.left
      if (menu.selectedIndex >= 0) select()
    }
    get('.fieldChecks').append(b)
  }
  select()
}
