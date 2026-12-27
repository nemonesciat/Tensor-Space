import { studioElement } from './lab-window.ts'
import { indices, products, sizes } from '../project/components.ts'
import type { NodeResult } from '../schematic/schematic.ts'
import { studioFile, check } from '../project/archive.ts'
const get = (id: string) => studioElement(id)
const fmt = (v: number) => String(+v.toPrecision(6))
function button(label: string, click: () => void) {
  const b = document.createElement('button')
  b.textContent = label
  b.onclick = click
  return b
}
export function objectView(onCell: (k: number) => void) {
  const pane = get('probePane'),
    view = document.createElement('select'),
    body = document.createElement('div'),
    link = document.createElement('div')
  view.id = 'objectView'
  view.setAttribute('aria-label', 'Object viewport')
  for (const name of ['Geometry', 'Components', 'Expression', 'Numerical'])
    view.add(new Option(name))
  get('probeHead').prepend(view)
  body.id = 'objectBody'
  link.id = 'componentLink'
  get('probeWorld').before(link, body)
  let nodes: NodeResult[] = [],
    n: NodeResult,
    k = -1,
    previous = '',
    follow: (name: string) => void
  function choose(node: NodeResult, i: number) {
    if (node !== n) {
      follow(node.name)
      if (n !== node) return
    }
    k = i
    render()
  }
  function render() {
    if (!n) return
    const mode = view.selectedIndex
    pane.classList.toggle('objectMode', mode !== 0)
    body.hidden = mode === 0
    link.replaceChildren()
    body.replaceChildren()
    link.hidden = k < 0
    onCell(k)
    if (k >= 0) {
      link.append(
        n.name + '[' + indices(n, k) + '] = ' + fmt(n.value[k]) + ' ',
        button('Clear', () => {
          k = -1
          render()
        }),
      )
      if (n.kind === 'map' && mode === 0) link.append('  ·  Gold shows this entry acting on p')
    }
    if (mode === 0) return
    const title = document.createElement('h3')
    title.textContent = n.name + ' · ' + n.kind + ' · ' + sizes(n).join(' × ')
    body.append(title)
    if (mode === 2) {
      const seen = new Set<string>()
      function visit(x: NodeResult) {
        if (seen.has(x.name)) return
        seen.add(x.name)
        for (const key of x.deps) {
          const dep = nodes.find((y) => y.name === key)
          if (dep) visit(dep)
        }
        const b = button(x.name + ' = ' + x.body, () => follow(x.name))
        b.className = 'expressionLine'
        b.classList.toggle('on', x === n)
        body.append(b)
      }
      visit(n)
      return
    }
    if (!n.value.length) {
      body.append('Undefined at this sample')
      return
    }
    const width = mode === 3 ? 1 : Math.min(12, sizes(n).at(-1)!),
      page = width * (mode === 3 ? 32 : 12)
    const start = Math.floor(Math.max(k, 0) / page) * page
    if (n.value.length > page) {
      const back = button('Previous', () => choose(n, start - page)),
        next = button('Next', () => choose(n, start + page))
      back.disabled = start === 0
      next.disabled = start + page >= n.value.length
      body.append(
        back,
        ' ' +
          (start + 1) +
          '–' +
          Math.min(start + page, n.value.length) +
          ' of ' +
          n.value.length +
          ' ',
        next,
      )
    }
    const grid = document.createElement('div')
    grid.className = 'componentGrid'
    grid.style.gridTemplateColumns = 'repeat(' + width + ',minmax(84px,1fr))'
    const peak = n.value.reduce((s, v) => Math.max(s, Math.abs(v)), 1e-30)
    n.value.slice(start, start + page).forEach((v, i) => {
      const index = start + i,
        label = n.name + '[' + indices(n, index) + ']'
      const b = button(mode === 3 ? label + ' = ' + v : fmt(v), () => choose(n, index))
      b.title = label + ' = ' + v
      b.setAttribute('aria-label', b.title)
      b.style.background =
        'rgba(' +
        (v < 0 ? '202,94,40' : '22,155,147') +
        ',' +
        (0.12 + (0.62 * Math.abs(v)) / peak) +
        ')'
      if (k === index) b.className = 'chosenCell'
      grid.append(b)
    })
    body.append(grid)
    if (k >= 0) {
      const terms = products(nodes, n, k)
      if (terms.length) body.append('Select a factor to follow its component.')
      for (const { left, right, value } of terms) {
        const row = document.createElement('div')
        const factor = ({ node, k }: typeof left) =>
          button(node.name + '[' + indices(node, k) + ']', () => choose(node, k))
        row.append(factor(left), ' × ', factor(right), ' = ' + fmt(value))
        body.append(row)
      }
    }
  }
  view.onchange = render
  const register = () =>
    studioFile.register(
      'viewport',
      () => ({ mode: view.selectedIndex, k }),
      (raw) => {
        check([0, 1, 2, 3].includes(raw.mode) && Number.isInteger(raw.k) && raw.k >= -1)
        return () => {
          view.selectedIndex = raw.mode
          k = raw.k < (n?.value.length ?? 0) ? raw.k : -1
          render()
        }
      },
    )
  const update = (
    list: NodeResult[],
    node: NodeResult,
    path: string[],
    go: (name: string) => void,
  ) => {
    const key = JSON.stringify([path, node.name, node.kind, sizes(node)])
    if (key !== previous) {
      k = -1
      body.scrollTop = 0
    }
    previous = key
    nodes = list
    n = node
    follow = go
    render()
  }
  return Object.assign(update, { register })
}
