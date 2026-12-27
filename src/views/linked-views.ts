import { studioFile, check } from '../project/archive.ts'
import { tab, initialDesk } from '../project/studio.ts'
import { validId } from '../schematic/identity.ts'
import type { NodeResult } from '../schematic/schematic.ts'
import { tag, button, content } from './studio-editors.ts'
import { linkedProof } from './linked-proof.ts'
import { lab } from './lab-kit.ts'
import { tileWindows } from './toolboxes.ts'

const modes = [
  'Components',
  'Sphere',
  'Chart',
  'Expression',
  'Schematic',
  'Measures',
  'Proof',
] as const
type Mode = (typeof modes)[number]
type State = { pin: string; mode: Mode; rows: number[] }
const dedicated = new Map<string, Mode>([
  ['linkedGeometry', 'Sphere'],
  ['linkedComponents', 'Components'],
  ['linkedProof', 'Proof'],
])
export function linkedViews(root: HTMLElement, globalPin: () => string) {
  let nodes: NodeResult[] = [],
    selected = '',
    choose = (name: string) => {}
  const states = new Map<string, State>()
  const updates = new Map<string, () => void>()
  const desk = initialDesk()
  function current(id: string) {
    const pin = states.get(id)?.pin || globalPin()
    return nodes.find((n) => (pin ? n.objectId === pin : n.name === selected))
  }
  function refresh() {
    for (const f of updates.values()) f()
  }
  root.addEventListener('object-change', (e) => {
    const data = (e as CustomEvent).detail
    nodes = data.path.length ? [] : data.list
    selected = data.selected
    choose = data.choose
    refresh()
  })
  for (const [id, mode] of dedicated)
    lab(
      id,
      'Linked · ' + (mode === 'Sphere' ? 'Geometry' : mode),
      '<div class="linkedHost"></div>',
      660,
    )
  function attach(panel: HTMLElement) {
    const id = panel.id,
      mode = dedicated.get(id)
    if (states.has(id)) return
    const state: State = { pin: '', mode: mode ?? 'Components', rows: [1, 2] }
    states.set(id, state)
    const shell = tag('details', 'linkedObject')
    shell.open = !!mode
    const title = tag('summary'),
      body = tag('div', 'linkContent')
    shell.append(title, body)
    if (mode) panel.querySelector('.linkedHost')!.append(shell)
    else panel.querySelector(':scope > .floatHead')!.after(shell)
    let clean: (() => void) | undefined
    const t = tab('Components')
    function update() {
      clean?.()
      clean = undefined
      if (panel.hidden) {
        body.replaceChildren()
        return
      }
      const n = current(id)
      const fixed = state.pin || globalPin()
      title.textContent =
        (state.pin ? 'Pinned' : fixed ? 'Shared pin' : 'Linked') +
        ' · ' +
        (n ? n.name + '  /  ' + n.kind : fixed ? 'Object unavailable' : 'Select a project object')
      body.replaceChildren()
      if (!shell.open) return
      const bar = tag('div', 'linkBar')
      const pick = tag('select')
      pick.setAttribute('aria-label', 'Select Workbench object')
      pick.add(new Option('Choose a tensor…', ''))
      for (const a of nodes) pick.add(new Option(a.name + ' · ' + a.kind, a.name))
      pick.value = n?.name ?? ''
      pick.onchange = () => {
        if (!pick.value) return
        state.pin = ''
        root.dispatchEvent(new Event('release-lab-target'))
        choose(pick.value)
      }
      const pin = button(
        state.pin ? 'Follow' : 'Pin here',
        () => {
          state.pin = state.pin ? '' : (n?.objectId ?? '')
          update()
        },
        state.pin ? 'Follow shared selection' : 'Keep this identity in this panel',
      )
      pin.disabled = !n?.objectId && !state.pin
      const views = tag('select')
      views.setAttribute('aria-label', 'Linked view')
      for (const v of modes) views.add(new Option(v === 'Sphere' ? 'Geometry' : v, v))
      views.value = state.mode
      views.onchange = () => {
        state.mode = views.value as Mode
        update()
      }
      bar.append(pick, pin, views)
      if (globalPin())
        bar.append(
          button('Release shared pin', () => root.dispatchEvent(new Event('release-lab-target'))),
        )
      body.append(bar)
      if (!n) {
        body.append(
          tag(
            'small',
            '',
            fixed
              ? 'Restore this identity or release the pin. A matching name cannot replace it.'
              : 'Select a tensor at the project level.',
          ),
        )
        return
      }
      const meta = tag(
        'small',
        '',
        n.objectId?.slice(0, 12) +
          ' · ' +
          n.op +
          ' · ' +
          n.value.length +
          ' entries' +
          (mode ? '' : ' · Inspect only. Lab inputs change separately.'),
      )
      meta.title = n.objectId ?? ''
      const box = tag('div', 'linkBody')
      body.append(meta, box)
      try {
        if (state.mode === 'Proof') {
          linkedProof(box, n, state.rows, update)
        } else {
          t.view = state.mode
          clean =
            content(
              box,
              n,
              nodes,
              t,
              desk,
              (name) => {
                state.pin = ''
                root.dispatchEvent(new Event('release-lab-target'))
                choose(name)
              },
              undefined,
              () => {
                if (t.view === 'Components') state.mode = 'Components'
                update()
              },
            ) || undefined
        }
      } catch (e) {
        box.append(tag('small', '', String(e)))
      }
    }
    updates.set(id, update)
    shell.ontoggle = update
    new MutationObserver(update).observe(panel, { attributeFilter: ['hidden'] })
    update()
  }
  root.addEventListener('install-linked-views', () => {
    for (const head of root.querySelectorAll<HTMLElement>('.floatHead')) {
      const panel = head.parentElement!
      if (
        panel.querySelector(':scope > .kit.experiment') ||
        ['physicsPanel', 'spinLab', 'observation', 'translator'].includes(panel.id)
      )
        attach(panel)
    }
  })
  studioFile.register(
    'linkedViews',
    () => Array.from(states, ([id, s]) => ({ id, ...s, rows: [...s.rows] })),
    (saved) => {
      check(
        Array.isArray(saved) &&
          saved.length <= states.size &&
          new Set(saved.map((x) => x.id)).size === saved.length,
      )
      for (const item of saved)
        check(
          states.has(item.id) &&
            modes.includes(item.mode) &&
            (item.pin === '' || validId(item.pin)) &&
            Array.isArray(item.rows) &&
            item.rows.length === 2 &&
            item.rows[0] !== item.rows[1] &&
            item.rows.every((x) => Number.isInteger(x) && x >= 1 && x <= 16384),
        )
      return () => {
        for (const [id, s] of states) {
          const next = saved.find((x) => x.id === id)
          s.pin = next?.pin ?? ''
          s.mode = next?.mode ?? dedicated.get(id) ?? 'Components'
          s.rows = next ? [...next.rows] : [1, 2]
        }
        refresh()
      }
    },
    () => [],
  )
  return { current, refresh, open: () => tileWindows('linkedComponents', 'linkedProof') }
}
