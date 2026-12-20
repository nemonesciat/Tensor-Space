import { axesOf, type Program, type Result } from '../tensorscript/core.ts'
import { sweep } from '../tensorscript/sweep.ts'

// Show actual components, including after edits to the alternating operator.
// Flatten (i,j,i,j) in row-major order, without a sum over repeated indices.
export function diagonalGrid(values: string[], n: number) {
  if (values.length !== n ** 4) throw Error('Expected four equal axes.')
  return Array.from({ length: n * n }, (_, k) => values[k * (n * n + 1)])
}

function drawDiagonal(
  root: HTMLElement,
  values: string[],
  n: number,
  follow: (offset: number) => void,
) {
  const board = document.createElement('div')
  board.className = 'dimBoard'
  const grid = document.createElement('div')
  grid.className = 'dimGrid'
  grid.style.gridTemplateColumns = 'repeat(' + n + ',1fr)'
  const cells = diagonalGrid(values, n)
  const legend = document.createElement('div')
  const title = document.createElement('strong')
  title.textContent = 'R · paired diagonal'
  const total = document.createElement('code')
  total.textContent = 'Σ Rⁱʲᵢⱼ = ' + cells.reduce((s, x) => s + BigInt(x), 0n)
  const cursor = document.createElement('small')
  cursor.textContent = 'Rows i ↓   Columns j →   Select a tile to inspect R.'
  cells.forEach((value, k) => {
    const i = Math.floor(k / n) + 1,
      j = (k % n) + 1
    const cell = document.createElement('button')
    cell.title = 'R[' + [i, j, i, j].join(', ') + '] = ' + value
    cell.setAttribute('aria-label', cell.title)
    cell.textContent = value
    cell.dataset.sign = value === '0' ? 'zero' : value.startsWith('-') ? 'negative' : 'positive'
    cell.onfocus = cell.onmouseenter = () => {
      cursor.textContent = cell.title
    }
    cell.onclick = () => {
      for (const b of grid.children) b.setAttribute('aria-pressed', String(b === cell))
      follow(k * (n * n + 1))
    }
    grid.append(cell)
  })
  legend.append(title, total, cursor)
  board.append(grid, legend)
  root.append(board)
}

export function dimensionPanel(
  root: HTMLElement,
  source: HTMLTextAreaElement,
  p: Program,
  result: Result,
  steps: HTMLSelectElement,
  run: () => void,
  inspect: (index: number, offset?: number) => void,
) {
  if (
    p.format !== 'tensorscript/3' ||
    !p.nodes.some((n) => n.generator || n.stack?.some((f) => f.types))
  )
    return
  const original = source.value
  const row = document.createElement('div')
  row.className = 'controls'
  const space = document.createElement('select')
  space.setAttribute('aria-label', 'Space to vary')
  for (const s of p.spaces) space.add(new Option(s.name + ' · ' + s.dimension, s.name))
  const button = document.createElement('button')
  button.className = 'sweepRun'
  button.textContent = 'Compare dimensions 1–8'
  const output = document.createElement('div')
  const label = document.createElement('small')
  label.textContent = 'Choose a value in Trace, then compare.'
  row.append(space, button, label)
  root.append(row, output)
  const r = p.nodes.findIndex((n) => n.name === 'R')
  if (r >= 0) {
    const axes = axesOf(p.nodes[r].slots!)
    const x = axes[0]
    if (axes.length === 4 && axes.join() === [x, x, x + '*', x + '*'].join()) {
      const n = p.spaces.find((s) => s.name === x)!.dimension
      drawDiagonal(root, result.values.R, n, (offset) => inspect(r, offset))
    }
  }
  let revision = 0
  space.onchange = () => {
    revision++
    output.replaceChildren()
    label.textContent = 'Choose a value in Trace, then compare.'
  }
  button.onclick = async () => {
    const token = ++revision
    const name =
      p.nodes[steps.selectedIndex]?.name ?? p.checks[steps.selectedIndex - p.nodes.length]?.left
    if (!name) return
    const key = space.value
    output.replaceChildren()
    label.textContent = 'Computing ' + name + '…'
    const cards = document.createElement('div')
    cards.className = 'dimCards'
    output.append(cards)
    const bars: { el: HTMLElement; size: number }[] = []
    for (const sample of sweep(original, key, name)) {
      if (token !== revision || !root.contains(cards) || source.value !== original) return
      const card = document.createElement('button')
      const head = document.createElement('strong')
      head.textContent = key + ' · ' + sample.dimension
      const value = document.createElement('code')
      const status = document.createElement('small')
      card.append(head, value, status)
      cards.append(card)
      card.setAttribute(
        'aria-pressed',
        String(sample.dimension === p.spaces.find((s) => s.name === key)!.dimension),
      )
      if (sample.error !== undefined) {
        card.dataset.issue = 'true'
        value.textContent = '—'
        status.textContent = 'Error'
        card.title = sample.error
        card.onclick = () => {
          label.textContent = sample.error!
        }
      } else {
        const ok = sample.checks.every(Boolean)
        status.textContent = sample.checks.length ? (ok ? 'Pass' : 'Fail') : 'No checks'
        card.dataset.issue = String(!ok)
        value.textContent = sample.entries === 1 ? sample.preview[0] : sample.entries + ' entries'
        card.title =
          sample.type +
          ' · ' +
          sample.preview.join(', ') +
          (sample.entries > 8 ? ' …' : '') +
          ' · Load this dimension'
        if (sample.entries === 1) bars.push({ el: card, size: Math.abs(Number(sample.preview[0])) })
        card.onclick = () => {
          source.value = sample.script
          run()
          inspect(p.nodes.findIndex((n) => n.name === name))
          root.querySelector('select')!.value = key
          root.querySelector<HTMLButtonElement>('.sweepRun')!.click()
        }
      }
      await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()))
    }
    if (token !== revision || !root.contains(cards)) return
    const max = Math.max(1, ...bars.map((b) => b.size))
    for (const b of bars) b.el.style.setProperty('--magnitude', (100 * b.size) / max + '%')
    label.textContent =
      name + ' · select a card to change the source dimension. Checks cover the whole script.'
  }
}
