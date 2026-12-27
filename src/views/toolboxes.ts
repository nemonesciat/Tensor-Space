import { labWindow, corePanels, displays } from './lab-window.ts'
type Bounds = { x: number; y: number; w: number; h: number }
export function constrain(b: Bounds, width: number, height: number) {
  const w = Math.min(width - 8, Math.max(300, b.w)),
    h = Math.min(height - 8, Math.max(152, b.h))
  return {
    x: Math.max(4, Math.min(width - w - 4, b.x)),
    y: Math.max(4, Math.min(height - h - 4, b.y)),
    w,
    h,
  }
}
let z = 50
const windows = new Map<
  string,
  { panel: HTMLElement; open: () => void; close: () => void; position: (b: Bounds) => void }
>()
export function windowLayout() {
  return Array.from(windows, ([id, { panel }]) => ({
    id,
    x: parseFloat(panel.style.left),
    y: parseFloat(panel.style.top),
    w: parseFloat(panel.style.width),
    h: parseFloat(panel.style.height),
  })).filter((v) => windows.get(v.id)!.panel.classList.contains('floating'))
}
export function showWindow(id: string) {
  windows.get(id)?.open()
}
export function tileWindows(first: string, second: string) {
  const wide = innerWidth >= 760
  const w = wide ? (innerWidth - 12) / 2 : innerWidth - 8
  const h = wide ? innerHeight - 8 : (innerHeight - 12) / 2
  ;[first, second].forEach((id, i) => {
    const item = windows.get(id)
    if (!item) return
    item.open()
    item.position({ x: 4 + (wide ? i * (w + 4) : 0), y: 4 + (wide ? 0 : i * (h + 4)), w, h })
  })
}
export function closeWindows() {
  for (const p of windows.values()) p.close()
}
export function prepareWindows(list: ReturnType<typeof windowLayout>) {
  if (
    !Array.isArray(list) ||
    list.length > windows.size ||
    new Set(list.map((v) => v.id)).size !== list.length ||
    list.filter((v) => ['diagramWindow', 'probePane'].includes(v.id)).length > 1
  )
    throw Error('Invalid window set')
  for (const v of list)
    if (!windows.has(v.id) || ![v.x, v.y, v.w, v.h].every(Number.isFinite) || v.w <= 0 || v.h <= 0)
      throw Error('Invalid window')
  return () => {
    closeWindows()
    for (const v of list) {
      const p = windows.get(v.id)!
      p.open()
      p.position(v)
    }
  }
}
const panels = new Map<HTMLElement, () => void>()
export function dockPanel(panel: HTMLElement) {
  panels.get(panel)?.()
}
export function toolbox(
  panel: HTMLElement,
  title: string,
  launch: HTMLElement,
  width: number,
  height: number,
  standalone = false,
) {
  const key = 'tensor-space.float.1.' + panel.id
  const head = document.createElement('div'),
    handle = document.createElement('span'),
    dock = document.createElement('button')
  head.className = 'floatHead'
  handle.textContent = '⠿  ' + title
  handle.tabIndex = 0
  handle.title = 'Drag or move with arrow keys. Shift + arrows resizes.'
  dock.textContent = standalone ? 'Close' : 'Dock'
  dock.setAttribute('aria-label', dock.textContent + ' ' + title)
  const maximize = document.createElement('button')
  let restoreBox: Bounds | undefined
  maximize.textContent = 'Maximize'
  head.append(handle)
  maximize.dataset.maximize = ''
  const external =
    corePanels.includes(panel.id) || (standalone && panel.querySelector(':scope > .kit.experiment'))
      ? labWindow(panel, title, head)
      : undefined
  if (standalone) head.append(maximize)
  head.append(dock)
  const full = () => ({ x: 4, y: 4, w: innerWidth - 8, h: innerHeight - 8 })
  maximize.onclick = () => {
    if (!saved) return
    const prior = restoreBox
    restoreBox = prior ? undefined : saved
    maximize.textContent = prior ? 'Maximize' : 'Restore'
    panel.style.resize = prior ? '' : 'none'
    place(prior ?? full())
    save()
  }
  panel.prepend(head)
  let saved: Bounds | undefined
  const active = () => panel.classList.contains('floating')
  const front = () => {
    if (active()) panel.style.zIndex = String(++z)
  }
  function place(box: Bounds) {
    const b = constrain(box, innerWidth, innerHeight)
    Object.assign(panel.style, {
      left: b.x + 'px',
      top: b.y + 'px',
      width: b.w + 'px',
      height: b.h + 'px',
    })
    saved = b
  }
  function save() {
    try {
      localStorage.setItem(
        key,
        JSON.stringify({ active: active() && !standalone, box: restoreBox ?? saved }),
      )
    } catch {}
  }
  function close() {
    external?.restore()
    if (!active()) return
    if (restoreBox) maximize.click()
    panel.classList.remove('floating')
    if (standalone) panel.hidden = true
    for (const name of ['left', 'top', 'width', 'height', 'z-index'])
      panel.style.removeProperty(name)
    launch.hidden = false
    launch.setAttribute('aria-expanded', 'false')
    save()
  }
  function open() {
    if (panel.id === 'tsrLab' && panel.closest('#benchDock')) {
      panel.ownerDocument.defaultView?.focus()
      return
    }
    if (external?.away()) {
      external.focus()
      return
    }
    for (const [node, restore] of panels)
      if (node !== panel && (node.contains(panel) || panel.contains(node))) restore()
    const count =
      [...panels.keys()].filter(
        (n) => n.classList.contains('floating') && n.getClientRects().length,
      ).length % 6
    panel.hidden = false
    panel.classList.add('floating')
    launch.hidden = !standalone
    launch.setAttribute('aria-expanded', 'true')
    place(
      saved ?? {
        x: innerWidth - width - 35 - count * 42,
        y: 105 + count * 34,
        w: width,
        h: height,
      },
    )
    panel.scrollTop = 0
    front()
    save()
  }
  panels.set(panel, close)
  if (panel.id && !['matrixEditor', 'matrixLab'].includes(panel.id))
    windows.set(panel.id, {
      panel,
      open,
      close,
      position: (b) => {
        if (restoreBox) maximize.click()
        place(b)
        save()
      },
    })
  launch.onclick = () => {
    if (external?.away()) {
      external.focus()
      return
    }
    if (active() && standalone) {
      front()
      handle.focus()
      return
    }
    open()
    handle.focus({ preventScroll: true })
  }
  dock.onclick = () => {
    close()
    launch.focus({ preventScroll: true })
  }
  panel.addEventListener('pointerdown', front, true)
  panel.addEventListener('focusin', front)
  handle.onpointerdown = (e) => {
    if (external?.away() || restoreBox || e.button !== 0 || !saved) return
    const box = saved,
      dx = e.clientX - box.x,
      dy = e.clientY - box.y
    handle.setPointerCapture(e.pointerId)
    handle.onpointermove = (m) => {
      if (handle.hasPointerCapture(m.pointerId))
        place({ ...box, x: m.clientX - dx, y: m.clientY - dy })
    }
    handle.onlostpointercapture = () => {
      handle.onpointermove = null
      save()
    }
  }
  handle.onkeydown = (e) => {
    if (external?.away()) return
    if (e.key === 'Escape') {
      dock.click()
      return
    }
    if (
      restoreBox ||
      !saved ||
      !['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)
    )
      return
    e.preventDefault()
    const dx = e.key === 'ArrowLeft' ? -16 : e.key === 'ArrowRight' ? 16 : 0,
      dy = e.key === 'ArrowUp' ? -16 : e.key === 'ArrowDown' ? 16 : 0
    const { x, y, w, h } = saved
    place(e.shiftKey ? { x, y, w: w + dx, h: h + dy } : { x: x + dx, y: y + dy, w, h })
    save()
  }
  window.addEventListener('resize', () => {
    if (!external?.away() && active() && saved) place(restoreBox ? full() : saved)
  })
  new ResizeObserver(() => {
    if (external?.away() || !active() || !saved || !panel.offsetWidth || !panel.offsetHeight) return
    if (panel.offsetWidth !== Math.round(saved.w) || panel.offsetHeight !== Math.round(saved.h)) {
      place({ ...saved, w: panel.offsetWidth, h: panel.offsetHeight })
      save()
    }
  }).observe(panel)
  try {
    const state = JSON.parse(localStorage.getItem(key) || 'null')
    if (state?.box && ['x', 'y', 'w', 'h'].every((k) => Number.isFinite(state.box[k]))) {
      saved = state.box
      if (state.active && !standalone) {
        const hidden = panel.hidden
        open()
        panel.hidden = hidden
      }
    }
  } catch {}
  return { open, close }
}
export function installToolboxes() {
  const get = (id: string) => document.getElementById(id)!
  function attach(id: string, label: string, target: Element, w: number, h: number) {
    const launch = document.createElement('button')
    launch.textContent = '↗ Float'
    launch.className = 'floatLaunch'
    launch.title = 'Float ' + label
    launch.setAttribute('aria-label', launch.title)
    target.prepend(launch)
    toolbox(get(id), label, launch, w, h)
  }
  const model = get('modelPanel')
  attach('modelPanel', 'Model controls', get('viewChoice'), 390, 780)
  for (const [i, label] of ['Model settings', 'Source', 'Tensor field', 'Functional'].entries()) {
    const section = model.querySelectorAll('section')[i + 1]
    section.id = 'modelTool' + i
    attach(section.id, label, section, 410, [415, 520, 345, 360][i])
  }
  attach('benchDock', 'Inspector', get('benchDock').querySelector('.benchBar')!, 445, 720)
  attach('probePane', '3D map', get('probeTools'), 780, 660)
  attach('motion', 'Timeline', get('motion').querySelector('.benchBar')!, 865, 275)
  for (const [root, target] of [
    [model, get('viewChoice')],
    [get('bench'), get('groupBar')],
  ]) {
    const reset = document.createElement('button')
    reset.textContent = 'Dock all'
    reset.title = 'Return all floating tools in this workspace'
    reset.onclick = () => {
      if (root.id === 'bench') for (const d of displays.values()) d.restore()
      for (const [node, restore] of panels) if (root.contains(node)) restore()
    }
    target.append(reset)
  }
}
