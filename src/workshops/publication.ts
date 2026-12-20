import { figure, sample } from '../publication/figure.ts'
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
    project,
    sample,
    { ...project, source: programs.indexed },
    ...(s.notebook ? [{ format: 'tensor-space.lemmas/1', source: s.notebook }] : []),
  ]
  const menu = choose(
    [
      'Current project',
      'Aligned vs crossed',
      'Index notation',
      ...(s.notebook ? ['Notebook'] : []),
    ],
    reset,
  )
  const node = choose([], draw),
    style = choose(['color', 'mono'], draw),
    view = choose(['auto', 'tree', 'indices', 'pairing'], draw)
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
    view.value = 'auto'
    title.value = caption.value = link.value = ''
    draw()
  }
  function draw() {
    sheet.replaceChildren()
    actions.replaceChildren()
    try {
      const bundle = figure(inputs[menu.selectedIndex], {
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
    sheet,
    info,
    actions,
  )
  reset()
}
