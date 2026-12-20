import { maps, principal, inverse, pullback, I, standardMetric, type M } from '../algebra/spaces.ts'
import { camera, targets, draw, fmtN, type View } from '../geometry/projection.ts'
import type { Tensor } from '../algebra/math.ts'
const el = (id: string) => document.getElementById(id)!
const input = (id: string) => el(id) as HTMLInputElement
const select = (id: string) => el(id) as HTMLSelectElement

const defaults = () => ({
  open: false,
  basis: I,
  metric: standardMetric,
  views: [camera('Sphere'), camera('Integers'), camera('Finite field', 2), camera('Basis')],
  step: -1,
  linked: true,
  original: true,
  density: 4,
})
type State = ReturnType<typeof defaults>
type Source = { nodes: Tensor[]; selected: string }
const primes = [2, 3, 5, 7, 11]
export function validate(d: State) {
  const valid = (m: M) =>
    Array.isArray(m) &&
    m.length === 3 &&
    m.every(
      (r) =>
        Array.isArray(r) &&
        r.length === 3 &&
        r.every((x) => Number.isFinite(x) && Math.abs(x) <= 1e6),
    )
  const stage = (x: number) => Number.isInteger(x) && x >= -1 && x <= 26
  if (
    !valid(d.metric) ||
    !valid(d.basis) ||
    d.metric.some((r, i) => r.some((x, j) => x !== d.metric[j][i])) ||
    ![2, 4, 7].includes(d.density) ||
    ![d.open, d.linked, d.original].every((x) => typeof x === 'boolean') ||
    !stage(d.step) ||
    !Array.isArray(d.views) ||
    !d.views.length ||
    d.views.length > 12 ||
    d.views.some(
      (v) =>
        !targets.includes(v.target) ||
        !primes.includes(v.p) ||
        !stage(v.probe) ||
        ![v.pitch, v.yaw, v.zoom].every(Number.isFinite) ||
        v.zoom < 0.1 ||
        v.zoom > 10,
    )
  )
    throw Error('Invalid space settings')
  inverse(d.basis)
  return d
}
export function laboratory(
  source: () => Source,
  choose: (id: string) => void,
  example: (i: number) => void,
  remember: () => void,
) {
  const dialog = el('settings') as HTMLDialogElement
  let state = defaults(),
    steps: Tensor[] = [],
    timer = 0,
    focus: View | undefined
  const sizes = new WeakMap<View, { width: string; height: string }>()
  const popups = new Map<View, Window>()
  let repaint: (() => void)[] = [],
    observers: ResizeObserver[] = []
  const index = () => (state.step < 0 ? steps.length : Math.min(state.step, steps.length))
  const paint = () => repaint.forEach((f) => f())
  const stop = () => {
    clearInterval(timer)
    timer = 0
    el('advance').textContent = '▶'
  }
  function timeline() {
    input('timeline').max = String(steps.length)
    input('timeline').value = String(index())
    el('readout').textContent = steps.length
      ? (index()
          ? steps
              .slice(0, index())
              .reverse()
              .map((a) => a.id)
              .join(' · ')
          : 'Identity') +
        '   ' +
        index() +
        '/' +
        steps.length
      : 'No open map'
    paint()
  }
  function controls(v: View, canvas: HTMLCanvasElement) {
    const change = (yaw: number, pitch: number, zoom: number) => {
      for (const a of state.linked ? state.views : [v]) Object.assign(a, { yaw, pitch, zoom })
      paint()
    }
    canvas.onpointerdown = (e) => {
      canvas.setPointerCapture(e.pointerId)
    }
    canvas.onpointermove = (e) => {
      if (canvas.hasPointerCapture(e.pointerId))
        change(v.yaw + e.movementX * 0.012, v.pitch + e.movementY * 0.012, v.zoom)
    }
    canvas.onwheel = (e) => {
      e.preventDefault()
      change(v.yaw, v.pitch, Math.min(10, Math.max(0.1, v.zoom * Math.exp(-e.deltaY * 0.001))))
    }
    canvas.ondblclick = () => change(-0.54, 0.39, 1)
  }
  function card(v: View, host: HTMLElement, popup = false) {
    const box = document.createElement('div')
    box.className = 'card'
    box.innerHTML =
      '<div class="viewbar"><select title="Target space">' +
      targets.map((t) => '<option>' + t + '</option>').join('') +
      '</select><select title="Prime">' +
      primes.map((p) => '<option value="' + p + '">p = ' + p + '</option>').join('') +
      '</select><select title="Pin to a stage"><option value="-1">Live</option><option value="0">Input</option>' +
      steps.map((t, i) => '<option value="' + (i + 1) + '">After ' + t.id + '</option>').join('') +
      '</select><div class="grow"></div><button title="Reset camera">⟳</button><button title="Expand or restore">⛶</button><button title="Open linked window">↗</button><button title="Close view">×</button></div><canvas></canvas><div class="caption"></div>'
    const [type, prime, probe] = box.querySelectorAll('select')
    const [reset, max, detach, close] = box.querySelectorAll('button')
    const canvas = box.querySelector('canvas')!,
      caption = box.lastElementChild as HTMLElement
    const notes: Record<string, string> = {
      Sphere: 'Images of unit directions show relative stretching.',
      Basis: 'P⁻¹AP is the same operator expressed in the columns of P.',
      Metric:
        'AᵀgA evaluates the metric on transformed vectors. The counts give positive, negative and zero directions.',
      Integers: 'Index counts cosets of the image lattice. A singular map has infinite index.',
      'Finite field':
        'Rank counts independent image directions. Every image point has the same number of preimages.',
      Torus: 'The two loops record integer winding on the quotient of the xy plane.',
      'Periodic square':
        'Opposite edges are identified. The loops reappear when they cross a boundary.',
    }
    caption.dataset.tip =
      notes[v.target] || 'The signed determinant measures oriented volume scaling.'
    caption.tabIndex = 0
    type.value = v.target
    prime.value = String(v.p)
    prime.hidden = v.target !== 'Finite field'
    if (v.probe > steps.length) v.probe = -1
    probe.value = String(v.probe)
    type.onchange = () => {
      remember()
      v.target = type.value
      build()
    }
    prime.onchange = () => {
      remember()
      v.p = Number(prime.value)
      build()
    }
    probe.onchange = () => {
      remember()
      v.probe = Number(probe.value)
      build()
    }
    controls(v, canvas)
    reset.onclick = () => canvas.dispatchEvent(new MouseEvent('dblclick'))
    max.hidden = detach.hidden = close.hidden = popup
    max.onclick = () => {
      sizes.delete(v)
      focus = focus === v ? undefined : v
      build()
    }
    close.disabled = state.views.length === 1
    close.onclick = () => {
      remember()
      popups.get(v)?.close()
      popups.delete(v)
      state.views.splice(state.views.indexOf(v), 1)
      focus = undefined
      build()
    }
    detach.onclick = () => {
      const existing = popups.get(v)
      if (existing && !existing.closed) {
        existing.focus()
        return
      }
      const win = window.open('', '_blank', 'popup,width=720,height=600')
      if (!win) {
        caption.textContent = 'Allow pop-ups for this file to open a linked view.'
        return
      }
      const doc = win.document
      doc.title = 'Tensor Space · Projection'
      const style = doc.createElement('style')
      style.textContent =
        Array.from(document.querySelectorAll('style'))
          .map((x) => x.textContent)
          .join('\n') + 'body{margin:0}.card{height:100dvh;width:100%;resize:none}'
      doc.head.append(style)
      popups.set(v, win)
      build()
    }
    if (!popup && !focus) {
      box.style.width = sizes.get(v)?.width || ''
      box.style.height = sizes.get(v)?.height || ''
    }
    host.append(box)
    const update = () => {
      if (!box.isConnected) return
      if (!popup && !focus) sizes.set(v, { width: box.style.width, height: box.style.height })
      const k = v.probe < 0 ? index() : v.probe
      try {
        if (!steps.length) throw Error('Select an open chain containing at least one map.')
        caption.textContent = draw(
          canvas,
          v,
          steps.slice(0, k),
          state.basis,
          state.metric,
          state.original,
          state.density,
        )
        caption.style.color = ''
      } catch (e) {
        canvas.width = canvas.width
        caption.style.color = '#ffbc72'
        caption.textContent = (e as Error).message
      }
    }
    const observer = new ResizeObserver(update)
    observer.observe(canvas)
    observers.push(observer)
    repaint.push(update)
  }
  function build() {
    observers.forEach((o) => o.disconnect())
    observers = []
    repaint = []
    const cards = el('cards')
    cards.replaceChildren()
    const visible = state.views.filter((v) => !focus || focus === v)
    cards.className =
      visible.length === 1
        ? 'single'
        : visible.length === 5
          ? 'three five'
          : visible.length > 4
            ? 'three'
            : ''
    for (const v of state.views) {
      if (visible.includes(v) && state.open) card(v, cards)
      const win = popups.get(v)
      if (win && !win.closed) {
        win.document.body.replaceChildren()
        card(v, win.document.body, true)
      }
    }
    ;(el('newView') as HTMLButtonElement).disabled = state.views.length >= 12
    timeline()
  }
  function sync() {
    const { nodes, selected } = source()
    steps = maps(nodes, selected)
    if (state.step > steps.length) state.step = -1
    el('lab').hidden = !state.open
    document.body.classList.toggle('spaces', state.open)
    el('spaces').classList.toggle('on', state.open)
    el('network').classList.toggle('on', !state.open)
    input('sync').checked = state.linked
    input('compare').checked = state.original
    select('density').value = String(state.density)
    const pipeline = el('pipeline')
    pipeline.replaceChildren('Apply to space  ')
    if (!steps.length) pipeline.append('Choose a map or load an experiment')
    for (const a of steps) {
      const btn = document.createElement('button')
      btn.textContent = a.id
      btn.classList.toggle('on', selected === a.id)
      btn.onclick = () => choose(a.id)
      pipeline.append(' → ', btn)
    }
    build()
  }
  function clean() {
    dialog.close()
    stop()
    focus = undefined
    for (const win of popups.values()) if (!win.closed) win.close()
    popups.clear()
  }
  function preset(i: number) {
    clean()
    state = defaults()
    state.open = true
    if (i === 1)
      state.views = [
        camera('Sphere'),
        camera('Integers'),
        ...[2, 3, 5].map((p) => camera('Finite field', p)),
      ]
    if (i === 2) {
      state.views = [camera('Sphere'), camera('Grid'), camera('Cube'), camera('Basis')]
      state.basis = [
        [1, 1, 0],
        [0, 1, 0],
        [0, 0, 1],
      ]
    }
    if (i === 3)
      state.views = ['Torus', 'Periodic square', 'Plane', 'Integers'].map((t) => camera(t))
    if (i === 4) state.views = ['Metric', 'Grid', 'Sphere', 'Basis'].map((t) => camera(t))
    example(i)
  }
  el('spaces').onclick = () => {
    state.open = true
    sync()
  }
  el('network').onclick = () => {
    dialog.close()
    stop()
    state.open = false
    sync()
  }
  el('newView').onclick = () => {
    remember()
    focus = undefined
    const v = camera(targets.find((t) => !state.views.some((a) => a.target === t)) || 'Sphere')
    if (state.linked)
      Object.assign(v, {
        yaw: state.views[0].yaw,
        pitch: state.views[0].pitch,
        zoom: state.views[0].zoom,
      })
    state.views.push(v)
    build()
  }
  select('presets').onchange = () => {
    const i = select('presets').selectedIndex
    if (i) {
      remember()
      preset(i)
      select('presets').selectedIndex = 0
    }
  }
  input('timeline').oninput = () => {
    stop()
    const k = +input('timeline').value
    state.step = k === steps.length ? -1 : k
    timeline()
  }
  el('advance').onclick = () => {
    if (timer || !steps.length) {
      stop()
      return
    }
    if (index() === steps.length) state.step = 0
    timeline()
    el('advance').textContent = 'Ⅱ'
    timer = window.setInterval(() => {
      state.step = index() + 1
      if (index() >= steps.length) {
        state.step = -1
        stop()
      }
      timeline()
    }, 1100)
  }
  el('revert').onclick = () => el('undo').click()
  input('sync').onchange = () => {
    state.linked = input('sync').checked
    if (state.linked) {
      const { yaw, pitch, zoom } = state.views[0]
      state.views.forEach((v) => Object.assign(v, { yaw, pitch, zoom }))
      paint()
    }
  }
  input('compare').onchange = () => {
    state.original = input('compare').checked
    paint()
  }
  select('density').onchange = () => {
    state.density = +select('density').value
    paint()
  }
  function summary() {
    const H = pullback(state.metric, state.basis)
    el('metricInfo').textContent =
      'Signature (+, −, 0) = (' +
      principal(state.metric).signature.join(', ') +
      ').  PᵀgP = ' +
      H.map((r) => r.map(fmtN).join(' ')).join(' / ')
    input('signature').value = String(state.metric[2][2])
    paint()
  }
  function form() {
    for (const key of ['basis', 'metric'] as const) {
      const parent = el(key)
      parent.replaceChildren()
      state[key].forEach((row, i) =>
        row.forEach((x, j) => {
          const field = document.createElement('input')
          field.type = 'number'
          field.step = 'any'
          field.value = String(x)
          field.setAttribute('aria-label', key + ' ' + (i + 1) + ', ' + (j + 1))
          field.readOnly = key === 'metric' && i > j
          if (field.readOnly) field.style.opacity = '.6'
          field.onchange = () => {
            const val = field.valueAsNumber,
              m = state[key].map((r) => r.slice())
            m[i][j] = val
            if (key === 'metric') m[j][i] = val
            try {
              validate({ ...state, [key]: m })
              remember()
              state[key] = m
              el('formError').textContent = ''
              if (key === 'metric') parent.querySelectorAll('input')[j * 3 + i].value = String(val)
              summary()
            } catch {
              field.value = String(state[key][i][j])
              el('formError').textContent =
                'Use finite numbers up to ±1,000,000 and an invertible basis.'
            }
          }
          parent.append(field)
        }),
      )
    }
    summary()
  }
  el('config').onclick = () => {
    if (dialog.open) {
      dialog.close()
      return
    }
    form()
    dialog.show()
  }
  el('done').onclick = () => dialog.close()
  el('standard').onclick = () => {
    remember()
    state.basis = I
    form()
  }
  el('skew').onclick = () => {
    remember()
    state.basis = [
      [1, 1, 0],
      [0, 1, 0],
      [0, 0, 1],
    ]
    form()
  }
  el('adapt').onclick = () => {
    remember()
    state.basis = principal(state.metric).frame
    form()
  }
  el('euclid').onclick = () => {
    remember()
    state.metric = I
    form()
  }
  el('lorentz').onclick = () => {
    remember()
    state.metric = standardMetric
    form()
  }
  input('signature').onpointerdown = remember
  input('signature').onkeydown = remember
  input('signature').oninput = () => {
    state.metric = state.metric.map((r) => r.slice())
    state.metric[2][2] = +input('signature').value
    form()
  }
  window.addEventListener('pagehide', clean)
  return {
    sync,
    get: () => state,
    restore: (d?: State) => {
      const next = d === undefined ? defaults() : validate(d)
      clean()
      state = next
    },
    preset,
  }
}
