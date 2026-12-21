import { contextTools } from './context-tools.ts'
import { studioFile } from '../project/archive.ts'
import {
  addInstance,
  colors,
  fit,
  freshWorld,
  inputs,
  validateWorld,
  type World,
  type Instance,
} from '../project/world.ts'
import { worldSample } from '../tensorscript/fields/world.ts'
import { worldRender } from './world-render.ts'
import { button, tag, menu } from './studio-editors.ts'
import type { NodeResult } from '../schematic/schematic.ts'

const get = (id: string) => document.getElementById(id)!
const fmt = (x: number) => String(+x.toPrecision(5))
const clamp = (x: number, limit: number) => Math.max(-limit, Math.min(limit, x))
const copy = (w: World): World => JSON.parse(JSON.stringify(w))
import {
  resolve,
  sync,
  edges,
  program,
  snapshot,
  worldEligible,
  type WorldCommand,
} from './world-links.ts'
import { isWireOp } from '../tensorscript/fields/wires.ts'
export { worldEligible }
export function explorerWorld() {
  const root = get('bench'),
    world = tag('div'),
    stage = tag('div', 'ewStage'),
    canvas = tag('canvas'),
    left = tag('div', 'ewSide'),
    right = tag('div', 'ewSide ewRight'),
    tools = tag('div', 'ewTools'),
    pool = tag('div'),
    layers = tag('div'),
    note = tag('div', 'ewNote'),
    status = tag('div', 'ewStatus')
  world.id = 'explorerWorld'
  world.hidden = true
  root.append(world)
  world.append(tools, left, stage, right)
  stage.append(canvas, note, status)
  canvas.tabIndex = 0
  canvas.setAttribute(
    'aria-label',
    'Tensor scene. Drag objects to move or empty space to orbit. Arrow keys move the selection.',
  )
  note.setAttribute('role', 'status')
  let w = freshWorld(),
    sources: NodeResult[] = [],
    mode = 'Move',
    view: ReturnType<typeof worldRender> | undefined
  let topLevel = true,
    pending = 0,
    choose: ((name: string) => void) | undefined
  const linked = () => (topLevel ? sources : [])
  const past: World[] = [],
    future: World[] = []
  const selected = () => w.items.find((i) => i.id === w.selected)
  function frame(item?: Instance) {
    fit(w, item, canvas.clientHeight ? canvas.clientWidth / canvas.clientHeight : 1)
  }
  function draw() {
    if (w.open) view = worldRender(canvas, w, edges(sync(w, linked())), pending)
  }
  new ResizeObserver(draw).observe(canvas)
  function remember(before: World) {
    past.push(before)
    if (past.length > 60) past.shift()
    future.length = 0
  }
  function change(action: () => void) {
    const old = copy(w)
    try {
      action()
      validateWorld(w)
      remember(old)
      note.textContent = ''
      refresh()
    } catch (e) {
      w = old
      refresh()
      note.textContent = (e as Error).message
    }
  }
  function restore(from: World[], to: World[]) {
    if (from.length) {
      to.push(copy(w))
      w = from.pop()!
      note.textContent = ''
      refresh()
    }
  }
  function show(open: boolean) {
    pending = 0
    w.open = open
    root.classList.toggle('worldActive', open)
    world.hidden = !open
    if (open) {
      refresh()
      get('explorerMenu').textContent = 'Explorer · World ▾'
      get('explorerMenu').classList.add('on')
    } else window.dispatchEvent(new Event('resize'))
  }
  get('benchTab').addEventListener('click', () => {
    if (w.open) show(false)
  })
  for (const key of ['network', 'modelTab', 'curvature', 'branchTab', 'spaces', 'proofTab'])
    get(key).addEventListener('click', () => {
      if (w.open) show(false)
    })
  function add(n: NodeResult, pos?: number[]) {
    change(() => {
      addInstance(w, snapshot(n), pos).live = topLevel
      if (!pos) frame()
    })
  }
  function open(demo = false, n?: NodeResult) {
    get('benchTab').click()
    show(true)
    if (n) add(n)
    else if (!demo && !w.items.length && topLevel) bring()
    else if (demo && !w.items.length) {
      const examples = sources.filter((a) => ['S', 'R', 'M', 'v', 'out'].includes(a.name))
      const list = examples.length >= 2 ? examples : sources.slice(0, 3)
      if (list.length)
        change(() => {
          const layout = [
            [-3, 1.6, 0],
            [-3, -1.6, 0],
            [0, 1.6, 0],
            [0, -1.6, 0],
            [3, 0, 0],
          ]
          list.forEach((a, i) => (addInstance(w, snapshot(a), layout[i]).live = topLevel))
          frame()
        })
    }
  }
  root.addEventListener('open-world', () => open(true))
  studioFile.register(
    'explorerWorld',
    () => copy(w),
    (raw) => {
      const next = validateWorld(copy(raw))
      return () => {
        w = next
        sync(w, linked())
        past.length = future.length = 0
        note.textContent = ''
        show(w.open)
      }
    },
    freshWorld,
  )
  function library() {
    pool.replaceChildren()
    for (const n of sources) {
      const b = button(n.name, () => add(n), 'Add ' + n.name + ' to world')
      b.append(tag('small', '', n.kind), tag('b', '', '＋'))
      b.draggable = true
      b.ondragstart = (e) => e.dataTransfer?.setData('application/x-workbench-map', n.name)
      pool.append(b)
    }
    if (!sources.length)
      pool.append(tag('p', '', 'Add a 3D vector, map or bilinear operation in Workbench.'))
  }
  root.addEventListener('object-change', (e) => {
    const detail = (e as CustomEvent).detail
    sources = (detail.list as NodeResult[]).filter(worldEligible)
    choose = detail.choose
    topLevel = !detail.path.length
    time.value = parameter.value
    label.textContent = 't = ' + time.value
    const live = sync(w, linked())
    if (!w.open) {
      const chosen = [...live.keys()].find((o) => o.tensor.name === detail.selected)
      if (chosen) w.selected = chosen.id
    }
    library()
    if (w.open) refresh()
  })
  left.append(
    tag('h3', '', 'Workbench'),
    tag('p', '', 'Drag or click to place. Wire two live objects to create a result.'),
    pool,
    tag('h3', '', 'Scene'),
    layers,
  )
  const undo = button('Undo', () => restore(past, future)),
    redo = button('Redo', () => restore(future, past))
  const modes = tag('div', 'ewModes')
  for (const label of ['Move', 'Rotate', 'Scale', 'Wire']) {
    const b = button(label, () => {
      pending = 0
      note.textContent = ''
      mode = label
      refresh()
    })
    modes.append(b)
  }
  function command(cmd: WorldCommand) {
    root.dispatchEvent(new CustomEvent('world-command', { detail: cmd }))
    if (!cmd.result) {
      note.textContent = cmd.error || 'Connection failed'
      return
    }
    note.textContent = ''
    if (cmd.port === undefined) {
      const n = sources.find((n) => n.name === cmd.result)
      if (n) add(n)
    }
  }
  function pick(id: number) {
    w.selected = id
    const o = selected()!
    if (mode === 'Wire') {
      const live = sync(w, linked()),
        first = w.items.find((i) => i.id === pending)
      if (!live.has(o)) {
        note.textContent = 'Link this object first.'
      } else if (!first || !live.has(first)) {
        pending = id
        note.textContent = ''
      } else {
        pending = 0
        if (w.items.length >= 24)
          note.textContent = 'Remove a placement to make room for the result.'
        else command({ from: first.tensor.name, to: o.tensor.name })
      }
    }
    refresh()
  }
  function download(wires = false) {
    let data
    try {
      data = wires ? program(sync(w, linked()), linked()) : inputs(w)
    } catch (err) {
      note.textContent = (err as Error).message
      return
    }
    const a = tag('a')
    a.download = wires ? 'wires.json' : 'world.json'
    a.href = URL.createObjectURL(
      new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }),
    )
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 1000)
  }
  tools.append(
    button('← Workbench', () => get('benchTab').click()),
    button('Schematic', () => {
      const o = selected()
      get('benchTab').click()
      root.querySelector<HTMLButtonElement>('.wsModes button:nth-child(2)')!.click()
      if (o && sync(w, linked()).has(o)) choose?.(o.tensor.name)
    }),
    modes,
    button(
      'Arrange',
      () =>
        change(() => {
          const visible = w.items.filter((a) => !a.hidden)
          const cols = Math.max(1, Math.ceil(Math.sqrt(visible.length * 1.4)))
          visible.forEach((a, i) => {
            a.position = [3 * (i % cols), -3 * Math.floor(i / cols), 0]
          })
          frame()
        }),
      'Arrange visible tensors in a grid',
    ),
    button('Fit all', () => {
      frame()
      draw()
    }),
    button('Front', () => {
      w.camera.yaw = w.camera.pitch = 0
      frame()
      draw()
    }),
    button('Orbit view', () => {
      w.camera.yaw = -0.38
      w.camera.pitch = 0.26
      frame()
      draw()
    }),
    tag('span', 'grow'),
    undo,
    redo,
    button('Export inputs', () => download()),
  )
  const time = tag('input'),
    parameter = get('benchT') as HTMLInputElement,
    label = tag('output'),
    bar = tag('div', 'ewLive')
  time.type = 'range'
  time.min = parameter.min
  time.max = parameter.max
  time.step = parameter.step
  time.setAttribute('aria-label', 'Workbench parameter t')
  time.oninput = () => {
    parameter.value = time.value
    parameter.dispatchEvent(new Event('input'))
    time.value = parameter.value
    note.textContent = get('benchStatus').classList.contains('problem')
      ? get('benchStatus').textContent
      : ''
  }
  time.onchange = () => parameter.dispatchEvent(new Event('change'))
  undo.setAttribute('aria-label', 'Undo scene edit')
  redo.setAttribute('aria-label', 'Redo scene edit')
  function bring() {
    change(() => {
      for (const n of linked()) {
        if (w.items.length === 24) break
        if (!w.items.some((o) => o.live && resolve(o, sources) === n))
          addInstance(w, snapshot(n)).live = true
      }
      frame()
    })
  }
  bar.append(
    button('Bring schematic', bring),
    button('Undo graph', () => get('benchUndo').click()),
    button('Redo graph', () => get('benchRedo').click()),
    label,
    time,
    button('Export wires', () => download(true)),
  )
  tools.append(bar)
  function numberRow(label: string, xs: number[], apply: (x: number[]) => void, step: number) {
    const row = tag('div', 'ewNumbers')
    xs.forEach((value, i) => {
      const input = tag('input')
      input.type = 'number'
      input.value = fmt(value)
      input.step = String(step)
      input.setAttribute('aria-label', label + ' ' + 'XYZ'[i])
      input.onchange = () => {
        const next = xs.slice()
        next[i] = input.valueAsNumber
        if (Number.isFinite(next[i])) change(() => apply(next))
        else input.value = fmt(value)
      }
      const field = tag('label', '', xs.length === 3 ? 'XYZ'[i] : '×')
      field.append(input)
      row.append(field)
    })
    right.append(tag('small', '', label), row)
  }
  function inspect() {
    right.replaceChildren()
    const o = selected()
    if (o) {
      const t = o.tensor
      right.append(
        tag('h3', '', 'Selection  /  ' + o.id),
        tag('strong', '', t.name + '  ·  ' + t.kind),
      )
      const n = resolve(o, linked())
      const state = tag(
        'p',
        '',
        o.live
          ? n
            ? 'Live · ' + n.op + '(' + n.args.join(', ') + ')'
            : 'Link unavailable · showing last values'
          : 'Frozen copy',
      )
      const link = button(o.live ? 'Freeze' : 'Link', () =>
        change(() => {
          o.live = !o.live
          o.objectId = o.live ? n?.objectId : undefined
          pending = 0
        }),
      )
      link.disabled = !n && !o.live
      right.append(state, link)
      if (o.live && n)
        right.append(
          contextTools(n, linked(), (cmd) => {
            if (w.items.length >= 24)
              note.textContent = 'Remove a placement to make room for the result.'
            else command(cmd)
          }),
        )
      if (o.live && n && isWireOp(n.op)) {
        n.args.forEach((key, port) => {
          const names = sources
            .filter((a) => a.kind === n.inputs[port] && a !== n)
            .map((a) => a.name)
          right.append(
            tag('small', '', 'Input ' + (port + 1)),
            menu('Input ' + (port + 1), names, key, (from) => command({ from, to: n.name, port })),
          )
        })
      }
      const palette = tag('div', 'ewPalette')
      colors.forEach((color, i) => {
        const b = button('', () => change(() => (o.color = i)), 'Color ' + (i + 1))
        b.style.background = color
        b.setAttribute('aria-pressed', String(i === o.color))
        palette.append(b)
      })
      right.append(palette)
      if (t.kind === 'bilinear')
        right.append(
          menu('Bind first input', ['e1', 'e2', 'e3'], 'e' + t.bindAxis, (s) =>
            change(() => (t.bindAxis = +s[1])),
          ),
        )
      numberRow('Position', o.position, (x) => (o.position = x), 0.1)
      numberRow('Rotation °', o.rotation, (x) => (o.rotation = x), 5)
      numberRow('Display scale', [o.scale], (x) => (o.scale = x[0]), 0.1)
      const actions = tag('div', 'ewActions')
      actions.append(
        button('Center', () => {
          frame(o)
          draw()
        }),
        button('Reset pose', () =>
          change(() => {
            o.rotation = [0, 0, 0]
            o.scale = 1
            o.position = [0, 0, 0]
          }),
        ),
        button('Duplicate', () =>
          change(() => {
            const clone = addInstance(
              w,
              t,
              o.position.map((x, i) => (i ? x : x + 2.6)),
            )
            clone.rotation = o.rotation.slice()
            clone.scale = o.scale
            frame()
          }),
        ),
        button('Remove', () =>
          change(() => {
            w.items = w.items.filter((a) => a !== o)
            w.selected = w.items.at(-1)?.id ?? 0
          }),
        ),
      )
      right.append(actions)
      const result = worldSample(t, w.input)
      const data = result.matrix ?? t.values
      const matrix = tag('div', 'ewMatrix')
      for (const x of data) {
        const cell = tag('span', '', fmt(x))
        cell.title = String(x)
        matrix.append(cell)
      }
      right.append(
        tag(
          'h3',
          '',
          t.kind === 'bilinear' ? 'T(e' + t.bindAxis + ', ·)' : o.live ? 'Components' : 'Snapshot',
        ),
        matrix,
      )
    }
    right.append(tag('h3', '', 'Shared input  ·  u'))
    numberRow('Probe', w.input, (x) => (w.input = x), 0.1)
    for (const item of w.items) {
      const result = worldSample(item.tensor, w.input)
      const b = button(
        item.tensor.name + ' · ' + item.id + '     ‖v‖ ' + fmt(result.length),
        () => {
          w.selected = item.id
          refresh()
        },
      )
      b.className = 'ewRead'
      b.style.color = colors[item.color]
      b.append(tag('small', '', '(' + result.output.map(fmt).join(', ') + ')'))
      right.append(b)
    }
    right.append(
      tag(
        'p',
        '',
        'Meshes show unit sphere images. Arrows show the outputs. Moving, rotating and scaling change the display only.',
      ),
    )
  }
  function refresh() {
    sync(w, linked())
    if (!w.items.some((a) => a.id === pending && !a.hidden && a.live)) pending = 0
    undo.disabled = !past.length
    redo.disabled = !future.length
    for (const b of modes.children) b.classList.toggle('on', b.textContent === mode)
    layers.replaceChildren()
    for (const o of w.items) {
      const row = tag('div', 'ewLayer'),
        b = button(o.tensor.name + ' · ' + o.id, () => {
          pick(o.id)
        })
      b.classList.toggle('on', w.selected === o.id)
      b.style.borderLeft = '3px solid ' + colors[o.color]
      row.append(
        b,
        button(o.hidden ? 'Show' : 'Hide', () => change(() => (o.hidden = !o.hidden))),
      )
      layers.append(row)
    }
    status.textContent = w.items.length
      ? mode +
        ' · drag a tensor or its label   /   drag background to orbit   /   Shift to pan   /   wheel to zoom'
      : 'Drag a tensor here to begin'
    if (mode === 'Wire')
      status.textContent = pending
        ? 'From ' + selected()?.tensor.name + ' · pick a second object to create the result'
        : 'Pick two live objects · maps act in click order · vectors add'
    inspect()
    draw()
  }
  function point(e: MouseEvent) {
    const r = canvas.getBoundingClientRect()
    return [e.clientX - r.left, e.clientY - r.top] as const
  }
  canvas.ondragover = (e) => {
    if (e.dataTransfer?.types.includes('application/x-workbench-map')) {
      e.preventDefault()
      canvas.classList.add('ewDrop')
    }
  }
  canvas.ondragleave = () => canvas.classList.remove('ewDrop')
  canvas.ondrop = (e) => {
    e.preventDefault()
    canvas.classList.remove('ewDrop')
    const n = sources.find((s) => s.name === e.dataTransfer?.getData('application/x-workbench-map'))
    if (n && view) add(n, view.at(...point(e)))
  }
  canvas.onwheel = (e) => {
    e.preventDefault()
    w.camera.span = Math.max(
      0.01,
      Math.min(1e10, w.camera.span * Math.exp(clamp(e.deltaY * 0.001, 1))),
    )
    draw()
  }
  canvas.onpointerdown = (e) => {
    if (!view || e.isPrimary === false || e.button !== 0) return
    const [x, y] = point(e),
      id = e.shiftKey ? undefined : view.hit(x, y)
    if (id && mode === 'Wire') {
      pick(id)
      return
    }
    const before = copy(w),
      original = before.items.find((a) => a.id === id)
    if (id) {
      w.selected = id
      refresh()
    }
    const o = original ? selected() : undefined
    canvas.setPointerCapture(e.pointerId)
    let changed = false
    canvas.onpointermove = (m) => {
      if (m.pointerId !== e.pointerId || !view) return
      const [px, py] = point(m),
        dx = px - x,
        dy = py - y
      if (!changed && Math.hypot(dx, dy) < 2) return
      changed = true
      const delta = view.shift(dx, dy)
      if (o && original) {
        if (mode === 'Move') o.position = original.position.map((a, i) => clamp(a + delta[i], 1e6))
        if (mode === 'Rotate')
          o.rotation = [
            (original.rotation[0] + dy * 0.6) % 360,
            (original.rotation[1] + dx * 0.6) % 360,
            original.rotation[2],
          ]
        if (mode === 'Scale')
          o.scale = Math.max(0.05, Math.min(20, original.scale * Math.exp((dx - dy) * 0.008)))
      } else if (e.shiftKey)
        w.camera.center = before.camera.center.map((v, i) => clamp(v - delta[i], 1e8))
      else {
        w.camera.yaw = (before.camera.yaw + dx * 0.008) % (2 * Math.PI)
        w.camera.pitch = clamp(before.camera.pitch + dy * 0.008, Math.PI / 2)
      }
      draw()
    }
    const finish = (cancel: boolean) => {
      canvas.onpointermove =
        canvas.onpointerup =
        canvas.onpointercancel =
        canvas.onlostpointercapture =
          null
      if (cancel) w = before
      else if (changed && o) remember(before)
      refresh()
    }
    canvas.onpointerup = () => finish(false)
    canvas.onpointercancel = () => finish(true)
    canvas.onlostpointercapture = () => finish(false)
  }
  canvas.onkeydown = (e) => {
    const o = selected()
    if (!o || !e.key.startsWith('Arrow')) return
    e.preventDefault()
    const i = e.key === 'ArrowLeft' || e.key === 'ArrowRight' ? 0 : e.shiftKey ? 2 : 1
    change(() => (o.position[i] += e.key === 'ArrowRight' || e.key === 'ArrowUp' ? 0.1 : -0.1))
  }
  return { open }
}
