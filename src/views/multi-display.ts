import { check, studioFile } from '../project/archive.ts'
import { corePanels, displays, studioElement as get, type Placement } from './lab-window.ts'
import { dockPanel, showWindow } from './toolboxes.ts'

const names: Record<string, string> = {
  diagramWindow: 'Schematic',
  probePane: '3D render',
  benchDock: 'Source & TensorScript',
  tsrLab: 'Dedicated TensorScript window',
  linkedGeometry: 'Linked geometry',
  linkedComponents: 'Linked components',
  linkedProof: 'Linked proof',
}
const hints: Record<string, string> = {
  diagramWindow: 'Wire and select objects',
  probePane: 'Orbit and probe the selection',
  benchDock: 'Run edits on the live schematic',
  tsrLab: 'Separate .tsr program · insert results',
  linkedGeometry: 'Orbit the shared object',
  linkedComponents: 'Inspect entries and slices',
  linkedProof: 'Check exact component identities',
}
const storage = 'tensor-space.displays.v1'
type Profile = { name: string; windows: Placement[] }
function validate(rows: Placement[]) {
  check(
    Array.isArray(rows) &&
      rows.length <= displays.size &&
      new Set(rows.map((b) => b.id)).size === rows.length,
    'Invalid display set',
  )
  for (const b of rows)
    check(
      displays.has(b.id) &&
        (b.script === undefined || (b.id === 'benchDock' && typeof b.script === 'boolean')) &&
        [b.x, b.y, b.w, b.h].every((v) => Number.isInteger(v) && Math.abs(v) <= 100000) &&
        b.w > 0 &&
        b.h > 0,
      'Invalid display placement',
    )
}
function current() {
  return Array.from(displays.values()).flatMap((d) => d.placement() ?? [])
}
export function multiDisplay(workshop: () => void) {
  const button = document.createElement('button')
  button.id = 'displayManager'
  button.textContent = 'Displays…'
  const dialog = document.createElement('dialog')
  dialog.id = 'displayDialog'
  dialog.setAttribute('aria-labelledby', 'displayTitle')
  dialog.innerHTML = `<div class="displayTitle"><strong id="displayTitle">Multi-Display Studio</strong><button data-close>Done</button></div>
 <p>Move each window to a monitor. Keep this project open.</p>
 <div class="displayRow"><button data-three>Three screens</button><button data-linked>Components + proof</button><button data-home>Bring all back</button></div>
 <small>Three screens keeps the schematic here and opens the 3D render and a tabbed Source / TensorScript editor separately.</small>
 <div data-rows></div>
 <div class="displayRow"><select data-labs aria-label="Additional laboratory"></select><button data-open>Pop out lab</button></div>
 <hr><strong>Saved layouts</strong>
 <div class="displayRow"><input data-name aria-label="Layout name" placeholder="Name this arrangement" maxlength="48"><button data-save>Save layout</button></div>
 <div class="displayRow"><select data-list aria-label="Saved display layouts"></select><button data-load>Restore</button><button data-delete>Delete</button></div>
 <small>Named layouts stay in this browser. Project files include the current display plan. Window position and size depend on the browser.</small>
 <div data-message role="status"></div>`
  document.body.append(dialog)
  const q = <T extends HTMLElement = HTMLButtonElement>(s: string) =>
    dialog.querySelector<T>('[data-' + s + ']')!
  const list = q<HTMLSelectElement>('list'),
    labs = q<HTMLSelectElement>('labs'),
    name = q<HTMLInputElement>('name')
  const note = (s: string) => (q('message').textContent = s)
  let profiles: Profile[] = [],
    plan: Placement[] = []
  const reopen = document.createElement('button')
  reopen.id = 'restoreDisplays'
  reopen.hidden = true
  reopen.textContent = 'Restore displays…'
  get('launchDesk').after(reopen)
  function profilesMenu() {
    list.replaceChildren(new Option('Choose a saved layout', ''))
    if (plan.length) list.add(new Option('Project display plan', 'project'))
    profiles.forEach((p, i) => list.add(new Option(p.name, String(i))))
    list.value = plan.length ? 'project' : ''
  }
  function read() {
    try {
      const data = JSON.parse(localStorage.getItem(storage) || '[]')
      check(Array.isArray(data) && data.length <= 40)
      for (const p of data) {
        check(typeof p.name === 'string' && p.name.length <= 48)
        validate(p.windows)
      }
      profiles = data
    } catch {
      note('Saved layouts are unavailable. You can still use the project file.')
    }
    profilesMenu()
  }
  function write(next: Profile[]) {
    try {
      localStorage.setItem(storage, JSON.stringify(next))
    } catch {
      note('Could not save to browser storage. Save the project instead.')
      return false
    }
    profiles = next
    profilesMenu()
    return true
  }
  const pending = new Map<string, Placement>()
  const title = (id: string) => names[id] ?? displays.get(id)!.title
  function render() {
    const host = q('rows')
    host.replaceChildren()
    const all = [
      ...new Set([...Object.keys(names), ...pending.keys(), ...current().map((b) => b.id)]),
    ]
    for (const id of all) {
      const d = displays.get(id)
      if (!d) continue
      const row = document.createElement('div')
      row.className = 'displayRow displayCard'
      const caption = document.createElement('div'),
        detail = document.createElement('small')
      caption.textContent = title(id)
      detail.textContent = hints[id] ?? 'Live experiment'
      caption.append(detail)
      row.append(caption)
      function action(text: string, fn: () => void) {
        const b = document.createElement('button')
        b.textContent = text
        b.onclick = fn
        b.dataset.panel = id
        row.append(b)
      }
      if (d.away()) {
        action('Focus', () => d.focus())
        action('Return', () => d.restore())
      } else action(pending.has(id) ? 'Retry' : 'Pop out', () => openOne(id, pending.get(id)))
      host.append(row)
    }
    const labels = current().map((b) => title(b.id))
    button.textContent = labels.length ? 'Displays · ' + labels.length : 'Displays…'
    const surface = get('benchSurface')
    surface.classList.toggle('externalGraph', !!displays.get('diagramWindow')?.away())
    surface.classList.toggle('externalRender', !!displays.get('probePane')?.away())
    get('benchPanels').classList.toggle('externalSource', !!displays.get('benchDock')?.away())
    get('bench').classList.toggle('multiScreen', !!labels.length)
  }
  function home() {
    reopen.hidden = true
    pending.clear()
    for (const d of displays.values()) d.restore()
    render()
  }
  function normalize() {
    workshop()
    for (const id of corePanels) {
      const d = displays.get(id)!
      if (!d.away()) dockPanel(d.panel)
    }
    const panels = get('benchPanels')
    panels.classList.remove('graphOnly', 'plotOnly', 'noDock')
    get('toggleDock').classList.add('on')
    for (const id of ['bothPanes', 'graphPane', 'plotPane'])
      get(id).classList.toggle('on', id === 'bothPanes')
  }
  function openOne(id: string, box?: Placement) {
    const d = displays.get(id)!
    if (d.away()) {
      d.focus()
      return
    }
    if (id === 'tsrLab') get('benchDock').dispatchEvent(new Event('show-live-source'))
    if (corePanels.includes(id)) normalize()
    else if (d.panel.hidden) showWindow(id)
    if (!d.detach(box)) {
      pending.set(id, box ?? { id, x: 30, y: 30, w: 960, h: 720 })
      note('Window blocked. Allow pop-ups or click Retry for each remaining window.')
    } else {
      pending.delete(id)
      if (!pending.size) note('Windows share the current project. Use Return to move one back.')
    }
    render()
  }
  function apply(rows: Placement[]) {
    home()
    normalize()
    if (rows.some((b) => b.script)) dockPanel(displays.get('tsrLab')!.panel)
    for (const box of rows) openOne(box.id, box)
    if (!rows.length) note('All views are in this window.')
  }
  q('linked').onclick = () =>
    apply(
      ['linkedComponents', 'linkedProof'].map((id, i) => ({
        id,
        x: 50 + i * 60,
        y: 50 + i * 60,
        w: 800,
        h: 720,
      })),
    )
  q('three').onclick = () => {
    home()
    normalize()
    dockPanel(displays.get('tsrLab')!.panel)
    openOne('probePane')
    openOne('benchDock')
  }
  q('home').onclick = () => {
    home()
    normalize()
    note('All companion windows returned.')
  }
  q('close').onclick = () => dialog.close()
  q('open').onclick = () => {
    if (labs.value) openOne(labs.value)
  }
  q('save').onclick = () => {
    const key = name.value.trim()
    if (!key) return note('Give this layout a name.')
    const next = profiles.filter((p) => p.name !== key)
    if (next.length >= 40) return note('Delete a saved layout first.')
    if (pending.size) return note('Retry the blocked windows or bring all back before saving.')
    if (write([...next, { name: key, windows: current() }])) {
      list.value = String(next.length)
      note('Saved ' + key + ' · ' + current().length + ' companion windows.')
    }
  }
  q('load').onclick = () => {
    if (!list.value) return note('Select a layout to restore.')
    const selected = list.value === 'project' ? plan : profiles[+list.value].windows
    apply(selected)
    if (!pending.size) reopen.hidden = true
  }
  q('delete').onclick = () => {
    if (!list.value || list.value === 'project') return note('Choose a named layout to delete.')
    if (write(profiles.filter((_, i) => i !== +list.value))) note('Layout removed.')
  }
  list.onchange = () => {
    name.value = list.value ? (profiles[+list.value]?.name ?? '') : ''
  }
  function show() {
    note('')
    read()
    labs.replaceChildren(
      ...Array.from(displays.values())
        .filter((d) => !corePanels.includes(d.panel.id))
        .map((d) => new Option(d.title, d.panel.id)),
    )
    render()
    dialog.showModal()
  }
  button.onclick = reopen.onclick = show
  window.addEventListener('display-layout', render)
  studioFile.register(
    'displays',
    () => (current().length ? current() : reopen.hidden ? [] : plan),
    (rows) => {
      validate(rows)
      return () => {
        home()
        plan = rows
        reopen.hidden = !plan.length
        profilesMenu()
      }
    },
    () => [] as Placement[],
  )
  return button
}
