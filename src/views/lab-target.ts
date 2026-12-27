import { linkedViews } from './linked-views.ts'
import { validId } from '../schematic/identity.ts'
import { studioFile, check } from '../project/archive.ts'
import { button, tag } from './studio-editors.ts'
import type { NodeResult } from '../schematic/schematic.ts'

// Labs share a reference. Capturing a new computation is always explicit.
export function labTarget(root: HTMLElement) {
  let id = '',
    list: NodeResult[] = [],
    selected = ''
  const links = linkedViews(root, () => id)
  root.addEventListener('release-lab-target', () => {
    id = ''
    refresh()
  })
  const rows: HTMLElement[] = []
  const find = () => list.find((n) => n.objectId === id)
  function refresh() {
    links.refresh()
    refreshRows()
  }
  function refreshRows() {
    for (const row of rows) {
      const current = find()
      const pin = row.querySelector('button')!
      pin.disabled = !list.some((n) => n.name === selected)
      row.querySelector('small')!.textContent = id
        ? current
          ? 'Target · ' + current.name + ' · ' + id.slice(4, 12)
          : 'Target unavailable · repin or release'
        : 'Target · Workbench selection'
      row.lastElementChild!.toggleAttribute('hidden', !id)
    }
  }
  root.addEventListener('object-change', (e) => {
    const d = (e as CustomEvent).detail
    list = d.path.length ? [] : d.list
    selected = d.selected
    refreshRows()
  })
  studioFile.register(
    'labTarget',
    () => id,
    (raw) => {
      check(raw === '' || validId(raw), 'Invalid lab reference')
      return () => {
        id = raw
        refresh()
      }
    },
    () => '',
  )
  function pin() {
    id = list.find((n) => n.name === selected)?.objectId ?? ''
    refresh()
  }
  function attach(use: HTMLElement) {
    const row = tag('span', 'controls')
    row.title =
      'Shared by linked views. Use Workbench to recompute. Local pins override the shared choice.'
    row.append(
      tag('small'),
      button('Pin selection', pin),
      button('Release', () => {
        id = ''
        refresh()
      }),
    )
    rows.push(row)
    use.after(row)
    refresh()
  }
  function name(lab: string) {
    const n = links.current(lab)
    if (!n)
      throw Error(
        'Pinned tensor unavailable. Restore it, pin a new selection or release the target.',
      )
    return n.name
  }
  return { name, attach, pin, ...links }
}
