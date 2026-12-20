import type { NodeResult } from '../schematic/schematic.ts'
export type Session = {
  open: (record: { format: string; source?: string }) => void
  timeline?: import('../motion/track.ts').Track
  camera?: { probe: number[]; yaw: number; pitch: number }
  startPublication?: boolean
  notebook?: string
  node: NodeResult
  nodes: NodeResult[]
  source: string
  t: number
  append: (lines: string[], name: string) => void
}
export const el = (tag: string, text = '') => {
  const e = document.createElement(tag)
  e.textContent = text
  return e
}
export function button(label: string, action: () => void) {
  const b = document.createElement('button')
  b.textContent = label
  b.onclick = action
  return b
}
export function choose(options: string[], action: () => void) {
  const s = document.createElement('select')
  for (const v of options) s.add(new Option(v, v))
  s.onchange = action
  return s
}
export function heat(box: HTMLElement, v: number[], cols: number) {
  const grid = el('div')
  grid.className = 'tileGrid'
  grid.style.gridTemplateColumns = 'repeat(' + cols + ',1fr)'
  const peak = Math.max(1e-14, ...v.map(Math.abs))
  v.forEach((x, i) => {
    const cell = el('span', v.length <= 36 ? String(+x.toPrecision(3)) : '')
    cell.style.background =
      'rgba(' +
      (x < 0 ? '255,174,106' : '86,223,244') +
      ',' +
      (0.06 + (0.9 * Math.abs(x)) / peak) +
      ')'
    cell.title = '(' + (Math.floor(i / cols) + 1) + ', ' + ((i % cols) + 1) + ') = ' + x
    grid.append(cell)
  })
  box.replaceChildren(grid)
}
export type Tool = (box: HTMLElement, session: Session) => void
export function download(name: string, text: string) {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([text], { type: 'text/plain' }))
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 3000)
}
