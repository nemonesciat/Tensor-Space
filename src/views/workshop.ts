import { studioElement } from './lab-window.ts'
import { multiDisplay } from './multi-display.ts'
import { displays } from './lab-window.ts'
import { commands } from './commands.ts'
import { explorerWorld, worldEligible } from './world-ui.ts'
import { button, tag } from './studio-editors.ts'
import type { NodeResult } from '../schematic/schematic.ts'
import { studioFile, check } from '../project/archive.ts'

const get = (id: string) => studioElement(id)
export function workshop(place?: (v: number[]) => void) {
  const bench = get('bench'),
    top = bench.querySelector<HTMLElement>('.benchBar')!,
    group = get('groupBar')
  const explorer = button('Explorer ▾', () => toggle()),
    panel = tag('div', 'worldMenu')
  explorer.id = 'explorerMenu'
  panel.id = 'worldMenu'
  panel.hidden = true
  get('benchTab').after(explorer)
  document.body.append(panel)
  explorer.setAttribute('aria-controls', panel.id)
  function toggle(open = panel.hidden) {
    panel.hidden = !open
    explorer.setAttribute('aria-expanded', String(open))
    if (open) {
      const r = explorer.getBoundingClientRect()
      panel.style.top = Math.max(0, r.bottom + 6) + 'px'
      panel.style.left =
        Math.max(4, Math.min(innerWidth - panel.offsetWidth - 6, r.left - 32)) + 'px'
    }
  }
  const world = explorerWorld()
  const worlds = [
    ['modelTab', 'Model', 'Apply fields to surfaces or XYZ data'],
    ['network', 'Network', 'Connect maps and contract indices'],
    ['spaces', 'Spaces', 'Compare one chain on different inputs'],
    ['branchTab', 'Three legs', 'Explore exact 2 × 2 × 2 tensors'],
    ['curvature', 'Curvature', 'Inspect Riemann, Ricci and Weyl components'],
  ]
  panel.append(tag('small', '', 'EXPLORE A PROJECT'))
  const launchWorld = button('World', () => world.open(), 'Open Explorer World')
  launchWorld.className = 'on'
  launchWorld.append(tag('small', '', 'Arrange and compare multiple tensors'))
  panel.append(launchWorld)
  for (const [id, name, description] of worlds) {
    const original = get(id) as HTMLButtonElement
    original.hidden = true
    const b = button(name, () => original.click(), name + ' · ' + description)
    b.append(tag('small', '', description))
    b.disabled = original.disabled
    if (b.disabled) b.lastElementChild!.textContent = 'WebGL required'
    if (id === 'modelTab' && !place) {
      b.firstChild!.textContent = 'Walk'
      b.lastElementChild!.textContent = 'Geodesic walk · 3D Model needs WebGL'
    }
    panel.append(b)
    original.addEventListener('click', () => {
      toggle(false)
      explorer.classList.add('on')
      explorer.textContent = 'Explorer · ' + name + ' ▾'
    })
  }
  for (const id of ['benchTab', 'proofTab'])
    get(id).addEventListener('click', () => {
      toggle(false)
      explorer.classList.remove('on')
      explorer.textContent = 'Explorer ▾'
    })
  const select = tag('select')
  select.setAttribute('aria-label', 'Workbench map to place')
  const add = button('Place in Model ↗', () => {
    const n = maps.find((x) => x.name === select.value)
    if (n && place) {
      toggle(false)
      place([...n.value])
    }
  })
  let maps: NodeResult[] = [],
    eligible: NodeResult[] = []
  function options(list: NodeResult[], selected: string) {
    eligible = list.filter(worldEligible)
    maps = list.filter((n) => n.kind === 'map' && n.value.length === 9 && !n.axes)
    select.replaceChildren(...maps.map((n) => new Option(n.name + ' · ' + n.op, n.name)))
    if (maps.some((n) => n.name === selected)) select.value = selected
    select.disabled = add.disabled = !maps.length || !place
    if (!maps.length) select.add(new Option('Select a map in Workbench', ''))
  }
  bench.addEventListener('object-change', (e) => {
    const { list, selected } = (e as CustomEvent).detail
    options(list, selected)
  })
  options([], '')
  explorer.title = 'Drop a tensor here to add a snapshot to World'
  explorer.ondragover = (e) => {
    if (e.dataTransfer?.types.includes('application/x-workbench-map')) {
      e.preventDefault()
      explorer.classList.add('dropMap')
    }
  }
  explorer.ondragleave = () => explorer.classList.remove('dropMap')
  explorer.ondrop = (e) => {
    e.preventDefault()
    explorer.classList.remove('dropMap')
    const name = e.dataTransfer?.getData('application/x-workbench-map')
    const n = eligible.find((item) => item.name === name)
    if (n) world.open(false, n)
  }
  panel.append(tag('small', '', 'WORKBENCH SNAPSHOT · REPLACES MODEL INPUT'), select, add)
  document.addEventListener('click', (e) => {
    if (!panel.hidden && !panel.contains(e.target as Node) && e.target !== explorer) toggle(false)
  })
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !panel.hidden) {
      toggle(false)
      explorer.focus()
    }
  })

  const strip = tag('div', 'wsStrip'),
    modes = tag('div', 'wsModes')
  strip.id = 'workshopStrip'
  bench.prepend(strip)
  const focus = ['Workshop', 'Schematic', '3D view', 'Source']
  const switchTo = (i: number) => {
    const away = displays.get(['', 'diagramWindow', 'probePane', 'benchDock'][i])
    if (away?.away()) {
      expand()
      away.focus()
      return
    }
    if (bench.classList.contains('studioMode')) bench.dispatchEvent(new Event('leave-studio'))
    expand()
    bench.dataset.focus = String(i)
    Array.from(modes.children).forEach((b, j) => {
      b.classList.toggle('on', i === j)
      b.setAttribute('aria-pressed', String(i === j))
    })
    window.dispatchEvent(new Event('resize'))
  }
  focus.forEach((name, i) =>
    modes.append(
      button(name, () => switchTo(i), i ? 'Focus ' + name : 'Restore the working arrangement'),
    ),
  )
  strip.append(
    modes,
    button('World', () => world.open()),
    get('launchDesk'),
  )
  commands(switchTo, () => world.open(), panel)
  const original = Array.from(top.children)
  const dockAll = group.lastElementChild!
  const make = (label: string, items: Element[]) => {
    const tray = tag('div', 'wsTray'),
      b = button(label + ' ▾', () => expand(tray.hidden ? tray : undefined))
    b.dataset.tray = label
    tray.hidden = true
    tray.append(...items)
    group.before(tray)
    strip.append(b)
    trays.set(tray, b)
    tray.addEventListener('click', (e) => {
      if ((e.target as Element).closest('button')) expand()
    })
    tray.addEventListener('change', () => expand())
  }
  const trays = new Map<HTMLElement, HTMLElement>()
  function expand(active?: HTMLElement) {
    for (const [tray, b] of trays) {
      tray.hidden = tray !== active
      b.setAttribute('aria-expanded', String(!tray.hidden))
      b.classList.toggle('on', !tray.hidden)
    }
  }
  const ids = (...keys: string[]) => keys.map(get)
  const time = [top.querySelector('label')!, ...ids('benchT', 'benchNumber', 'tickControls')]
  const labs = [
    ...ids(
      'labMenu',
      'showManifold',
      'physicsOpen',
      'spinOpen',
      'workshopOpen',
      'observeOpen',
      'openNotebook',
      'openDiscovery',
      'figureOpen',
    ),
    get('labMenu').previousElementSibling!,
  ]
  const file = ids('benchExamples', 'newBlank', 'openBench', 'saveBench')
  const actions = ids('addNode', 'benchUndo', 'benchRedo')
  make('File', file)
  make('Build', [
    ...ids(
      'translateDiagram',
      'openGeometric',
      'openInstrument',
      'openObserver',
      'openDescent',
      'openCover',
      'openC3',
      'openC2',
      'openC1',
      'openQED',
      'openDiagramProof',
      'newSheet',
      'liveMenu',
      'arrangeNodes',
      'groupNodes',
      'expandMap',
      'myLibrary',
    ),
    ...original.filter(
      (el) =>
        el.id !== 'openLinked' &&
        !file.includes(el as HTMLElement) &&
        !actions.includes(el as HTMLElement) &&
        !labs.includes(el) &&
        !time.includes(el as HTMLElement) &&
        !el.matches('strong,.grow,input[type=file]'),
    ),
  ])
  const geometry = button('Geometry studio', () =>
    bench.dispatchEvent(new Event('geometry-studio')),
  )
  geometry.className = 'on'
  make('Labs', [geometry, ...labs])
  bench.dispatchEvent(new Event('install-linked-views'))
  const screens = multiDisplay(() => switchTo(0))
  make('Layout', [
    screens,
    ...ids(
      'openLinked',
      'showObjects',
      'workspacePreset',
      'bothPanes',
      'graphPane',
      'plotPane',
      'toggleDock',
      'workspaceLayout',
    ),
    dockAll,
  ])
  const hide = button(
    '⌃',
    () => {
      expand()
      const compact = bench.classList.toggle('quiet')
      hide.textContent = compact ? '⌄ Tools' : '⌃'
      hide.setAttribute('aria-expanded', String(!compact))
    },
    'Collapse or show workshop tools',
  )
  strip.append(
    ...actions,
    get('upGroup'),
    get('scopeName'),
    tag('span', 'grow'),
    get('motionToggle'),
    ...time,
    hide,
  )
  hide.id = 'quietTools'
  get('motionToggle').addEventListener('click', () => {
    if (bench.dataset.focus !== '0') switchTo(0)
  })
  bench.addEventListener('geometry-studio', () => expand())
  top.hidden = group.hidden = true
  bench.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') expand()
  })
  get('launchDesk').addEventListener('click', () => {
    expand()
    bench.dataset.focus = '0'
  })
  for (const id of ['bothPanes', 'graphPane', 'plotPane', 'toggleDock'])
    get(id).addEventListener('click', () => {
      if (!bench.classList.contains('studioMode')) switchTo(0)
    })
  bench.addEventListener('leave-studio', () => {
    bench.dataset.focus = '0'
    Array.from(modes.children).forEach((b, i) => {
      b.classList.toggle('on', !i)
      b.setAttribute('aria-pressed', String(!i))
    })
  })
  studioFile.register(
    'workshop',
    () => Number(bench.dataset.focus || 0),
    (v) => {
      check(Number.isInteger(v) && v >= 0 && v < focus.length)
      return () => {
        if (v) switchTo(v)
      }
    },
    () => 0,
  )
  switchTo(0)
  expand()
}
