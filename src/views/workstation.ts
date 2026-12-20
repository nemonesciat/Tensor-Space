import { toolbox, dockPanel } from './toolboxes.ts'

export function labGroup(id: string) {
  if (
    [
      'flowLab',
      'diagramLab',
      'sharedLab',
      'dynamicLab',
      'sculptorLab',
      'atlasLab',
      'pathsLab',
      'loopsLab',
      'seamsLab',
      'filmLab',
      'stokesLab',
      'metricLab',
      'reliefLab',
      'sheetLab',
      'mobilityLab',
      'lensLab',
    ].includes(id)
  )
    return 'Geometry & fields'
  if (['pairLab', 'programLab'].includes(id)) return 'Quantum'
  if (['branchesLab', 'paperXIV'].includes(id)) return 'Arithmetic geometry'
  return 'Language & proofs'
}

export function workstation() {
  const get = (id: string) => document.getElementById(id)!
  const menu = get('labMenu') as HTMLSelectElement
  const groups = new Map<string, HTMLOptGroupElement>()
  for (const option of Array.from(menu.options).slice(1)) {
    const name = labGroup(option.value)
    if (!groups.has(name)) {
      const group = document.createElement('optgroup')
      group.label = name
      groups.set(name, group)
      menu.append(group)
    }
    groups.get(name)!.append(option)
  }
  menu.selectedIndex = 0
  const shared = 'Save includes Network, Spaces, Three legs and Curvature.'
  for (const id of ['network', 'spaces', 'branchTab', 'curvature', 'save']) get(id).title = shared
  get('benchTab').title = get('saveBench').title =
    'Save schematic stores the Workbench schematic. Export lab results separately.'
  get('modelTab').title = 'Model has its own plugin export.'
  get('proofTab').title = 'Project… includes the bilinear proof sheet.'
  const diagram = get('diagramWindow'),
    plot = get('probePane')
  const trigger = document.createElement('button')
  const graph = toolbox(diagram, 'Diagram', trigger, 765, 600)
  const plotLaunch = plot.querySelector<HTMLButtonElement>('.floatLaunch')!
  const layout = get('workspaceLayout') as HTMLSelectElement
  function dockPlot() {
    dockPanel(plot)
  }
  function sync() {
    const graphFloat = diagram.classList.contains('floating'),
      plotFloat = plot.classList.contains('floating')
    layout.value = graphFloat ? 'graph' : plotFloat ? 'plot' : ''
    get('bothPanes').classList.toggle(
      'on',
      !graphFloat && !plotFloat && !get('benchPanels').matches('.graphOnly,.plotOnly'),
    )
  }
  // One pane always fills the workspace. Both keep their original DOM and handlers.
  for (const id of ['bothPanes', 'graphPane', 'plotPane'])
    get(id).addEventListener('click', () => {
      graph.close()
      dockPlot()
      sync()
    })
  plotLaunch.addEventListener(
    'click',
    () => {
      get('bothPanes').click()
    },
    true,
  )
  layout.onchange = () => {
    const mode = layout.value
    get('bothPanes').click()
    if (mode === 'graph') graph.open()
    if (mode === 'plot') plotLaunch.click()
    sync()
  }
  if (diagram.classList.contains('floating')) dockPlot()
  for (const pane of [diagram, plot])
    new MutationObserver(sync).observe(pane, { attributeFilter: ['class'] })
  sync()
}
