import { studioElement } from './lab-window.ts'
const get = (id: string) => studioElement(id)
export type Action = [string, () => void]
export function menuPosition(
  x: number,
  y: number,
  w: number,
  h: number,
  width: number,
  height: number,
) {
  return [Math.max(4, Math.min(x, width - w - 6)), Math.max(4, Math.min(y, height - h - 6))]
}
export function contextActions() {
  const popup = document.createElement('div')
  popup.className = 'viewActions'
  popup.popover = 'auto'
  popup.setAttribute('role', 'dialog')
  document.body.append(popup)
  function action(parent: HTMLElement, [label, run]: Action) {
    const b = document.createElement('button')
    b.textContent = label
    b.onclick = () => {
      popup.hidePopover()
      run()
    }
    parent.append(b)
    return b
  }
  function display(
    label: string,
    actions: Action[],
    x: number,
    y: number,
    owner: Document = document,
  ) {
    if (popup.ownerDocument !== owner) owner.body.append(popup)
    popup.replaceChildren()
    const title = document.createElement('strong')
    title.textContent = label
    popup.append(title)
    popup.setAttribute('aria-label', label)
    for (const item of actions) action(popup, item)
    popup.showPopover()
    const [left, top] = menuPosition(
      x,
      y,
      popup.offsetWidth,
      popup.offsetHeight,
      owner.defaultView!.innerWidth,
      owner.defaultView!.innerHeight,
    )
    popup.style.left = left + 'px'
    popup.style.top = top + 'px'
    popup.querySelector('button')?.focus({ preventScroll: true })
    popup.scrollTop = 0
  }
  popup.onkeydown = (e) => {
    if (!['ArrowUp', 'ArrowDown', 'Home', 'End'].includes(e.key)) return
    e.preventDefault()
    const buttons = Array.from(popup.querySelectorAll('button')),
      n = buttons.length
    buttons[
      e.key === 'Home'
        ? 0
        : e.key === 'End'
          ? n - 1
          : (buttons.indexOf(popup.ownerDocument.activeElement as HTMLButtonElement) +
              (e.key === 'ArrowDown' ? 1 : -1) +
              n) %
            n
    ].focus()
  }
  return { display, action }
}
export function viewActions(
  select: (name: string) => void,
  selected: () => string,
  center: () => void,
  camera: (id: string) => void,
  editing: () => Action[],
  home: () => void,
) {
  const graph = get('benchGraph'),
    world = get('probeWorld')
  const { display, action } = contextActions()
  const byId = (id: string) => () => get(id).click()
  const tools = (id: string, label: string) => {
    const toolbar = document.createElement('div')
    toolbar.className = 'quickTools'
    toolbar.setAttribute('role', 'group')
    toolbar.setAttribute('aria-label', label)
    get(id).prepend(toolbar)
    return toolbar
  }
  const sheet = tools('diagramWindow', 'Schematic tools'),
    plot = get('probeTools')
  function view(i: number) {
    if (get('benchPanels').classList.contains('graphOnly')) get('bothPanes').click()
    const v = get('objectView') as HTMLSelectElement
    v.selectedIndex = i
    v.dispatchEvent(new Event('change'))
  }
  const directions: Action[] = ['XY', 'XZ', 'YZ', '−', '+'].map((key) => [key, () => camera(key)])
  const locate: Action = ['Find selection', center]
  action(sheet, locate)
  action(sheet, ['Translate', byId('translateDiagram')])
  action(sheet, ['Home', home])
  action(sheet, ['Objects', byId('showObjects')])
  for (const a of directions) action(plot, a)
  function open(plotMode: boolean, background: boolean, x: number, y: number) {
    const list: Action[] = []
    const add = (id: string) => {
      const b = get(id) as HTMLButtonElement
      if (!b.hidden && !b.disabled) list.push([b.textContent!, byId(id)])
    }
    if (background) {
      for (const key of [
        'newBlank',
        'addNode',
        'newSheet',
        'arrangeNodes',
        'groupNodes',
        'benchUndo',
        'benchRedo',
        'upGroup',
        'showObjects',
      ])
        add(key)
      list.push(locate)
    } else {
      if (!plotMode) list.push(...editing())
      if (plotMode) {
        list.push(
          ...directions.map(([key, fn]): Action => [
            key === '+' ? 'Zoom in' : key === '−' ? 'Zoom out' : 'Look at ' + key + ' plane',
            fn,
          ]),
        )
        for (const key of ['x', 'y', 'z', '0'])
          list.push(['Probe → ' + (key === '0' ? 'origin' : 'e' + key), () => camera(key)])
        add('fixedProbe')
        add('probeFit')
      }
      for (const [i, name] of ['Geometry', 'Components', 'Expression', 'Numerical'].entries())
        list.push([name, () => view(i)])
      for (const b of get('nodeInfo').querySelectorAll<HTMLButtonElement>(':scope > button')) {
        if (!b.disabled && !b.hidden)
          list.push([
            b.textContent!,
            () => {
              if (
                b.dataset.definition !== undefined &&
                get('benchPanels').classList.contains('noDock')
              )
                get('toggleDock').click()
              b.click()
            },
          ])
      }
      add('translateDiagram')
      add('expandMap')
      add('enterMap')
      if (!plotMode) list.push(locate)
    }
    display(
      background ? 'Schematic' : (plotMode ? 'Camera · ' : 'Object · ') + selected(),
      list,
      x,
      y,
      (plotMode ? world : graph).ownerDocument,
    )
  }
  for (const surface of [graph, world, get('objectBody')]) {
    surface.oncontextmenu = (e) => {
      if ((e.target as Element).closest('input,textarea,select') || e.shiftKey) return
      e.preventDefault()
      const card = (e.target as Element).closest<HTMLElement>('.mathCard')
      if (card?.dataset.name) select(card.dataset.name)
      open(surface === world, surface === graph && !card, e.clientX, e.clientY)
    }
  }
  for (const bar of [sheet, plot]) {
    const b = action(bar, [
      bar === sheet ? 'Object actions…' : 'Camera…',
      () => {
        const r = b.getBoundingClientRect()
        open(bar === plot, false, r.left, r.bottom + 4)
      },
    ])
  }
}
