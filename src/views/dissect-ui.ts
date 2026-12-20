import type { Cut } from '../schematic/history.ts'
import { unfolding, splitSlot, slotSource, modes } from '../schematic/dissect.ts'
import { coords } from '../schematic/sheets.ts'
import { programs, type NodeResult } from '../schematic/schematic.ts'
import { dissectionSource } from '../tensorscript/dissection.ts'

const fmt = (v: number) => String(+v.toPrecision(5))
const percent = (x: number) => (100 * x).toFixed(1) + '%'
export function dissect(
  node: NodeResult,
  source: string,
  t: number,
  front: number[],
  insert: (source: string, key: string) => string,
  picker?: { initial?: Cut; accept: (cut: Cut) => void },
) {
  const shape = node.axes!,
    v = node.value
  const panel = document.createElement('dialog')
  panel.id = 'dissection'
  panel.setAttribute('aria-label', 'Dissect a tensor slot')
  panel.innerHTML = `
 <div class="controls"><strong></strong><span class="grow"></span><button data-close>Close</button></div>
 <p>Choose a slot. Each column fixes all other indices. Project each column onto the same line in Euclidean coordinates.</p>
 <div class="controls"><select aria-label="Slot"></select><button data-unit>First axis</button><button data-view>Camera normal</button><select aria-label="Rotation plane" class="rotation"></select><button data-turn>Turn 15°</button></div>
 <div class="direction"></div>
 <div class="controls"><span>Principal lines</span><div class="modes"></div></div>
 <small>Shares of squared Frobenius norm. Equal shares can admit several choices of axes.</small>
 <div class="controls"><button data-prev>←</button><span class="page"></span><button data-next>→</button> <span class="scale"></span></div>
 <div class="panes"></div>
 <output></output><p class="residual"></p>
 <div class="controls"><button data-apply class="on">Insert split</button><button data-save>Save exact .tsr</button></div>
 <p class="hint">Insert keeps the direction fixed as t varies. Select either piece and dissect again. Undo removes one split.</p>
 <div role="status"></div>`
  document.getElementById('bench')!.append(panel)
  panel.onclose = () => panel.remove()
  const q = (key: string) => panel.querySelector<HTMLElement>(key)!
  const button = (key: string) => panel.querySelector<HTMLButtonElement>('[data-' + key + ']')!
  q('strong').textContent = node.name + ' · ' + shape.sizes.join(' × ') + ' · t = ' + fmt(t)
  const slot = panel.querySelector('select')!
  shape.labels.forEach((x, i) =>
    slot.add(
      new Option('Slot ' + (i + 1) + ' · ' + x + ' (' + shape.sizes[i] + ')', String(i + 1)),
    ),
  )
  const rotation = q('.rotation') as HTMLSelectElement
  const status = q('[role=status]')
  const width = 12
  let u: number[] = [],
    page = 0,
    selected = 0
  const norm = Math.hypot(...v)
  const state = () => unfolding(shape, +slot.value)
  function paint() {
    status.textContent = ''
    const { n, columns, at } = state(),
      first = page * width,
      last = Math.min(columns, first + width)
    button('prev').disabled = !first
    button('next').disabled = last === columns
    q('.page').textContent = 'Columns ' + (first + 1) + '–' + last + ' of ' + columns
    const panes = q('.panes')
    panes.replaceChildren()
    q('output').textContent = q('.residual').textContent = ''
    button('save').disabled = button('apply').disabled = true
    try {
      const { along, across } = splitSlot(shape, v, +slot.value, u)
      const peak = Math.max(...[v, along, across].map((a) => Math.max(...a.map(Math.abs))))
      q('.scale').textContent = 'Amber −  /  cyan +   ·   ±' + fmt(peak)
      const cells = new Map<number, HTMLElement[]>()
      const inspect = (k: number) => {
        cells.get(selected)?.forEach((b) => b.classList.remove('chosen'))
        selected = k
        cells.get(k)?.forEach((b) => b.classList.add('chosen'))
        q('output').textContent =
          node.name +
          '[' +
          coords(shape, k).join(', ') +
          ']   ' +
          fmt(v[k]) +
          ' ≈ ' +
          fmt(along[k]) +
          ' + (' +
          fmt(across[k]) +
          ')'
      }
      ;[v, along, across].forEach((values, index) => {
        const box = document.createElement('section'),
          grid = document.createElement('div')
        box.textContent =
          ['Original', 'Along', 'Remainder'][index] +
          ' · ' +
          (norm ? percent((Math.hypot(...values) / norm) ** 2) : 'zero input')
        grid.className = 'tiles'
        grid.style.gridTemplateColumns = 'repeat(' + (last - first) + ',1fr)'
        for (let i = 0; i < n; i++)
          for (let j = first; j < last; j++) {
            const k = at(i, j),
              x = values[k],
              b = document.createElement('button')
            b.style.background =
              'rgba(' +
              (x < 0 ? '255,168,88' : '78,223,247') +
              ',' +
              (peak ? Math.abs(x) / peak : 0) +
              ')'
            b.title = '[' + coords(shape, k) + '] ' + fmt(x)
            b.setAttribute('aria-label', b.title)
            b.onpointerenter = b.onfocus = b.onclick = () => inspect(k)
            grid.append(b)
            if (!cells.has(k)) cells.set(k, [])
            cells.get(k)!.push(b)
          }
        box.append(grid)
        panes.append(box)
      })
      inspect(cells.has(selected) ? selected : at(0, first))
      const err = Math.hypot(...v.map((x, k) => x - (along[k] + across[k])))
      q('.residual').textContent =
        '‖T − (Along + Remainder)‖F = ' + fmt(err) + ' · all ' + v.length + ' entries · numerical'
      button('save').disabled = button('apply').disabled = false
    } catch (e) {
      status.textContent = (e as Error).message
    }
  }
  function setDirection(dir: number[]) {
    u = dir.slice()
    const fields = q('.direction')
    fields.replaceChildren()
    u.forEach((x, i) => {
      const label = document.createElement('label'),
        number = document.createElement('input'),
        slider = document.createElement('input')
      label.textContent = 'u' + (i + 1)
      number.type = 'number'
      number.step = 'any'
      number.value = String(x)
      Object.assign(slider, { type: 'range', min: '-3', max: '3', step: '0.01', value: String(x) })
      number.oninput = () => {
        u[i] = number.valueAsNumber
        slider.value = number.value
        paint()
      }
      slider.oninput = () => {
        u[i] = +slider.value
        number.value = slider.value
        paint()
      }
      label.append(number, slider)
      fields.append(label)
    })
    paint()
  }
  function reset() {
    const { n } = state()
    page = selected = 0
    button('view').disabled = n !== 3
    button('turn').disabled = n < 2
    rotation.replaceChildren()
    for (let i = 0; i < n; i++)
      for (let j = i + 1; j < n; j++)
        rotation.add(new Option('Plane ' + (i + 1) + ' / ' + (j + 1), [i, j].join(',')))
    rotation.hidden = n < 2
    const options = q('.modes')
    options.replaceChildren()
    modes(shape, v, +slot.value).forEach(({ direction, share }, i) => {
      const b = document.createElement('button')
      b.textContent = i + 1 + ' · ' + percent(share)
      b.title = direction.map(fmt).join(', ')
      b.onclick = () => setDirection(direction)
      options.append(b)
    })
    setDirection(Array.from({ length: n }, (_, i) => Number(i < 2)))
  }
  slot.onchange = reset
  button('view').onclick = () => setDirection(front)
  button('unit').onclick = () => setDirection(u.map((_, i) => Number(!i)))
  button('turn').title = 'Rotate the direction in this coordinate plane'
  button('turn').onclick = () => {
    const c = Math.cos(Math.PI / 12),
      s = Math.sin(Math.PI / 12)
    const [i, j] = rotation.value.split(',').map(Number)
    const next = u.slice()
    next[i] = u[i] * c - u[j] * s
    next[j] = u[i] * s + u[j] * c
    setDirection(next)
  }
  button('close').onclick = () => panel.close()
  button('prev').onclick = () => {
    page--
    paint()
  }
  button('next').onclick = () => {
    page++
    paint()
  }
  button('apply').onclick = () => {
    const parts = slotSource(source, node.name, +slot.value, u)
    const error = insert(parts.source, parts.rest)
    if (error) status.textContent = error
    else panel.close()
  }
  button('save').onclick = () => {
    try {
      const text = dissectionSource(shape.sizes, v, +slot.value, u)
      const link = document.createElement('a')
      link.href = URL.createObjectURL(new Blob([text], { type: 'text/plain' }))
      link.download = node.name + '-slot-' + slot.value + '.tsr'
      link.click()
      setTimeout(() => URL.revokeObjectURL(link.href), 2000)
      status.textContent =
        'Four integer checks passed on this snapshot. Divide Along and Across by d to recover the two projections.'
    } catch (e) {
      status.textContent = (e as Error).message
    }
  }
  if (!picker && source === programs.dissection && node.name === 'R') slot.value = '2'
  reset()
  if (!picker && source === programs.dissection && node.name === 'R') setDirection([1, 2, -1])
  if (picker) {
    const initial = picker.initial
    const label = document.createElement('input')
    label.placeholder = 'Name this direction'
    label.maxLength = 40
    label.value = initial?.label ?? 'Projection'
    label.setAttribute('aria-label', 'Direction name')
    const part = document.createElement('select')
    part.setAttribute('aria-label', 'Keep')
    part.add(new Option('Keep along', 'along'))
    part.add(new Option('Keep remainder', 'across'))
    part.value = initial?.part ?? 'along'
    button('save').hidden = true
    button('apply').before(label, part)
    button('apply').textContent = 'Use step'
    q('.hint').textContent =
      'Choose which piece feeds the next step. The direction stays fixed during replay.'
    if (initial) {
      slot.value = String(initial.slot)
      reset()
      setDirection(initial.direction)
    }
    button('apply').onclick = () => {
      picker.accept({
        slot: +slot.value,
        part: part.value as Cut['part'],
        direction: u.slice(),
        label: label.value.trim() || 'Projection',
        enabled: initial?.enabled ?? true,
      })
      panel.close()
    }
  }
  panel.showModal()
}
