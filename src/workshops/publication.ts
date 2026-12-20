import { figure, sample, jacobi, type Options } from '../publication/figure.ts'
import { programs } from '../schematic/schematic.ts'
import { el, button, choose, type Tool } from './ui.ts'
export function preview(host: HTMLElement, svg: string) {
  const img = document.createElement('img')
  img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg)
  img.alt = 'Generated tensor diagram'
  img.style.cssText = 'display:block;width:100%;height:43vh;object-fit:contain;background:white'
  host.replaceChildren(img)
}
export const publication: Tool = (box, s) => {
  const project = { format: 'tensor-space.schematic/1', source: s.source, t: s.t, layout: {} }
  const inputs: unknown[] = [
    { ...project, timeline: s.timeline },
    sample,
    { ...project, source: programs.indexed },
    jacobi,
    sample,
    { ...project, source: 'M = matrix(1,0.55,0,-0.22,1,0.25,0,0,0.82)' },
    { ...project, source: programs.contraction },
    ...(s.notebook ? [{ format: 'tensor-space.lemmas/1', source: s.notebook }] : []),
  ]
  const menu = choose(
    [
      'Current project',
      'Aligned vs crossed',
      'Index notation',
      'Jacobi in 3D',
      'Memory price in 3D',
      'Map dynamics',
      'Rank-three contraction',
      ...(s.notebook ? ['Notebook'] : []),
    ],
    reset,
  )
  const node = choose([], draw),
    style = choose(['color', 'mono'], draw),
    view = choose(
      ['auto', 'keyframes', 'geometry', 'dynamics', 'components', 'tree', 'indices', 'pairing'],
      draw,
    )
  const controls = el('div')
  const angles = ['Yaw', 'Pitch'].map((label) => {
    const slider = document.createElement('input')
    slider.type = 'range'
    slider.min = '-360'
    slider.max = '360'
    slider.step = 'any'
    slider.oninput = draw
    const holder = el('label', label)
    holder.append(slider)
    controls.append(holder)
    return slider
  })
  const probe = document.createElement('input')
  probe.placeholder = 'x,y,z'
  probe.setAttribute('aria-label', 'Probe x,y,z')
  probe.onchange = draw
  controls.append(el('span', 'Probe'), probe)
  function position(opts: Options = {}) {
    angles[0].value = String(opts.yaw ?? 30)
    angles[1].value = String(opts.pitch ?? 22)
    probe.value = opts.probe?.join(',') ?? ''
  }
  const fields = ['Title', 'Caption', 'Equation', 'Replay URL'].map((label) => {
    const i = document.createElement('input')
    i.placeholder = label
    i.setAttribute('aria-label', label)
    i.oninput = draw
    return i
  })
  const [title, caption, num, link] = fields
  num.type = 'number'
  num.min = '1'
  num.max = '9999'
  num.value = '1'
  num.style.width = '74px'
  const sheet = el('div'),
    actions = el('div'),
    info = el('p')
  function reset() {
    node.replaceChildren(new Option('Default result', ''))
    const choices =
      menu.selectedIndex === 0
        ? s.nodes.map((n) => n.name)
        : menu.selectedIndex === 2
          ? ['C', 'w', 's']
          : []
    for (const name of choices) node.add(new Option(name, name))
    node.value = menu.selectedIndex === 0 ? s.node.name : menu.selectedIndex === 2 ? 'C' : ''
    node.hidden = !choices.length
    const idx = menu.selectedIndex
    view.value =
      idx === 0 && s.timeline && s.node.kind === 'map'
        ? 'keyframes'
        : idx === 0 && s.node.kind === 'map'
          ? 'geometry'
          : idx === 3 || idx === 4
            ? 'geometry'
            : idx === 5
              ? 'dynamics'
              : idx === 6
                ? 'components'
                : 'auto'
    if (idx === 6) {
      node.add(new Option('out', 'out'))
      node.value = 'out'
      node.hidden = false
    }
    position(
      idx === 0 ? s.camera : idx === 4 ? { probe: [1.1, 0.8, 0.5] } : { probe: [1, 0.8, 0.5] },
    )
    title.value = caption.value = link.value = ''
    draw()
  }
  function draw() {
    controls.hidden = !['keyframes', 'geometry', 'dynamics'].includes(view.value)
    probe.hidden = !['geometry', 'keyframes'].includes(view.value)
    ;(probe.previousElementSibling as HTMLElement).hidden = probe.hidden
    sheet.replaceChildren()
    actions.replaceChildren()
    try {
      const bundle = figure(inputs[menu.selectedIndex], {
        ...(!controls.hidden
          ? {
              yaw: +angles[0].value,
              pitch: +angles[1].value,
              probe:
                probe.hidden || !probe.value.trim()
                  ? undefined
                  : probe.value.split(',').map((v) => (v.trim() ? Number(v) : NaN)),
            }
          : {}),
        style: style.value,
        view: view.value,
        node: node.value || undefined,
        number: Number(num.value),
        title: title.value,
        caption: caption.value,
        link: link.value,
      })
      preview(sheet, bundle.svg)
      info.textContent =
        bundle.manifest.evidence +
        ' · JSON includes project source and settings. All exports stay local.'
      for (const ext of ['svg', 'pdf', 'tex', 'json'] as const) {
        actions.append(
          button(ext === 'tex' ? 'TikZ' : ext.toUpperCase(), () => {
            const a = document.createElement('a')
            a.href = URL.createObjectURL(
              new Blob([bundle[ext]], {
                type: {
                  pdf: 'application/pdf',
                  svg: 'image/svg+xml',
                  json: 'application/json',
                  tex: 'text/plain',
                }[ext],
              }),
            )
            a.download = 'figure-' + num.value + '.' + ext
            a.click()
            setTimeout(() => URL.revokeObjectURL(a.href), 5000)
          }),
        )
      }
    } catch (e) {
      info.textContent = (e as Error).message
    }
  }
  const file = document.createElement('input')
  file.type = 'file'
  file.accept = '.json'
  file.onchange = async () => {
    const selected = file.files?.[0]
    file.value = ''
    if (!selected) return
    try {
      if (selected.size > 5000000) throw Error('Maximum file size is 5 MB.')
      const raw = JSON.parse(await selected.text())
      const replay = raw?.format === 'tensor-space.figure/1'
      const data = replay ? raw.input : raw,
        opts = replay ? raw.options : {}
      figure(data, opts)
      inputs.push(data)
      menu.add(new Option(selected.name, selected.name))
      menu.selectedIndex = inputs.length - 1
      reset()
      if (opts.node) {
        node.add(new Option(opts.node, opts.node))
        node.value = opts.node
        node.hidden = false
      }
      title.value = opts.title || ''
      caption.value = opts.caption || ''
      num.value = opts.number || 1
      link.value = opts.link || ''
      style.value = opts.style || 'color'
      view.value = opts.view || 'auto'
      position(opts)
      draw()
    } catch (e) {
      info.textContent = (e as Error).message
      actions.replaceChildren()
      sheet.replaceChildren()
    }
  }
  for (const [i, v] of [menu, node, view, style].entries())
    v.setAttribute('aria-label', ['Source', 'Node', 'View', 'Palette'][i])
  box.append(
    el('h2', 'Publication Studio'),
    menu,
    node,
    view,
    style,
    button('Load JSON', () => file.click()),
    el('div'),
    title,
    caption,
    el('span', 'Equation'),
    num,
    link,
    controls,
    sheet,
    info,
    actions,
  )
  reset()
}
