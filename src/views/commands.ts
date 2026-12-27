import { button, tag } from './studio-editors.ts'
import type { NodeResult } from '../schematic/schematic.ts'

const get = (id: string) => document.getElementById(id)!
const groups = ['All', 'Objects', 'Views', 'Labs', 'Tools'] as const
type Group = (typeof groups)[number]
type Entry = { group: Group; title: string; hint: string; run: () => void }
const normalize = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim()
export function commands(focus: (i: number) => void, world: () => void, explorers: HTMLElement) {
  const bench = get('bench'),
    box = tag('dialog'),
    search = tag('input'),
    tabs = tag('div', 'cmdTabs'),
    list = tag('div', 'cmdList'),
    info = tag('small'),
    head = tag('div', 'cmdHead')
  const launcher = button('Find…', open, 'Find objects, views and labs (Ctrl or Cmd + K)')
  launcher.id = 'findCommand'
  get('help').before(launcher)
  box.id = 'commands'
  box.setAttribute('aria-label', 'Find in Tensor Space')
  search.type = 'text'
  search.placeholder = 'Search objects, views and labs…'
  search.setAttribute('aria-label', 'Search commands')
  search.autocomplete = 'off'
  info.setAttribute('role', 'status')
  head.append(search, button('Esc', close, 'Close search'))
  box.append(head, tabs, list, info)
  document.body.append(box)
  let group: Group = 'All',
    active = 0,
    matches: Entry[] = [],
    recent: string[] = []
  let state: {
    list: NodeResult[]
    selected: string
    choose: (name: string) => void
    path: string[]
  } = { list: [], selected: '', choose: () => {}, path: [] }
  bench.addEventListener('object-change', (e) => {
    state = (e as CustomEvent).detail
  })
  const work = (i = 0) => {
    get('benchTab').click()
    focus(i)
  }
  function entries() {
    const all: Entry[] = []
    const add = (group: Group, title: string, hint: string, run: () => void) =>
      all.push({ group, title, hint, run })
    const picked = state.list.find((n) => n.name === state.selected)
    if (picked) {
      add('Objects', picked.name, 'Selected · ' + picked.kind + ' · ' + picked.op, () => {
        work(1)
        state.choose(picked.name)
      })
    }
    add('Views', 'Explorer World', 'Live 3D wires and tensor placements', world)
    add('Views', 'Studio', 'Compare linked editors side by side', () => {
      get('benchTab').click()
      get('launchDesk').click()
    })
    const views = ['Workshop', 'Schematic', '3D view', 'Source']
    const hints = [
      'Workbench · restore split layout',
      'Diagram · nodes and wires',
      'Render the selected object',
      'Edit the Workbench program',
    ]
    views.forEach((title, i) => add('Views', title, hints[i], () => work(i)))
    add('Views', 'Proofs', 'Proof workspace', () => get('proofTab').click())
    for (const b of explorers.querySelectorAll('button')) {
      if (b.disabled || b.title === 'Open Explorer World' || !b.querySelector('small')) continue
      add('Views', b.firstChild!.textContent!, b.querySelector('small')!.textContent!, () =>
        b.click(),
      )
    }
    for (const n of state.list) {
      if (n === picked) continue
      const relation = [
        picked?.deps.includes(n.name) ? 'Input to ' + picked.name : '',
        picked && n.deps.includes(picked.name) ? 'Uses ' + picked.name : '',
      ].filter(Boolean)
      add(
        'Objects',
        n.name,
        [...relation, n.kind, n.op + '(' + n.args.join(', ').slice(0, 90) + ')'].join(' · '),
        () => {
          work(1)
          state.choose(n.name)
        },
      )
    }
    const menu = get('labMenu') as HTMLSelectElement
    for (const item of menu.options) {
      if (!item.value || item.disabled) continue
      add('Labs', item.text, 'Open laboratory', () => {
        work()
        menu.value = item.value
        menu.dispatchEvent(new Event('change', { bubbles: true }))
      })
    }
    for (const [id, title, hint] of [
      ['showManifold', 'Manifold laboratory', 'TensorScript and geodesics'],
      ['spinOpen', 'Spin lab', 'Quantum states'],
      ['physicsOpen', 'Physics', 'Physical systems'],
      ['openNotebook', 'Research notebook', 'Compare experimental results'],
      ['openDiscovery', 'Discovery', 'Parameter sweeps'],
      ['observeOpen', 'Observe', 'Observation workshop'],
      ['workshopOpen', 'Workshops', 'Guided experiments'],
    ])
      if (!get(id).hidden)
        add('Labs', title, hint, () => {
          work()
          get(id).click()
        })
    for (const [id, title, hint] of [
      ['addNode', 'Add object', 'Build a schematic node'],
      ['newSheet', 'Tensor sheet', 'Edit indexed components'],
      [
        'openDescent',
        'Sheaves and descent',
        'Propagate local tensors and reconstruct global sections',
      ],
      ['openCover', 'Cover refinement', 'Higher gluing and reconstruction obstructions'],
      ['openC3', 'Synthetic geometry', 'Sections, seams and joint kernels'],
      ['openC2', 'Arithmetic modules', 'Smith, Hermite, prime powers and intersections'],
      ['openC1', 'Cohomology', 'Complexes, exactness, obstructions and quotient witnesses'],
      ['openQED', 'Feynman diagrams', 'QED atlas, amplitudes and momentum routing'],
      ['openDiagramProof', 'Diagrammatic proof laboratory', 'Bianchi cancellations and Lean'],
      ['translateDiagram', 'Diagram translator', 'Compare contractions and edit wiring'],
      ['figureOpen', 'Figure', 'Export a diagram'],
      ['showObjects', 'Object list', 'Browse Workbench objects'],
      ['motionToggle', 'Timeline', 'Toggle playback controls'],
      ['myLibrary', 'My functions', 'Reusable definitions'],
    ])
      if (!get(id).hidden)
        add('Tools', title, hint, () => {
          work()
          get(id).click()
        })
    for (const [id, title, hint] of [
      ['projectMenu', 'Project', 'Save or open a project'],
      ['browse', 'Examples', 'Browse guided lessons'],
      ['help', 'Guide', 'Using Tensor Space'],
    ])
      add('Tools', title, hint, () => get(id).click())
    return all
  }
  const key = (item: Entry) => item.group + '/' + item.title
  function close() {
    box.close()
  }
  function run(item: Entry) {
    close()
    if (item.group !== 'Objects')
      recent = [key(item), ...recent.filter((k) => k !== key(item))].slice(0, 4)
    item.run()
  }
  function highlight() {
    Array.from(list.children).forEach((b, i) => b.classList.toggle('current', i === active))
    list.children[active]?.scrollIntoView?.({ block: 'nearest' })
    info.textContent = matches.length
      ? active +
        1 +
        ' / ' +
        matches.length +
        ' · ' +
        matches[active].title +
        '   ·   ↑ ↓ select    Enter open'
      : 'No matches. Try a shorter name or choose All.'
  }
  function render() {
    const q = normalize(search.value),
      words = q.split(/\s+/)
    matches = entries()
      .filter((item) => group === 'All' || group === item.group)
      .map((item) => {
        const title = normalize(item.title),
          text = title + ' ' + normalize(item.hint + ' ' + item.group)
        const rank = !q
          ? recent.indexOf(key(item)) < 0
            ? 5
            : recent.indexOf(key(item))
          : title === q
            ? 0
            : title.startsWith(q)
              ? 1
              : title.includes(q)
                ? 2
                : 3
        return { item, rank, keep: words.every((w) => text.includes(w)) }
      })
      .filter((x) => x.keep)
      .sort((a, b) => a.rank - b.rank)
      .map((x) => x.item)
    active = 0
    list.replaceChildren()
    for (const item of matches) {
      const b = button('', () => run(item), item.title + ' · ' + item.hint)
      b.append(tag('small', '', item.group), tag('b', '', item.title), tag('span', '', item.hint))
      list.append(b)
    }
    Array.from(tabs.children).forEach((b) =>
      b.setAttribute('aria-pressed', String(b.textContent === group)),
    )
    list.scrollTop = 0
    highlight()
  }
  for (const g of groups)
    tabs.append(
      button(g, () => {
        group = g
        render()
        search.focus()
      }),
    )
  function open() {
    if (document.querySelector('dialog[open]')) return
    group = 'All'
    search.value = ''
    box.showModal()
    render()
    search.focus()
  }
  search.oninput = render
  search.onkeydown = (e) => {
    if (e.isComposing || !matches.length) return
    if (e.key === 'Enter') {
      e.preventDefault()
      run(matches[active])
    }
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault()
      active = (active + (e.key === 'ArrowDown' ? 1 : -1) + matches.length) % matches.length
      highlight()
    }
  }
  box.onkeydown = (e) => {
    e.stopPropagation()
    if (e.key === 'Escape') {
      e.preventDefault()
      close()
    }
  }
  box.onclick = (e) => {
    if (e.target === box) close()
  }
  window.addEventListener(
    'keydown',
    (e) => {
      if (
        (e.ctrlKey || e.metaKey) &&
        !e.altKey &&
        !e.shiftKey &&
        e.key.toLowerCase() === 'k' &&
        !document.querySelector('dialog[open]')
      ) {
        e.preventDefault()
        e.stopImmediatePropagation()
        open()
      }
    },
    true,
  )
}
