import { toolbox, dockPanel } from './toolboxes.ts'
export type Insert = (source: string) => string
let insertIntoBench: Insert
let activeTransfer: ((message: string) => void) | undefined
export function registerLabInsert(insert: Insert) {
  insertIntoBench = insert
}
export function transferResult(message: string) {
  activeTransfer?.(message)
  return message
}
export const fmt = (x: number) => String(+x.toFixed(4))
// A lab can reuse its existing validated action or expose a source builder.
export function labTransfer(
  panel: HTMLElement,
  root: HTMLElement,
  label: string,
  build: () => string | void,
  live = false,
) {
  const shortcut = document.createElement('button')
  shortcut.textContent = live ? 'Insert live node ↗' : 'To schematic ↗'
  if (live) shortcut.dataset.liveTransfer = ''
  else shortcut.dataset.transfer = ''
  shortcut.title = label + ' · adds an independent copy to Workbench'
  const head = panel.querySelector('.floatHead')!
  head.insertBefore(shortcut, head.querySelector('button'))
  const note = document.createElement('small')
  note.textContent = label + ' · independent copy · Undo in Workbench'
  root.prepend(note)
  shortcut.onclick = () => {
    let message = ''
    activeTransfer = (m) => {
      message = m
    }
    try {
      const code = build()
      if (typeof code === 'string') message = insertIntoBench(code)
      if (message.startsWith('Inserted ')) {
        dockPanel(panel)
        if (document.getElementById('benchPanels')?.classList.contains('plotOnly'))
          document.getElementById('bothPanes')!.click()
        document.getElementById('benchStatus')!.textContent = label + ' · ' + message
      } else {
        note.textContent = message || 'Apply current edits or select a supported result first.'
        panel.scrollTop = 0
      }
    } catch (e) {
      note.textContent = String(e)
      panel.scrollTop = 0
    } finally {
      activeTransfer = undefined
    }
  }
}

export function lab(id: string, title: string, html: string, width = 710) {
  const menu = document.getElementById('labMenu') as HTMLSelectElement
  const item = new Option(title, id)
  menu.add(item)
  const trigger = document.createElement('button')
  const panel = document.createElement('div')
  panel.id = id
  panel.hidden = true
  panel.innerHTML = '<div class="kit experiment">' + html + '<small role="status"></small></div>'
  document.getElementById('bench')!.append(panel)
  toolbox(panel, title, trigger, width, 850, true)
  menu.addEventListener('change', () => {
    if (menu.value === id) {
      trigger.click()
      menu.selectedIndex = 0
    }
  })
  const root = panel.querySelector<HTMLElement>('.experiment')!
  function q<T extends HTMLElement = HTMLButtonElement>(selector: string) {
    return root.querySelector<T>(selector)!
  }
  function sliders(
    selector: string,
    settings: [string, number, number, number, number][],
    change: () => void,
  ) {
    return settings.map(([name, min, max, step, value]) => {
      const label = document.createElement('label'),
        s = document.createElement('input'),
        out = document.createElement('span')
      label.append(name, s, out)
      q(selector).append(label)
      s.type = 'range'
      s.min = String(min)
      s.max = String(max)
      s.step = String(step)
      s.value = out.textContent = String(value)
      s.oninput = () => {
        out.textContent = s.value
        change()
      }
      return s
    })
  }
  let frame = 0
  function stop() {
    cancelAnimationFrame(frame)
    frame = 0
  }
  function play(step: (dt: number) => boolean) {
    stop()
    let last = performance.now()
    function loop(now: number) {
      if (!panel.getClientRects().length || !step(Math.max(0, Math.min(60, now - last)) / 1000)) {
        stop()
        return
      }
      last = now
      frame = requestAnimationFrame(loop)
    }
    frame = requestAnimationFrame(loop)
  }
  function snapshot(insert: Insert, source: () => string) {
    q('.send').onclick = () => {
      stop()
      q('[role=status]').textContent = insert(source())
    }
  }
  const transfer = (label: string, build: () => string | void, live = false) =>
    labTransfer(panel, root, label, build, live)
  const existing = root.querySelector<HTMLButtonElement>(
    id === 'paperXIV' ? '[data-send]' : 'button[data-insert],button.send',
  )
  if (existing)
    transfer(existing.textContent!.trim(), () => {
      const target =
        existing.hidden || existing.disabled
          ? root.querySelector<HTMLButtonElement>('button.snapshot:not([hidden]):not(:disabled)')
          : existing
      target?.click()
    })
  return { root, panel, q, sliders, play, stop, snapshot, transfer, open: () => trigger.click() }
}
export function plot(canvas: HTMLCanvasElement, h: number) {
  canvas.width = 1280
  canvas.height = h * 2
  const c = canvas.getContext('2d')!
  c.scale(2, 2)
  function line(points: number[][], color: string, width = 1) {
    c.beginPath()
    c.strokeStyle = color
    c.lineWidth = width
    points.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)))
    c.stroke()
  }
  function dot([x, y]: number[], r: number, color: string) {
    c.fillStyle = color
    c.beginPath()
    c.arc(x, y, r, 0, Math.PI * 2)
    c.fill()
  }
  function text(s: string, x: number, y: number, color = '#c5d7ec') {
    c.font = '14px Consolas, monospace'
    c.fillStyle = color
    c.fillText(s, x, y)
  }
  return { c, line, dot, text, clear: () => c.clearRect(0, 0, 640, h) }
}
