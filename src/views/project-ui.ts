import { studioElement } from './lab-window.ts'
import { registry } from './geometry-link.ts'
import { studioFile, check, limit, text } from '../project/archive.ts'
import { closeWindows, showWindow, windowLayout, prepareWindows, toolbox } from './toolboxes.ts'
import type { NodeResult } from '../schematic/schematic.ts'
const get = (id: string) => studioElement(id)
const tabs = ['benchTab', 'network', 'spaces', 'branchTab', 'curvature', 'modelTab', 'proofTab']
const layouts = ['bothPanes', 'graphPane', 'plotPane']
export function projectUI(network: () => string[], pick: (name: string) => void) {
  const dialog = document.createElement('dialog')
  dialog.id = 'projectDialog'
  dialog.innerHTML = `<h2>Studio project</h2><label>Project name <input maxlength="80" value="My experiment"></label>
 <p>One local JSON file includes the schematic and timeline, network, spaces, curvature, three legs, model including imported data, bilinear proof, schematic proof histories, spin pulses, geodesic walk, current TensorScript and manifold source, sculptor, Stokes patch, film, diagram comparisons, sculpted surfaces, map snapshots, painted atlases, saved Discovery experiment branches, applied Geodesic Atlas and Tensor Gluing programs with their disk link, paths, holonomy, stitched manifolds, stitched sheets, camera and workspace layout.</p>
 <p>Share carefully. The file includes CSV rows and drafts. Unapplied Atlas and Gluing drafts, other lab settings, undo history, temporary editor dialogs and external proof files stay separate. Run restored source drafts to recompute.</p>
 <button data-write>Save project</button> <button data-read>Open project…</button> <button data-close-project>Close</button>
 <input type="file" accept=".json" hidden><p role="status"></p>`
  document.body.append(dialog)
  const title = dialog.querySelector('input')!,
    file = dialog.querySelector<HTMLInputElement>('[type=file]')!,
    note = dialog.querySelector<HTMLElement>('[role=status]')!
  const show = () => {
    note.textContent = 'Opening replaces the listed state. Save your current project first.'
    dialog.showModal()
  }
  get('projectMenu').onclick = show
  dialog.querySelector<HTMLButtonElement>('[data-close-project]')!.onclick = () => dialog.close()
  dialog.querySelector<HTMLButtonElement>('[data-write]')!.onclick = () => {
    try {
      const a = document.createElement('a')
      a.href = URL.createObjectURL(new Blob([studioFile.save()], { type: 'application/json' }))
      a.download =
        (title.value.replace(/[^A-Za-z0-9 _-]/g, '').trim() || 'Studio') + '.tensor-space.json'
      a.click()
      setTimeout(() => URL.revokeObjectURL(a.href), 5000)
      note.textContent = 'Project download requested.'
    } catch (e) {
      note.textContent = (e as Error).message
    }
  }
  dialog.querySelector<HTMLButtonElement>('[data-read]')!.onclick = () => file.click()
  file.onchange = async () => {
    const f = file.files?.[0]
    file.value = ''
    if (!f) return
    try {
      check(f.size <= limit, 'Choose a project up to 32 MiB.')
      const raw = JSON.parse(await f.text())
      if (!dialog.open) return
      studioFile.open(raw)
      dialog.close()
    } catch (e) {
      note.textContent = 'Could not open project. ' + (e as Error).message
    }
  }
  const panel = document.createElement('div')
  panel.id = 'objectExplorer'
  panel.hidden = true
  panel.innerHTML = `<div class="kit"><input type="search" placeholder="Find by name, type or operation" aria-label="Find an object"><div data-tree></div><div data-jump></div></div>`
  get('bench').append(panel)
  toolbox(panel, 'Objects', get('showObjects'), 340, 640, true)
  const tree = panel.querySelector<HTMLElement>('[data-tree]')!,
    search = panel.querySelector('input')!,
    jump = panel.querySelector<HTMLElement>('[data-jump]')!
  function row(parent: HTMLElement, label: string, go: () => void) {
    const b = document.createElement('button')
    b.textContent = label
    b.onclick = go
    parent.append(b)
    return b
  }
  let refresh = () => {}
  registry.subscribe(() => {
    if (!panel.hidden) refresh()
  })
  get('showObjects').addEventListener('click', () => refresh())
  get('bench').addEventListener('object-change', (event) => {
    const { list, path, selected, choose } = (
      event as CustomEvent<{
        list: NodeResult[]
        path: string[]
        selected: string
        choose: (key: string) => void
      }>
    ).detail
    refresh = () => {
      tree.replaceChildren()
      if (path.length) row(tree, '↑ Parent', () => get('upGroup').click())
      const title = document.createElement('h4')
      title.textContent = ['Schematic', ...path].join(' / ')
      tree.append(title)
      for (const n of list) {
        if (![n.name, n.kind, n.op].join(' ').toLowerCase().includes(search.value.toLowerCase()))
          continue
        const b = row(tree, n.name + '   ·   ' + n.op + '   /   ' + n.kind, () => choose(n.name))
        b.classList.toggle('on', n.name === selected)
        if (n.inner && n.name === selected)
          row(tree, '↳ Enter ' + n.name, () =>
            get('bench').dispatchEvent(new Event('object-enter')),
          )
      }
      jump.replaceChildren()
      function group(t: string) {
        const h = document.createElement('h4')
        h.textContent = t
        jump.append(h)
      }
      const s = registry.current
      group('Disk geometry · ' + s.mode)
      for (const [id, label] of [
        ['geodesicAtlasLab', 'Geodesic Atlas · r' + s.atlasDisk],
        ['gluingLab', 'Tensor Gluing · r' + s.gluingDisk],
      ]) {
        if (label.toLowerCase().includes(search.value.toLowerCase()))
          row(jump, label, () => showWindow(id))
      }
      group('Fields & programs')
      for (const [id, label] of [
        ['metricLab', 'Metric & curvature'],
        ['diagramLab', 'Diagram geometry'],
        ['proofCanvasLab', 'Proof canvas'],
        ['flowLab', 'Ricci flow'],
        ['sharedLab', 'Shared geometry'],
        ['dynamicLab', 'Dynamic geometry'],
        ['sculptorLab', 'Geometric surface sculptor'],
        ['atlasLab', 'Manifold construction'],
        ['pathsLab', 'Path Laboratory'],
        ['loopsLab', 'Holonomy · Möbius'],
        ['seamsLab', 'Stitched manifolds'],
        ['filmLab', 'Geometric integration · Soap film'],
        ['stokesLab', 'Exterior calculus · Stokes'],
        ['reliefLab', 'Sculpted field'],
        ['sheetLab', 'Stitched array'],
        ['tsrLab', 'TensorScript'],
      ])
        row(jump, label, () => {
          if (id === 'reliefLab')
            get('bench').dispatchEvent(new CustomEvent('metric-sculpt', { detail: -1 }))
          else showWindow(id)
        })
      for (const id of ['metricLab', 'tsrLab']) {
        const source = get(id).querySelector<HTMLTextAreaElement>('textarea')!
        const outline = document.createElement('details')
        const summary = document.createElement('summary')
        summary.textContent = (id === 'metricLab' ? 'Manifold' : 'TensorScript') + ' source lines'
        outline.append(summary)
        const lines = source.value.matchAll(
          /^(?:[ \t]*(?:(?:frame|space|symbol|def|prove)\s+|[A-Za-z_]\w*\s*=))[^\n]*/gm,
        )
        let count = 0
        for (const m of lines) {
          if (!m[0].toLowerCase().includes(search.value.toLowerCase())) continue
          if (++count > 80) {
            outline.append('Refine the search to see more.')
            break
          }
          const at = m.index,
            line = m[0]
          row(outline, line.trim().slice(0, 64), () => {
            showWindow(id)
            source.focus()
            source.setSelectionRange(at, at + line.length)
          })
        }
        outline.open = !!search.value
        if (count) jump.append(outline)
      }
      group('Network & spaces')
      for (const name of network()) row(jump, 'Network / ' + name, () => pick(name))
      for (const id of tabs.slice(2)) row(jump, get(id).textContent!, () => get(id).click())
    }
    if (!panel.hidden) refresh()
  })
  for (const id of ['metricLab', 'tsrLab'])
    get(id)
      .querySelector('textarea')!
      .addEventListener('input', () => {
        if (!panel.hidden) refresh()
      })
  search.oninput = () => refresh()
  get('benchTab').addEventListener('click', () => {
    if (!panel.hidden) refresh()
  })
  new MutationObserver(() => {
    if (!panel.hidden) refresh()
  }).observe(panel, { attributeFilter: ['hidden'] })
  const preset = get('workspacePreset') as HTMLSelectElement
  preset.onchange = () => {
    const i = preset.selectedIndex
    if (!i) return
    preset.selectedIndex = 0
    closeWindows()
    get(i === 2 || i === 5 ? 'plotPane' : i === 4 ? 'graphPane' : 'bothPanes').click()
    const panels = get('benchPanels')
    panels.classList.toggle('noDock', i === 2 || i === 5)
    get('toggleDock').classList.toggle('on', !panels.classList.contains('noDock'))
    const view = get('objectView') as HTMLSelectElement
    view.selectedIndex = 0
    view.dispatchEvent(new Event('change'))
    if (i === 1) showWindow('objectExplorer')
    if (i === 2) showWindow('metricLab')
    if (i === 3) showWindow('physicsPanel')
    if (i === 4) showWindow('boundsLab')
    if (i === 5 && !get('figureOpen').hidden) get('figureOpen').click()
  }
  const dividers = ['--dockWidth', '--probeWidth', '--probeHeight']
  const style = get('benchPanels').style
  studioFile.register(
    'workspace',
    () => ({
      name: title.value,
      tab:
        ['benchTab', 'proofTab', 'modelTab', 'curvature', 'branchTab', 'spaces', 'network'].find(
          (id) => get(id).classList.contains('on'),
        ) ?? 'benchTab',
      panes: layouts.find((id) => get(id).classList.contains('on')) ?? 'bothPanes',
      dock: !get('benchPanels').classList.contains('noDock'),
      left: get('benchPanels').classList.contains('flipped'),
      sizes: dividers.map((key) => parseFloat(style.getPropertyValue(key)) || 0),
      windows: windowLayout(),
    }),
    (v) => {
      text(v.name, 80)
      check(
        tabs.includes(v.tab) &&
          layouts.includes(v.panes) &&
          typeof v.dock === 'boolean' &&
          typeof v.left === 'boolean',
      )
      check(
        Array.isArray(v.sizes) &&
          v.sizes.length === 3 &&
          v.sizes.every(
            (n, i) =>
              Number.isFinite(n) && (n === 0 || (i ? n >= 25 && n <= 82 : n >= 260 && n <= 50000)),
          ),
      )
      const place = prepareWindows(v.windows)
      return () => {
        dividers.forEach((key, i) => {
          const n = v.sizes[i]
          style.setProperty(
            key,
            n ? (i ? n + '%' : Math.min(n, Math.max(260, innerWidth * 0.53)) + 'px') : '',
          )
        })
        title.value = v.name
        search.value = ''
        get(v.panes).click()
        get('benchPanels').classList.toggle('noDock', !v.dock)
        get('benchPanels').classList.toggle('flipped', v.left)
        get('toggleDock').classList.toggle('on', v.dock)
        get('benchTab').click()
        place()
        if (v.tab !== 'benchTab' && !get(v.tab).hasAttribute('disabled')) get(v.tab).click()
        refresh()
      }
    },
  )
}
