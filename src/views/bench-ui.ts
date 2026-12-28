import { instrumentUI } from './instrument-ui.ts'
import { observerUI } from './observer-ui.ts'
import { studioElement } from './lab-window.ts'
import { geometricUI } from './geometric-observer-ui.ts'
import { descentUI } from './sections-descent.ts'
import { coverUI } from './sections-cover.ts'
import { sectionUI } from './sections-ui.ts'
import { arithmeticUI } from './arithmetic-ui.ts'
import { cohomologyUI } from './cohomology.ts'
import { feynmanUI } from './feynman.ts'
import { proofDiagram } from './diagram-proof.ts'
import { diagramEditor } from './translator.ts'
import { contextTools, checkedOperation } from './context-tools.ts'
import { labTarget } from './lab-target.ts'
import { tensorFile } from '../schematic/edit.ts'
import { proofUI } from './proof-canvas.ts'
import { registerLabInsert, transferResult } from './lab-kit.ts'
import { delayed, tickAt, clockAt, ticks } from '../tensorscript/fields/delay.ts'
import { labs } from '../tensorscript/fields/live.ts'
import { liveSnippet, liveControls } from './live-nodes.ts'
import { gluingUI } from './gluing-ui.ts'
import { geodesicAtlasUI } from './geodesic-atlas-ui.ts'
import { neighborhoodUI } from './neighborhood-ui.ts'
import { covariantUI } from './covariant-ui.ts'
import { inspectorUI } from './inspector-ui.ts'
import { eversionUI } from './eversion-ui.ts'
import { spacetimeUI } from './spacetime-ui.ts'
import { einsteinUI } from './einstein-ui.ts'
import { bianchiUI } from './bianchi-ui.ts'
import { algebraUI } from './algebra-ui.ts'
import { discoveryUI } from './discovery-ui.ts'
import { notebookUI } from './notebook-ui.ts'
import { flowUI } from './flow-ui.ts'
import { sharedUI } from './shared-ui.ts'
import { dynamicUI } from './dynamic-ui.ts'
import { diagramUI } from './diagram-ui.ts'
import { sculptorUI } from './sculptor-ui.ts'
import { atlasUI } from './atlas-ui.ts'
import { pathsUI } from './paths-ui.ts'
import { loopsUI } from './loops-ui.ts'
import { seamsUI } from './seams-ui.ts'
import { filmUI } from './film-ui.ts'
import { stokesUI } from './stokes-ui.ts'
import { edit, downstream, type Command } from '../schematic/edit.ts'
import { wirePlan } from '../tensorscript/fields/wires.ts'
import { snapshot, type WorldCommand } from './world-links.ts'
import { spatialBoard } from './spatial-board.ts'
import { viewActions, type Action } from './view-actions.ts'
import { indices } from '../project/components.ts'
import { objectView } from './object-view.ts'
import { studioUI } from './studio-ui.ts'
import { studioFile, check, text } from '../project/archive.ts'
import { sheetsUI } from './sheets-ui.ts'
import { reliefUI } from './relief-ui.ts'
import { feedbackUI } from './feedback-ui.ts'
import { manifoldUI } from './manifold-ui.ts'
import { signature } from '../schematic/typed.ts'
import { spectrumPanel } from './spectrum-ui.ts'
import { historyPanel } from './history-ui.ts'
import { shape as sheetShape } from '../schematic/sheets.ts'
import { dissect } from './dissect-ui.ts'
import { splitMap } from '../schematic/camera.ts'
import { matrixEditor } from './matrix-editor.ts'
import { boundsUI } from './bounds-ui.ts'
import { tsrUI } from './tsr-ui.ts'
import { programUI } from './program-ui.ts'
import { branchesUI } from './branches-ui.ts'
import { lensUI } from './lens-ui.ts'
import { fieldUI } from './field-ui.ts'
import { pairUI } from './pair-ui.ts'
import { spinUI } from './spin-ui.ts'
import { observationUI } from './observation-ui.ts'
import { physicsUI } from './physics-ui.ts'
import { insertPhysics } from '../library/physics.ts'
import { motionUI } from './motion-ui.ts'
import { experiments } from '../motion/experiments.ts'
import { track } from '../motion/track.ts'
import { workshops } from '../workshops/workshops.ts'
import { atlas } from '../library/atlas.ts'
import { sheetEditor } from './sheet-ui.ts'
import { catalog as readCatalog } from '../library/catalog.ts'
import { probeUI, panelControls } from './probe-ui.ts'
import { blocks } from '../schematic/schematic.ts'
import { studio } from './studio.ts'
import { readProof } from '../proofs/timeline.ts'
import { groupNodes, exportLibrary, importLibrary } from '../schematic/compounds.ts'
import {
  schematicNodes,
  operations,
  programs,
  project,
  reconnect,
  type NodeResult,
} from '../schematic/schematic.ts'
const $ = (id: string) => studioElement(id)
const input = (id: string) => $(id) as HTMLInputElement
const fmt = (x: number) => String(+x.toPrecision(5))
const color = {
  vector: '#6cd8ff',
  covector: '#d5a5ff',
  map: '#69e6be',
  scalar: '#ffc482',
  function: '#ff9aaf',
  bilinear: '#e4da80',
  tensor: '#7cd8f2',
}
const el = (tag: string, text = '', cls = '') => {
  const e = document.createElement(tag)
  e.textContent = text
  e.className = cls
  return e
}
const seed = (source: string, t = 0.5) =>
  project({ format: 'tensor-space.schematic/1', source, t, layout: {} })
type Scene = ReturnType<typeof seed>
export function benchUI(send: ((matrix: number[]) => void) | undefined) {
  const root = $('bench'),
    source = $('benchSource') as HTMLTextAreaElement,
    graph = $('benchGraph'),
    sheet = $('sheet')
  const magnification = () => Number(sheet.style.zoom) || 1
  const dialog = $('benchAdd') as HTMLDialogElement
  for (const x of atlas)
    ($('benchExamples') as HTMLSelectElement).add(new Option(x.area + ' · ' + x.name, x.id))
  $('workshopOpen').onclick = () => launch()
  $('figureOpen').onclick = () => launch(undefined, true)
  function launch(notebook?: string, startPublication = false) {
    if (!clean()) return
    workshops({
      startPublication,
      camera: paintProbe.snapshot(),
      timeline: scene.timeline,
      notebook,
      open: (raw) => {
        modal('workshops').close()
        openRecord(raw)
      },
      node: nodes.find((n) => n.name === selected)!,
      nodes,
      source: scene.source,
      t: scene.t,
      append: (lines, key) => {
        if (change(scene.source + '\n' + lines.join('\n'))) {
          modal('workshops').close()
          select(key)
          graph.scrollTo(graph.scrollWidth, 0)
        } else alertError()
        function alertError() {
          modal('workshops').append(el('p', $('benchStatus').textContent!))
        }
      },
    })
  }
  const paintProbe = probeUI(
    () => motion.stop(),
    (name, Q, f, twist) => {
      motion.stop()
      if (path.length || selected !== name) return 'Select the map at Project level first.'
      if (!clean()) return $('benchStatus').textContent!
      const parts = splitMap(scene.source, name, Q, f, twist)
      if (!change(parts.source)) return $('benchStatus').textContent!
      select(parts.visible)
      const pos = positions.get(parts.visible)!
      graph.scrollTo(
        Math.max(0, pos[0] * magnification() - graph.clientWidth / 2),
        Math.max(0, pos[1] * magnification() - 70),
      )
      status(
        'View axes frozen. Orbit to inspect Hidden, AlongU, AlongV and Rebuilt. Undo removes the split.',
      )
      return ''
    },
  )
  panelControls()
  let scene = seed(programs.order),
    nodes: NodeResult[] = [],
    selected = 'M',
    wire = ''
  type Entry = { scene: Scene; selected: string }
  const past: Entry[] = [],
    future: Entry[] = []
  let path: string[] = []
  const motion = motionUI({
    clean,
    change: (timeline) => {
      remember()
      scene = { ...scene, timeline }
      input('benchUndo').disabled = false
      input('benchRedo').disabled = true
      inspect()
    },
    seek: (t, record) => commit({ ...scene, t }, record),
  })
  const marked = new Set<string>()
  const modal = (id: string) => $(id) as HTMLDialogElement
  for (const close of root.querySelectorAll<HTMLButtonElement>('[data-close]'))
    close.onclick = () => close.closest('dialog')!.close()
  function enter(n: NodeResult) {
    if (!clean() || !n.inner) return
    path.push(n.name)
    selected = n.output!
    wire = ''
    render()
    graph.scrollTo(0, 0)
  }
  $('upGroup').onclick = () => {
    if (!clean()) return
    selected = path.pop()!
    wire = ''
    render()
    const p = positions.get(selected)
    if (p)
      graph.scrollTo(
        Math.max(0, p[0] * magnification() - graph.clientWidth / 2),
        Math.max(0, p[1] * magnification() - 60),
      )
  }
  $('groupNodes').onclick = () => {
    if (!clean() || path.length) return
    const list = $('groupList')
    list.replaceChildren()
    for (const n of nodes) {
      const label = el('label')
      const box = document.createElement('input')
      box.type = 'checkbox'
      box.value = n.name
      box.checked = marked.size ? marked.has(n.name) : n.name === selected
      label.append(box, n.name + ' = ' + n.body)
      list.append(label)
    }
    input('groupName').value = ''
    $('groupError').textContent = ''
    modal('makeGroup').showModal()
    input('groupName').focus()
  }
  $('confirmGroup').onclick = () => {
    try {
      const keys = Array.from(
        $('groupList').querySelectorAll<HTMLInputElement>('input:checked'),
        (v) => v.value,
      )
      const name = input('groupName').value.trim()
      const text = groupNodes(scene.source, scene.t, keys, name)
      if (change(text)) {
        modal('makeGroup').close()
        select(nodes.find((n) => n.op.split('.')[0] === name)!.name)
        status(
          'Created ' +
            name +
            '. Double-click its title to enter. Use Add to create another instance.',
        )
      }
    } catch (e) {
      $('groupError').textContent = (e as Error).message
    }
  }
  const packPrefix = 'tensor-space.library/1/'
  const packList = $('localPacks') as HTMLSelectElement
  function refreshPacks() {
    packList.replaceChildren()
    try {
      for (const key of Object.keys(localStorage)
        .filter((k) => k.startsWith(packPrefix))
        .sort())
        packList.add(new Option(key.slice(packPrefix.length), key))
    } catch {
      $('libraryResult').textContent = 'Device storage is unavailable. Use Export library instead.'
    }
    input('insertPack').disabled = input('forgetPack').disabled = !packList.options.length
    $('forgetPack').textContent = 'Remove'
  }
  $('keepPack').onclick = () => {
    try {
      const name = input('packName').value.trim()
      if (!name) throw Error('Name your collection first.')
      const key = packPrefix + name
      if (localStorage.getItem(key) !== null)
        throw Error('Choose a new name to preserve the existing collection.')
      localStorage.setItem(key, exportLibrary(scene.source))
      refreshPacks()
      packList.value = key
      $('libraryResult').textContent = 'Saved ' + name + ' on this device.'
    } catch (e) {
      $('libraryResult').textContent = (e as Error).message
    }
  }
  packList.onchange = () => {
    $('forgetPack').textContent = 'Remove'
  }
  $('forgetPack').onclick = () => {
    if ($('forgetPack').textContent === 'Remove') {
      $('forgetPack').textContent = 'Confirm removal'
      return
    }
    try {
      if (packList.value.startsWith(packPrefix)) localStorage.removeItem(packList.value)
      refreshPacks()
      $('libraryResult').textContent = 'Removed the local copy. The project is unchanged.'
    } catch (e) {
      $('libraryResult').textContent = (e as Error).message
    }
  }
  $('insertPack').onclick = () => {
    try {
      const text = importLibrary(
        scene.source,
        scene.t,
        JSON.parse(localStorage.getItem(packList.value) ?? 'null'),
      )
      if (change(text)) {
        modal('collection').close()
        status('Inserted definitions. Open Add to use them.')
      }
    } catch (e) {
      $('libraryResult').textContent = (e as Error).message
    }
  }
  $('myLibrary').onclick = () => {
    if (!clean()) return
    const list = $('definitions')
    list.replaceChildren()
    const lines = scene.source.split('\n')
    for (const b of blocks(scene.source).library.values())
      list.append(el('pre', lines.slice(b.start - 1, b.end).join('\n')))
    if (!list.children.length)
      list.textContent = 'No compound functions yet. Start with Group or load the Jacobi example.'
    $('libraryResult').textContent = ''
    input('packName').value = ''
    refreshPacks()
    modal('collection').showModal()
  }
  $('exportDefs').onclick = () => {
    try {
      const a = document.createElement('a')
      a.href = URL.createObjectURL(
        new Blob([exportLibrary(scene.source)], { type: 'application/json' }),
      )
      a.download = 'tensor-functions.json'
      a.click()
      setTimeout(() => URL.revokeObjectURL(a.href), 3000)
    } catch (e) {
      $('libraryResult').textContent = (e as Error).message
    }
  }
  $('importDefs').onclick = () => input('defsFile').click()
  input('defsFile').onchange = async () => {
    const file = input('defsFile').files?.[0]
    input('defsFile').value = ''
    if (!file) return
    try {
      if (file.size > 300000) throw Error('Library exceeds 100 KB.')
      const text = importLibrary(scene.source, scene.t, JSON.parse(await file.text()))
      if (change(text)) {
        modal('collection').close()
        status('Imported. Open Add to call your functions.')
      }
    } catch (e) {
      $('libraryResult').textContent = (e as Error).message
    }
  }
  const openStudio = studio(() => scene)
  $('expandMap').onclick = () => {
    if (!clean()) return
    try {
      openStudio(scene, path, nodes, selected)
    } catch (e) {
      fail(e)
    }
  }
  function status(
    text = 'Output → input to wire · Shift-click titles to select several · Right-click for actions.',
    error = false,
  ) {
    $('benchStatus').textContent = text
    $('benchStatus').classList.toggle('problem', error)
  }
  const fail = (e: unknown) => status((e as Error).message, true)
  function clean() {
    if (source.value !== scene.source) {
      status('Run or revert your source draft before changing the graph.', true)
      return false
    }
    return true
  }
  function remember() {
    past.push({ scene, selected })
    if (past.length > 40) past.shift()
    future.length = 0
  }
  function commit(next: Scene, record = true) {
    try {
      let invalidated = false
      if (
        next.histories?.length &&
        next.histories === scene.histories &&
        next.source !== scene.source
      ) {
        const graph = schematicNodes(next.source, next.t)
        const keep = next.histories.filter((h) =>
          graph.some((n) => n.name === h.target && n.axes && sheetShape(n.axes) === h.shape),
        )
        invalidated = keep.length !== next.histories.length
        if (invalidated) next = { ...next, histories: keep }
      }
      const checked = project(next, true)
      if (record) remember()
      scene = checked
      wire = ''
      render()
      if (invalidated) status('Removed history for a missing or reshaped sheet. Undo restores it.')
      return true
    } catch (e) {
      fail(e)
      return false
    }
  }
  const change = (text: string) => commit({ ...scene, source: text })
  const matrix = matrixEditor(
    root,
    (code) => {
      motion.stop()
      return !path.length && clean() && change(code)
    },
    (t, record) => {
      motion.stop()
      return !path.length && clean() && commit({ ...scene, t }, record)
    },
  )
  const blank = el('button', 'New blank') as HTMLButtonElement
  blank.id = 'newBlank'
  blank.title = 'Start an empty schematic · Undo to restore'
  $('addNode').before(blank)
  const starter = el('div', '', 'blankStart')
  starter.append(
    el('strong', 'Empty schematic'),
    el('p', 'Choose a first object or write a definition in Source.'),
  )
  const first = el('div', '', 'controls')
  for (const [title, code] of [
    ['Zero tensor', programs.zeroBoard],
    ['Vector', 'v = vector(1,0,0)'],
    ['Identity map', 'A = stretch(1,1,1)'],
    ['Scalar', 's = scalar(1)'],
    ['Tensor sheet', ''],
    ['More…', '+'],
  ]) {
    const b = el('button', title)
    if (code === programs.zeroBoard) b.title = 'Start with an editable 3 × 3 zero map'
    b.onclick = () => {
      if (!clean()) return
      if (!code || code === '+') $(code ? 'addNode' : 'newSheet').click()
      else if (code === programs.zeroBoard && !scene.source.trim()) change(code)
      else insertExample(code)
    }
    first.append(b)
  }
  starter.append(first)
  starter.hidden = true
  graph.append(starter)
  blank.onclick = () => {
    if (!clean()) return
    motion.stop()
    path = []
    if (commit(seed(''))) {
      $('bothPanes').click()
      graph.scrollTo(0, 0)
    }
  }
  function editMatrix(n: NodeResult) {
    if (!clean() || path.length) return
    select(n.name)
    matrix.open(n, scene.source, scene.t)
  }
  observationUI()
  registerLabInsert(insertExample)
  function insertExample(code: string) {
    return transferResult(insertLab(code))
  }
  function insertLab(code: string) {
    if (path.length) return 'Return to Project before inserting.'
    if (!clean() || !change(insertPhysics(scene.source, code))) return $('benchStatus').textContent!
    const name = nodes.at(-1)!.name
    select(name)
    const pos = positions.get(name)!
    graph.scrollTo?.(
      Math.max(0, pos[0] * magnification() - graph.clientWidth / 2),
      Math.max(0, pos[1] * magnification() - 70),
    )
    return 'Inserted ' + name + '. Edit in Source or Inspector. Undo removes this insertion.'
  }
  const translate = diagramEditor(
    () => ({ nodes, selected, text: scene.source }),
    (code, name) => {
      if (path.length || !clean())
        throw Error('Return to Project and run or revert the source draft first.')
      if (!change(scene.source + '\n' + code)) throw Error($('benchStatus').textContent!)
      focusObject(name)
    },
  )
  $('translateDiagram').onclick = translate
  const openManifold = manifoldUI(insertExample)
  $('showManifold').onclick = () => openManifold()
  tsrUI(insertExample, openManifold)
  feedbackUI(insertExample)
  reliefUI(insertExample)
  sheetsUI()
  stokesUI()
  filmUI()
  const atlasStudio = atlasUI(insertExample, (source) => openManifold(source, true))
  const targetLink = labTarget(root)
  const observer = observerUI(() => targetLink.current('observerLab'))
  $('openObserver').onclick = observer.open
  $('openInstrument').onclick = instrumentUI(
    () => targetLink.current('instrumentLab'),
    observer.read,
  )
  $('openLinked').onclick = targetLink.open
  function linkedMap(id: string) {
    const n = targetLink.current(id)
    return n?.kind === 'map' && !n.axes && n.value.length === 9 ? [...n.value] : undefined
  }
  const placeMap = sculptorUI(
    insertExample,
    (source) => openManifold(source, true),
    atlasStudio,
    () => linkedMap('sculptorLab'),
  )
  flowUI(proofUI())
  notebookUI()
  algebraUI()
  bianchiUI()
  const integers = arithmeticUI(insertLab, () => linkedMap('arithmeticLab'))
  $('openC2').onclick = integers.open
  const cochains = cohomologyUI(insertLab, integers.fromDegree)
  $('openC1').onclick = cochains.open
  const sheaves = descentUI(cochains.fromGraph)
  $('openDescent').onclick = sheaves.open
  $('openGeometric').onclick = geometricUI(sheaves.inspect)
  $('openCover').onclick = coverUI(cochains.fromGraph)
  $('openC3').onclick = sectionUI(insertLab, (s) => cochains.fromGraph(s, 0), integers.fromDegree)
  const openQED = feynmanUI(insertLab, cochains.fromGraph)
  $('openQED').onclick = openQED
  const openProof = proofDiagram()
  $('openDiagramProof').onclick = openProof
  einsteinUI()
  spacetimeUI()
  eversionUI()
  inspectorUI()
  covariantUI()
  gluingUI()
  geodesicAtlasUI()
  neighborhoodUI()
  discoveryUI(
    () => {
      motion.stop()
      if (path.length) throw Error('Return to Project before sweeping.')
      if (!clean()) throw Error('Run or revert the Workbench draft before sweeping.')
      return { source: scene.source, t: scene.t, selected: targetLink.name('discoveryLab') }
    },
    (source, t, target, original) => {
      motion.stop()
      if (path.length || !clean()) return 'Return to Project and run or revert the draft first.'
      if (original !== undefined && original !== scene.source)
        return 'The schematic changed. Use Workbench to scan the new graph.'
      if (
        original === undefined &&
        !window.confirm(
          'Load this sample in place of your current schematic? Undo restores the previous schematic.',
        )
      )
        return 'Load cancelled.'
      const next = original === undefined ? seed(source, t) : { ...scene, source, t }
      if (!commit(next)) return $('benchStatus').textContent!
      select(target)
      status('Applied ' + target + ' from Discovery. Undo restores the previous schematic.')
      return ''
    },
  )
  function addLive(key: string) {
    motion.stop()
    const message = insertLab(liveSnippet(key, nodes, selected))
    status(message, !message.startsWith('Inserted '))
  }
  const palette = document.createElement('select')
  palette.id = 'liveMenu'
  palette.setAttribute('aria-label', 'Add a live laboratory node')
  palette.add(new Option('＋ Live lab…', ''))
  for (const [key, lab] of labs) palette.add(new Option(lab.title, key))
  palette.onchange = () => {
    if (palette.value) addLive(palette.value)
    palette.selectedIndex = 0
  }
  $('labMenu').before(palette)
  sharedUI((code) => openManifold(code, true))
  dynamicUI((code) => openManifold(code, true))
  const openDiagrams = diagramUI(
    () => {
      motion.stop()
      if (path.length) throw Error('Return to Project to capture the complete schematic.')
      if (!nodes.length) throw Error('Add an object before comparing geometries.')
      if (!clean()) throw Error('Run or revert your Workbench draft first.')
      return {
        source: scene.source,
        t: scene.t,
        layout: Object.fromEntries(positions),
        selected: targetLink.name('diagramLab'),
      }
    },
    placeMap.shape,
    (code) => openManifold(code, true),
    atlasStudio.read,
  )
  for (const lab of ['diagramLab', 'discoveryLab'])
    targetLink.attach($(lab).querySelector<HTMLElement>('[data-use]')!)
  const compareButton = el('button', 'Compare geometries')
  compareButton.onclick = openDiagrams
  $('labMenu').before(compareButton)
  pathsUI(insertExample, (source) => openManifold(source, true))
  loopsUI(insertExample, (source) => openManifold(source, true))
  seamsUI(insertExample, (source) => openManifold(source, true))
  boundsUI()
  const showPair = pairUI(insertExample)
  fieldUI(insertExample)
  lensUI(insertExample)
  branchesUI(insertExample)
  programUI(insertExample, showPair)
  spinUI(insertExample)
  const refreshPhysics = physicsUI(insertExample)
  function openSheet(node?: NodeResult) {
    if (path.length || !clean()) return
    sheetEditor(scene.source, scene.t, nodes, node, (code, key) => {
      if (change(code)) {
        select(key)
        const pos = positions.get(key)!
        graph.scrollTo(
          Math.max(0, pos[0] * magnification() - graph.clientWidth / 2),
          Math.max(0, pos[1] * magnification() - 70),
        )
      }
    })
  }
  $('newSheet').onclick = () => openSheet()
  function focusObject(name: string) {
    if (!nodes.some((n) => n.name === name)) return
    select(name)
    if (board.active) {
      board.center()
      return
    }
    const p = positions.get(name)!
    graph.scrollTo(
      Math.max(0, p[0] * magnification() - graph.clientWidth / 2),
      Math.max(0, p[1] * magnification() - 65),
    )
  }
  root.addEventListener('object-enter', () => {
    const n = nodes.find((n) => n.name === selected)
    if (n?.inner) enter(n)
  })
  const viewport = objectView((index) => {
    paintProbe.highlight(index)
    const n = nodes.find((n) => n.name === selected)
    const detail = studioElement('componentDetail')
    if (detail && n)
      detail.textContent =
        index < 0 ? '' : n.name + '[' + indices(n, index) + '] = ' + n.value[index]
  })
  function inspect() {
    if (!nodes.length) {
      $('nodeInfo').replaceChildren(el('p', 'Add an object to inspect its components.'))
      $('properties').replaceChildren()
      $('expandMap').hidden = $('enterMap').hidden = true
      motion.open(false)
      root.dispatchEvent(
        new CustomEvent('object-change', {
          detail: { list: [], path, selected: '', choose: focusObject },
        }),
      )
      return
    }
    const box = $('nodeInfo'),
      n = nodes.find((n) => n.name === selected)!
    paintProbe.draw(nodes, n, scene.t)
    motion.draw(scene.source, scene.t, n, scene.timeline, !!path.length)
    box.replaceChildren()
    const title = el('strong', n.name + ' · ' + n.kind)
    title.style.color = color[n.kind]
    const values = el(
      'pre',
      n.axes
        ? n.axes.labels.map((k, i) => k + ' = 1…' + n.axes!.sizes[i]).join('   ')
        : n.kind === 'map'
          ? [0, 3, 6]
              .map((i) =>
                n.value
                  .slice(i, i + 3)
                  .map(fmt)
                  .join('   '),
              )
              .join('\n')
          : n.value.map(fmt).join('   '),
    )
    if (n.kind === 'function' && !n.value.length) values.textContent = 'Undefined at t'
    if (n.kind === 'bilinear')
      values.textContent = [0, 9, 18]
        .map(
          (k, i) =>
            'Slice ' +
            i +
            '\n' +
            [0, 3, 6]
              .map((r) =>
                n.value
                  .slice(k + r, k + r + 3)
                  .map(fmt)
                  .join('   '),
              )
              .join('\n'),
        )
        .join('\n\n')
    box.append(title, el('p', n.help), values)
    if (!path.length && n.objectId) {
      const row = el('div', '', 'controls')
      const badge = el('small', 'ID · ' + n.objectId.slice(4, 12))
      badge.title = n.objectId
      const pin = el('button', 'Pin for labs')
      pin.onclick = () => {
        targetLink.pin()
        status(
          n.name + ' pinned for linked views. Use the lab’s apply control to capture a new input.',
        )
      }
      const save = el('button', 'Save tensor')
      save.title = 'Save this result and its dependencies as a schematic'
      save.onclick = () => {
        if (clean())
          try {
            downloadScene(tensorFile(scene, n.name), n.name + '.tensor.json')
          } catch (e) {
            fail(e)
          }
      }
      row.append(badge, pin, save)
      box.append(
        row,
        contextTools(n, nodes, (cmd) => {
          root.dispatchEvent(new CustomEvent('world-command', { detail: cmd }))
          if (cmd.error) status(cmd.error, true)
          else if (cmd.result) focusObject(cmd.result)
        }),
      )
    }
    if (labs.has(n.op) && !path.length)
      liveControls(
        n,
        nodes,
        box,
        () => motion.stop(),
        (args) => {
          if (!clean()) return
          const lines = scene.source.split('\n')
          lines[n.line - 1] = lines[n.line - 1].replace(/\([^#]*\)/, '(' + args.join(', ') + ')')
          change(lines.join('\n'))
        },
      )
    const detail = el('div', '')
    detail.id = 'componentDetail'
    box.append(detail)
    viewport(nodes, n, path, focusObject)
    root.dispatchEvent(
      new CustomEvent('object-change', {
        detail: { list: nodes, path, selected, choose: focusObject },
      }),
    )
    if (n.kind === 'map' && !path.length) {
      const edit = el('button', '↗ Matrix editor', 'on')
      edit.onclick = () => editMatrix(n)
      const place = el('button', 'Place on surfaces…')
      place.onclick = () => {
        try {
          placeMap(n.value)
        } catch (e) {
          fail(e)
        }
      }
      box.append(edit, place)
    }
    if (n.annotation) box.append(el('code', signature(n.annotation).slice(0, -2)))
    if (n.axes && !path.length) {
      const open = el('button', n.sheet ? 'Edit sheets' : 'Inspect sheets', 'on')
      open.onclick = () => openSheet(n)
      const cut = el('button', 'Dissect…', 'on')
      cut.onclick = () => {
        motion.stop()
        if (!clean()) return
        const original = scene.source
        dissect(n, original, scene.t, paintProbe.normal(), (code, key) => {
          if (scene.source !== original || !clean()) return 'Project changed. Reopen Dissect.'
          if (!change(code)) return $('benchStatus').textContent!
          select(key)
          const pos = positions.get(key)!
          graph.scrollTo(
            Math.max(0, pos[0] * magnification() - graph.clientWidth / 2),
            Math.max(0, pos[1] * magnification() - 70),
          )
          status('Remainder selected. Inspect Line and Sum, split again or Undo.')
          return ''
        })
      }
      const saved = scene.histories?.find((h) => h.target === n.name)
      const history = el(
        'button',
        saved ? 'History · ' + saved.routes.length + ' branches' : 'History…',
        'on',
      )
      history.onclick = () => {
        motion.stop()
        if (!clean()) return
        const original = scene.source
        historyPanel(n, original, scene.t, paintProbe.normal(), saved, (h, code, target) => {
          if (scene.source !== original || !clean()) return 'Project changed. Reopen History.'
          const histories = (scene.histories ?? []).filter((x) => x.target !== n.name)
          if (h) histories.push(h)
          if (!commit({ ...scene, source: code, histories })) return $('benchStatus').textContent!
          select(target)
          status('History applied on ' + n.name + '. Save project to keep the branches.')
          return ''
        })
      }
      const spectrum = el('button', 'Spectrum…', 'on')
      spectrum.onclick = () => {
        motion.stop()
        if (!clean()) return
        const original = scene.source
        spectrumPanel(n, original, scene.t, (code, key) => {
          if (scene.source !== original || !clean()) return 'Project changed. Reopen Spectrum.'
          if (!change(code)) return $('benchStatus').textContent!
          select(key)
          status(
            'Reconstruction selected. Change t to recompute the subspaces or Undo to remove both sheets.',
          )
          return ''
        })
      }
      box.append(open, spectrum, cut, history)
    }
    for (const [i, kind] of n.inputs.entries()) {
      const row = el('label', (labs.get(n.op)?.ports[i] ?? 'Input ' + (i + 1)) + ' · ' + kind),
        s = document.createElement('select')
      s.add(new Option(n.args[i], ''))
      for (const v of nodes)
        if (v.kind === kind && v !== n && v.name !== n.args[i]) s.add(new Option(v.name, v.name))
      s.onchange = () => {
        if (s.value) connect(n, i, s.value)
        s.selectedIndex = 0
      }
      row.append(s)
      box.append(row)
    }
    const edit = el('button', 'Edit definition')
    edit.dataset.definition = ''
    edit.onclick = () => {
      const lines = scene.source.split('\n'),
        start = lines.slice(0, n.line - 1).reduce((s, l) => s + l.length + 1, 0)
      $('benchDock').dispatchEvent(new Event('show-live-source'))
      source.focus()
      source.setSelectionRange(start, start + lines[n.line - 1].length)
    }
    box.append(edit)
    $('expandMap').hidden = n.kind !== 'map'
    if (n.inner) {
      const open = el('button', 'Enter ' + n.op)
      open.onclick = () => enter(n)
      box.append(open)
    }
    if (n.op === 'compose' && !n.indices) {
      const swap = el('button', 'Swap order')
      swap.onclick = () => {
        if (clean()) {
          const lines = scene.source.split('\n')
          lines[n.line - 1] = lines[n.line - 1].replace(
            /compose\s*\([^)]*\)/,
            'compose(' + n.args[1] + ', ' + n.args[0] + ')',
          )
          change(lines.join('\n'))
        }
      }
      box.append(swap)
    }
    if (n.kind === 'map' && !path.length) {
      const repeat = el('button', 'Add repeated map')
      repeat.onclick = () => {
        if (!clean()) return
        let i = 1
        while (nodes.some((a) => a.name === 'Power' + i)) i++
        const key = 'Power' + i
        if (change(scene.source + '\n' + key + ' = iterate(' + n.name + ',1.25,2)')) {
          select(key)
          graph.scrollTo(graph.scrollWidth, 0)
        }
      }
      box.append(repeat)
    }
    $('enterMap').hidden = !send || n.kind !== 'map'
    $('enterMap').onclick = () => {
      if (clean()) send?.(n.value)
    }
  }
  root.addEventListener('world-command', (e) => {
    const cmd = (e as CustomEvent<WorldCommand>).detail
    try {
      if (path.length) throw Error('Return to the top level of the schematic to wire.')
      if (!clean()) throw Error($('benchStatus').textContent!)
      motion.stop()
      let name = cmd.to,
        text: string
      if (cmd.port !== undefined)
        text = reconnect(scene.source, scene.t, name, cmd.port, cmd.from, path)
      else {
        const pair = [cmd.from, cmd.to].map((k) => nodes.find((n) => n.name === k)!)
        const automatic = cmd.op ? undefined : wirePlan(snapshot(pair[0]), snapshot(pair[1]))
        const [a, b] = automatic ? automatic.args.map((k) => pair.find((n) => n.name === k)!) : pair
        const plan = checkedOperation(cmd.op ?? automatic!.op, a, b)
        if (!plan.values.every((v) => Math.abs(v) <= 1e6))
          throw Error('Result exceeds the World display limit.')
        let i = 1
        while (scene.source.includes('Wire' + i)) i++
        name = 'Wire' + i
        text = scene.source.trimEnd() + '\n' + name + ' = ' + plan.expression
      }
      if (!change(text)) throw Error($('benchStatus').textContent!)
      select(name)
      cmd.result = name
    } catch (err) {
      cmd.error = (err as Error).message
    }
  })
  function connect(n: NodeResult, i: number, from: string) {
    if (!clean()) return
    try {
      change(reconnect(scene.source, scene.t, n.name, i, from, path))
    } catch (e) {
      fail(e)
    }
  }
  const positions = new Map<string, [number, number]>()
  graph.addEventListener('flat-wires', lines)
  function lines() {
    if (board.active) {
      board.draw()
      return
    }
    let paths = '',
      width = 0,
      height = 0
    let lane = Math.max(0, ...Array.from(positions.values(), (p) => p[1] + 140))
    for (const n of nodes) {
      const [x, y] = positions.get(n.name)!
      width = Math.max(width, x + 205)
      height = Math.max(height, y + 148)
      for (const key of n.deps) {
        const d = nodes.find((m) => m.name === key)!
        const [a, b] = positions.get(key)!
        const slots = n.args.flatMap((arg, i) => (arg === key ? [i] : []))
        for (const slot of slots.length ? slots : [-1]) {
          const end = slot < 0 || n.inputs.length > 3 ? y + 74 : y + 74 + slot * 24
          if (delayed(n.op) && slot === 1) {
            lane += 20
            const right = a + 201,
              left = Math.max(3, x - 20)
            height = Math.max(height, lane + 14)
            width = Math.max(width, right + 10)
            paths +=
              '<path class="tickWire" data-to="' +
              n.name +
              '" data-port="1" stroke="#ffc368" stroke-dasharray="7 4" d="M' +
              (a + 178) +
              ' ' +
              (b + 20) +
              ' Q' +
              right +
              ' ' +
              (b + 20) +
              ' ' +
              right +
              ' ' +
              (b + 40) +
              ' V' +
              (lane - 10) +
              ' Q' +
              right +
              ' ' +
              lane +
              ' ' +
              (right - 10) +
              ' ' +
              lane +
              ' H' +
              left +
              ' V' +
              (end + 10) +
              ' Q' +
              left +
              ' ' +
              end +
              ' ' +
              x +
              ' ' +
              end +
              '"><title>' +
              key +
              ' → ' +
              n.name +
              ' · next tick</title></path>'
            continue
          }
          const bend = Math.max(30, Math.abs(x - a - 178) * 0.46)
          paths +=
            '<path data-to="' +
            n.name +
            '" data-port="' +
            slot +
            '" d="M' +
            (a + 178) +
            ' ' +
            (b + 20) +
            ' C' +
            (a + 178 + bend) +
            ' ' +
            (b + 20) +
            ' ' +
            (x - bend) +
            ' ' +
            end +
            ' ' +
            x +
            ' ' +
            end +
            '" stroke="' +
            color[d.kind] +
            '" opacity="' +
            (selected === n.name || selected === key ? 1 : 0.53) +
            '"/>'
        }
      }
    }
    sheet.style.width = width + 'px'
    sheet.style.height = height + 'px'
    $('cables').innerHTML = paths
  }
  function choose(name: string) {
    if (!marked.has(name)) clearMarks()
    select(name)
  }
  function clearMarks() {
    marked.clear()
    for (const card of $('benchCards').children) card.classList.remove('marked')
  }
  function perform(command: Command) {
    if (!clean() || path.length || !nodes.length) return
    motion.stop()
    const chosen = marked.size ? [...marked] : [selected]
    try {
      let name = ''
      if (command === 'Rename') {
        if (chosen.length !== 1) throw Error('Select a single node to rename.')
        const answer = window.prompt(
          'Rename ' + chosen[0] + ' and update its references',
          chosen[0],
        )
        if (answer === null || answer.trim() === chosen[0]) return
        name = answer.trim()
      }
      const result = edit(scene, chosen, command, name)
      const affected = downstream(nodes, chosen)
      if (
        (command === 'Delete branch' || (command === 'Delete' && chosen.length > 1)) &&
        !window.confirm('Delete ' + affected.length + ' objects?\n' + affected.join(', '))
      )
        return
      if (!commit(result.scene)) return
      focusObject(result.first)
      if (result.copies.length > 1) {
        result.copies.forEach((k) => marked.add(k))
        for (const card of $('benchCards').children)
          card.classList.toggle('marked', marked.has((card as HTMLElement).dataset.name!))
      }
      status(command + ' complete · Undo to restore the previous schematic.')
    } catch (e) {
      fail(e)
    }
  }
  function editing(): Action[] {
    if (path.length || !nodes.length) return []
    const suffix = marked.size > 1 ? ' (' + marked.size + ')' : ''
    return [
      ['Duplicate' + suffix + ' · Ctrl+D', () => perform('Duplicate')],
      ['Rename · F2', () => perform('Rename')],
      ['Delete' + suffix + ' · Del', () => perform('Delete')],
      ['Delete branch…', () => perform('Delete branch')],
    ]
  }
  function select(name: string) {
    selected = name
    if (!path.length && scene.timeline)
      scene = { ...scene, timeline: { ...scene.timeline, focus: name } }
    $('expandMap').textContent = 'Expand ' + name
    for (const card of $('benchCards').children) {
      card.classList.remove('traced')
      card.classList.toggle('chosen', (card as HTMLElement).dataset.name === name)
    }
    lines()
    const deps = nodes.find((n) => n.name === selected)?.deps ?? []
    for (const card of $('benchCards').querySelectorAll<HTMLElement>('.mathCard'))
      card.classList.toggle('inputLink', deps.includes(card.dataset.name!))
    for (const wire of $('cables').querySelectorAll<SVGPathElement>('path'))
      wire.classList.toggle('traced', wire.dataset.to === selected)
    inspect()
  }
  function seekTick(k: number) {
    motion.stop()
    if (clean()) commit({ ...scene, t: clockAt(Math.max(0, Math.min(ticks, k))) })
  }
  $('tickReset').onclick = () => seekTick(0)
  $('tickBack').onclick = () => seekTick(tickAt(scene.t) - 1)
  $('tickNext').onclick = () => seekTick(tickAt(scene.t) + 1)
  function render() {
    nodes = schematicNodes(scene.source, scene.t)
    for (const n of nodes) n.objectId = scene.ids[n.name]
    marked.clear()
    for (let i = 0; i < path.length; i++) {
      const inner = nodes.find((n) => n.name === path[i])?.inner
      if (!inner) {
        path = path.slice(0, i)
        break
      }
      nodes = inner
    }
    matrix.sync(scene.source, scene.t, nodes, !!path.length)
    $('upGroup').hidden = !path.length
    $('scopeName').textContent = ['Project', ...path].join(' / ')
    refreshPhysics(scene.t)
    $('physicsOpen').hidden =
      $('figureOpen').hidden =
      $('workshopOpen').hidden =
      $('newSheet').hidden =
      $('groupNodes').hidden =
      $('addNode').hidden =
      $('arrangeNodes').hidden =
        !!path.length
    if (!nodes.some((n) => n.name === selected)) selected = nodes.at(-1)?.name ?? ''
    starter.hidden = !!nodes.length
    if (!nodes.length) wire = ''
    root.classList.toggle('emptySchematic', !nodes.length)
    blank.hidden = !!path.length
    for (const id of ['workshopOpen', 'figureOpen', 'groupNodes', 'arrangeNodes', 'motionToggle'])
      input(id).disabled = !nodes.length
    compareButton.toggleAttribute('disabled', !nodes.length)
    source.value = scene.source
    input('benchT').value = String(scene.t)
    const recurrent = nodes.some((n) => delayed(n.op)),
      k = tickAt(scene.t)
    $('tickControls').hidden = !recurrent
    $('tickCount').textContent = 'Tick ' + k + ' / ' + ticks
    input('tickBack').disabled = input('tickReset').disabled = k === 0
    input('tickNext').disabled = k === ticks
    $('benchNumber').textContent = fmt(recurrent ? clockAt(k) : scene.t)
    input('benchUndo').disabled = !past.length
    input('benchRedo').disabled = !future.length
    const cards = $('benchCards')
    cards.replaceChildren()
    positions.clear()
    const rows = new Map<number, number>()
    for (const n of nodes) {
      const row = rows.get(n.depth) ?? 0
      rows.set(n.depth, row + 1)
      const pos: [number, number] = (path.length ? undefined : scene.layout[n.name]) ?? [
        28 + n.depth * 242,
        28 + row * 154,
      ]
      positions.set(n.name, pos)
      const card = el('div', '', 'mathCard')
      card.dataset.name = n.name
      if (labs.has(n.op)) card.classList.add('liveNode')
      if (delayed(n.op)) card.classList.add('delayNode')
      if (n.inner) card.classList.add('compound')
      card.style.setProperty('--kind', color[n.kind])
      const place = () => {
        const [x, y] = positions.get(n.name)!
        card.style.left = x + 'px'
        card.style.top = y + 'px'
      }
      place()
      const head = el('button', n.name + ' · ' + n.op, 'nodeHead'),
        out = el('button', '●', 'sendPort')
      head.title = n.name + ' = ' + n.body
      out.title = 'Connect ' + n.name + ' · ' + n.kind
      out.setAttribute('aria-label', out.title)
      head.onclick = (e) => {
        if (e.shiftKey && !path.length) {
          if (marked.has(n.name)) marked.delete(n.name)
          else marked.add(n.name)
          card.classList.toggle('marked', marked.has(n.name))
          status(
            marked.size + ' selected · Ctrl+D duplicate · Del delete · Ctrl+G group · Esc clear',
          )
        } else {
          clearMarks()
          select(n.name)
        }
      }
      if (n.axes && !path.length) head.ondblclick = () => openSheet(n)
      if (n.inner) head.ondblclick = () => enter(n)
      head.onpointerdown = (e) => {
        if (e.button !== 0) return
        if (e.shiftKey || path.length) return
        select(n.name)
        if (board.active) {
          board.drag(e, n.name)
          return
        }
        const start = positions.get(n.name)!,
          x = e.clientX,
          y = e.clientY
        head.setPointerCapture(e.pointerId)
        head.onpointermove = (m) => {
          positions.set(n.name, [
            Math.min(16000, Math.max(10, start[0] + (m.clientX - x) / magnification())),
            Math.min(16000, Math.max(10, start[1] + (m.clientY - y) / magnification())),
          ])
          place()
          lines()
        }
        head.onlostpointercapture = () => {
          head.onpointermove = null
          const p = positions.get(n.name)!
          if (p[0] !== start[0] || p[1] !== start[1]) {
            remember()
            scene = {
              ...scene,
              layout: Object.assign(Object.create(null), scene.layout, { [n.name]: p }),
            }
            input('benchUndo').disabled = false
            input('benchRedo').disabled = true
          }
        }
      }
      out.onclick = () => {
        if (!clean()) return
        clearMarks()
        wire = wire === n.name ? '' : n.name
        for (const dot of cards.querySelectorAll('.sendPort'))
          dot.classList.toggle('armed', dot === out && !!wire)
        select(n.name)
        if (wire)
          status('Connecting ' + wire + ' · choose a ' + n.kind + ' input or click the dot again.')
        else status()
      }
      const result = el(
        'div',
        n.axes
          ? n.axes.sizes.join(' × ')
          : n.kind === 'bilinear'
            ? '3 × 3 × 3 · 3 slices'
            : n.kind === 'map'
              ? '3 × 3   ·   ' + n.value.slice(0, 3).map(fmt).join(' ') + ' …'
              : n.value.map(fmt).join('  ') || 'Undefined at t',
        'nodeValue',
      )
      if (!n.axes && ['vector', 'map', 'bilinear'].includes(n.kind)) {
        result.draggable = true
        result.ondragstart = (e) => e.dataTransfer?.setData('application/x-workbench-map', n.name)
      }
      result.title = n.axes ? n.value.length + ' components' : n.value.map(String).join(', ')
      if (n.kind === 'map' && !path.length) {
        if (!n.inner && !n.axes) head.ondblclick = () => editMatrix(n)
        result.tabIndex = 0
        result.setAttribute('role', 'button')
        result.setAttribute('aria-label', 'Edit matrix ' + n.name)
        result.title = 'Open matrix editor · ' + result.title
        result.onclick = () => editMatrix(n)
        result.onkeydown = (e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault()
            editMatrix(n)
          }
        }
      }
      card.append(head, out, result)
      if (n.inputs.length <= 3)
        n.inputs.forEach((kind, i) => {
          const port = el(
            'button',
            '○ ' + (labs.get(n.op)?.ports[i] ?? i + 1) + '   ' + n.args[i],
            'inPort',
          )
          port.style.color = color[kind]
          port.title =
            (labs.get(n.op)?.ports[i] ?? 'Input ' + (i + 1)) + ' · ' + kind + ' ← ' + n.args[i]
          port.onclick = () => {
            if (wire) connect(n, i, wire)
            else select(n.name)
          }
          card.append(port)
        })
      else card.append(el('button', n.inputs.length + ' inputs · inspect', 'inPort'))
      if (n.inputs.length > 3) (card.lastChild as HTMLElement).onclick = () => select(n.name)
      cards.append(card)
    }
    board.reset(nodes, path.length ? undefined : scene.spatial, !!path.length)
    if (!nodes.length) {
      $('cables').replaceChildren()
      sheet.style.width = sheet.style.height = '100%'
      inspect()
      status('Empty schematic · add a tensor or enter a definition in Source.')
      return
    }
    select(selected)
    const currentDemo = Object.values(experiments).find((d) => d.source === scene.source)
    if (currentDemo === experiments.deform && scene.t === 1)
      status(
        'At t = 1 this is the ordinary commutator. Jacobi is exactly zero. The numerical norm may show roundoff. Open Jacobi identity to see all six cancellations.',
      )
    else status(currentDemo?.action)
  }
  function load(key: string) {
    if (!Object.hasOwn(programs, key)) return
    path = []
    selected =
      key === 'riemann'
        ? 'T'
        : key === 'sheets' || key === 'dissection'
          ? 'R'
          : key === 'derivation'
            ? 'lhs'
            : key === 'indexed'
              ? 'C'
              : key === 'jacobi'
                ? 'J'
                : key === 'commutator'
                  ? 'difference'
                  : 'M'
    motion.stop()
    const demo = Object.hasOwn(experiments, key)
      ? experiments[key as keyof typeof experiments]
      : undefined
    if (demo) selected = demo.focus
    const base = seed(programs[key as keyof typeof programs])
    commit(demo ? { ...base, t: demo.keys[0], timeline: track(demo) } : base)
    if (demo) {
      motion.open(true)
      inspect()
    }
    const floating =
      $('benchSurface').querySelector('.floating') ||
      $('probePane').ownerDocument !== document ||
      $('diagramWindow').ownerDocument !== document
    if (!floating) $('bothPanes').click()
    $('probeFit').click()
    $('sumView').click()
    if (demo) {
      if (!floating && !key.startsWith('live') && window.innerWidth <= 1650) $('plotPane').click()
      $('fixedProbe').click()
      status(demo.action)
    }
    if (key === 'typed')
      status(
        'Double-click A or g to edit. Compare M, back and residual. Inspect the slot signatures.',
      )
    if (key === 'spectrum')
      status('Choose M → Spectrum… and compare First slot only with Two per slot.')
    if (key === 'projectionOrder')
      status('Select M → History… and try Different slots, then Same slot.')
    if (key === 'dissection')
      status(
        'Choose Dissect… on R. Save the integer example or select a principal line to explore.',
      )
    if (key === 'observer')
      status('Move t to boost along x. Select Weyl, RicciPart or M. The last coordinate is time.')
    if (key === 'growth') {
      $('fixedProbe').click()
      status('Drag t to change the radius by (1 + t/2)³. The dashed circle has unit radius.')
    }
    graph.scrollTo(key === 'jacobi' || demo ? graph.scrollWidth : 0, 0)
    if (key === 'jacobi')
      status(
        'J is selected. Expand J to see its twelve terms. Double-click any compound title to step inside.',
      )
  }
  function run() {
    change(source.value)
  }
  $('runBench').onclick = run
  source.oninput = () =>
    status('Source draft · Run to update the graph. The graph shows the last valid program.')
  source.onkeydown = (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault()
      run()
    }
  }
  $('discardBench').onclick = () => {
    source.value = scene.source
    status()
  }
  $('benchUndo').onclick = () => {
    if (clean() && past.length) {
      future.push({ scene, selected })
      const previous = past.pop()!
      selected = previous.selected
      commit(previous.scene, false)
    }
  }
  $('benchRedo').onclick = () => {
    if (clean() && future.length) {
      past.push({ scene, selected })
      const next = future.pop()!
      selected = next.selected
      commit(next.scene, false)
    }
  }
  $('arrangeNodes').onclick = () => {
    if (clean()) {
      commit(board.active ? { ...scene, spatial: undefined } : { ...scene, layout: {} })
      if (board.active) board.fit()
      graph.scrollTo(0, 0)
    }
  }
  $('dockBench').onclick = () => $('benchPanels').classList.toggle('flipped')
  input('benchExamples').onchange = () => {
    if (clean()) load(input('benchExamples').value)
    input('benchExamples').value = ''
  }
  let sliding = false
  input('benchT').onchange = () => {
    sliding = false
  }
  input('benchT').onblur = () => {
    sliding = false
  }
  input('benchT').oninput = () => {
    motion.stop()
    if (!clean() || !commit({ ...scene, t: +input('benchT').value }, !sliding))
      input('benchT').value = String(scene.t)
    else sliding = true
  }
  function catalog() {
    const list = $('ops')
    list.replaceChildren()
    const choices = [...operations].map(([key, { out, help, inputs }]) => ({
      key,
      out: String(out),
      help,
      inputs,
    }))
    for (const def of blocks(scene.source).library.values()) {
      for (const out of def.outputs)
        choices.unshift({
          key: def.name + (def.outputs.length > 1 ? '.' + out : ''),
          out,
          help: 'Compound · ' + def.params.map((p) => p.name + ': ' + p.kind).join(', '),
          inputs: def.params.map((p) => p.kind),
        })
    }
    for (const spec of choices) {
      const key = spec.key
      const description = key + ' → ' + spec.out + ' · ' + spec.help
      if (!description.toLowerCase().includes(input('findOp').value.toLowerCase())) continue
      const b = el('button', description) as HTMLButtonElement
      if (labs.has(key)) {
        b.onclick = () => {
          dialog.close()
          addLive(key)
        }
        list.append(b)
        continue
      }
      const args = spec.inputs.map(
        (kind, i) =>
          nodes
            .filter((n) => n.kind === kind)
            .sort((a, b) => Number(b.name === selected) - Number(a.name === selected))[0]?.name ??
          (kind === 'scalar' ? (key === 'matrix' ? String(Number(i % 4 === 0)) : '1') : ''),
      )
      b.disabled = args.includes('')
      if (b.disabled) b.textContent += ' Needs ' + spec.inputs.join(', ') + '.'
      b.onclick = () => {
        let i = 1
        while (nodes.some((n) => n.name === 'n' + i) || blocks(scene.source).library.has('n' + i))
          i++
        const name = 'n' + i
        dialog.close()
        if (change(scene.source + '\n' + name + ' = ' + key + '(' + args.join(', ') + ')')) {
          select(name)
          $('benchCards').lastElementChild?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
        }
      }
      list.append(b)
    }
  }
  $('addNode').onclick = () => {
    if (clean()) {
      input('findOp').value = ''
      catalog()
      dialog.showModal()
      input('findOp').focus()
    }
  }
  input('findOp').oninput = catalog
  $('closeAdd').onclick = () => dialog.close()
  function boardKey(e: KeyboardEvent) {
    if (
      root.classList.contains('worldActive') ||
      root.hidden ||
      root.classList.contains('studioMode') ||
      path.length ||
      document.querySelector('dialog[open]')
    )
      return
    if (
      e.defaultPrevented ||
      e.repeat ||
      e.altKey ||
      (e.target instanceof Element &&
        e.target.closest('input,textarea,select,[contenteditable],.experiment,.viewActions'))
    )
      return
    if (
      e.target instanceof Element &&
      !graph.contains(e.target) &&
      e.target !== document.body &&
      !e.target.closest('#diagramWindow')
    )
      return
    const ctrl = e.ctrlKey || e.metaKey
    const command =
      e.key === 'Delete'
        ? 'Delete'
        : e.key === 'F2'
          ? 'Rename'
          : ctrl && e.key.toLowerCase() === 'd'
            ? 'Duplicate'
            : undefined
    if (command) {
      e.preventDefault()
      perform(command)
      return
    }
    if (e.key === 'Escape') {
      clearMarks()
      wire = ''
      graph.querySelector('.armed')?.classList.remove('armed')
      status()
      return
    }
    if (ctrl && e.key.toLowerCase() === 'z') {
      e.preventDefault()
      $(e.shiftKey ? 'benchRedo' : 'benchUndo').click()
      return
    }
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'g') {
      e.preventDefault()
      $('groupNodes').click()
      return
    }
    if (
      !root.hidden &&
      !document.querySelector('dialog[open]') &&
      e.shiftKey &&
      e.key === 'A' &&
      !['INPUT', 'TEXTAREA', 'SELECT'].includes((e.target as HTMLElement).tagName)
    ) {
      e.preventDefault()
      $('addNode').click()
    }
  }
  window.addEventListener('keydown', boardKey)
  $('diagramWindow').addEventListener('keydown', (e) => {
    if ($('diagramWindow').ownerDocument !== document) boardKey(e)
  })
  $('saveBench').onclick = () => {
    if (clean()) downloadScene(scene, 'tensor-schematic.json')
  }
  function downloadScene(record: Scene, filename: string) {
    const link = document.createElement('a')
    link.href = URL.createObjectURL(
      new Blob([JSON.stringify(record, null, 2)], { type: 'application/json' }),
    )
    link.download = filename
    link.click()
    setTimeout(() => URL.revokeObjectURL(link.href), 3000)
  }
  $('openBench').onclick = () => {
    if (clean()) input('benchFile').click()
  }
  function openRecord(raw: { format: string; source?: string }) {
    if (!clean()) return
    if (raw.format === 'tensor-space.lemmas/1') {
      if (typeof raw.source !== 'string' || raw.source.length > 12000)
        throw Error('Invalid notebook.')
      launch(raw.source)
      return
    }
    if (raw.format === 'tensor-space.library/1') {
      const text = importLibrary(scene.source, scene.t, raw)
      if (change(text)) status('Definitions inserted. Find them in Add or My functions.')
    } else if (raw.format === 'tensor-space.proof/1') {
      const saved = readProof(raw)
      path = saved.path
      selected = saved.c.left
      if (commit(saved.scene)) openStudio(scene, path, nodes, selected, saved)
    } else {
      const parsed = project(raw)
      path = []
      if (parsed.timeline) selected = parsed.timeline.focus
      const target = (raw as { target?: string }).target
      if (target && Object.hasOwn(parsed.ids, target)) selected = target
      if (commit(parsed)) {
        graph.scrollTo(parsed.timeline ? graph.scrollWidth : 0, 0)
        motion.open(!!parsed.timeline)
        inspect()
        if (parsed.timeline) {
          $('probeFit').click()
          $('fixedProbe').click()
        }
      }
    }
  }
  input('benchFile').onchange = async () => {
    const files = Array.from(input('benchFile').files ?? [])
    input('benchFile').value = ''
    if (!files.length) return
    try {
      if (files.length > 128 || files.reduce((n, f) => n + f.size, 0) > 5000000)
        throw Error('Select up to 128 files totaling at most 5 MB.')
      const entries = await Promise.all(
        files.map(async (f) => ({ id: f.name, record: JSON.parse(await f.text()) })),
      )
      const first = entries[0].record
      if (entries.length === 1 && first?.format !== 'tensor-space.catalog/1') {
        openRecord(first)
        return
      }
      const pack = entries.length === 1 ? first : { format: 'tensor-space.catalog/1', entries }
      const rows = readCatalog(pack)
      const blob = new Blob([JSON.stringify(pack)], { type: 'application/json' })
      if (blob.size > 5000000) throw Error('Catalog exceeds 5 MB.')
      const box = modal('catalogDialog'),
        search = input('findRecord'),
        list = $('catalogList'),
        note = $('catalogNotice')
      function filter() {
        list.replaceChildren()
        for (const row of rows) {
          if (!row.summary.toLowerCase().includes(search.value.toLowerCase())) continue
          const item = el('button', row.summary)
          item.onclick = () => {
            try {
              openRecord(row.record)
              box.close()
            } catch (e) {
              note.textContent = (e as Error).message
            }
          }
          list.append(item)
        }
        note.textContent = list.children.length + ' of ' + rows.length + ' records'
      }
      search.value = ''
      search.oninput = filter
      $('packCatalog').onclick = () => {
        const a = document.createElement('a')
        a.href = URL.createObjectURL(blob)
        a.download = 'Tensor Space.catalog.json'
        a.click()
        setTimeout(() => URL.revokeObjectURL(a.href), 3000)
      }
      filter()
      box.showModal()
      search.focus()
    } catch (e) {
      fail(e)
    }
  }
  function show(active: boolean) {
    if (!active) motion.stop()
    root.hidden = !active
    document.body.classList.toggle('schematic', active)
    $('benchTab').classList.toggle('on', active)
    if (active && !nodes.length && starter.hidden) render()
  }
  $('benchTab').onclick = () => show(true)
  for (const id of ['modelTab', 'spaces', 'network', 'branchTab', 'curvature', 'proofTab'])
    $(id).addEventListener('click', () => show(false))
  studioFile.register(
    'schematic',
    () => ({
      scene,
      path,
      selected,
      draft: nodes.length || !starter.hidden ? source.value : scene.source,
      timeline: !$('motion').hidden,
    }),
    (raw) => {
      const checked = project(raw.scene)
      text(raw.draft)
      check(Array.isArray(raw.path) && raw.path.length <= 64 && typeof raw.timeline === 'boolean')
      let level = schematicNodes(checked.source, checked.t)
      for (const key of raw.path) {
        const inner = level.find((n) => n.name === key)?.inner
        check(inner, 'Unknown compound')
        level = inner
      }
      check(
        level.length ? level.some((n) => n.name === raw.selected) : raw.selected === '',
        'Unknown selected node',
      )
      return () => {
        motion.stop()
        motion.open(false)
        past.length = future.length = 0
        path = raw.path
        selected = raw.selected
        if (!commit(checked, false)) throw Error('Invalid schematic')
        motion.open(!!nodes.length && raw.timeline)
        inspect()
        source.value = raw.draft
        if (raw.draft !== scene.source) source.dispatchEvent(new Event('input'))
      }
    },
  )
  viewActions(
    choose,
    () => selected,
    () => focusObject(selected),
    paintProbe.camera,
    editing,
    () => (board.active ? board.fit() : graph.scrollTo(0, 0)),
  )
  const board = spatialBoard(
    graph,
    sheet,
    positions,
    () => selected,
    (spatial) => {
      remember()
      scene = { ...scene, spatial }
      input('benchUndo').disabled = false
      input('benchRedo').disabled = true
    },
    clean,
  )
  studioUI(root, select, editMatrix)
  viewport.register()
  return load
}
