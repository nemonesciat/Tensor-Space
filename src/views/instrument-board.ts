import type { Gate, Target } from '../tensorscript/instrument.ts'
import { tag } from './studio-editors.ts'
export type Port = 'zero' | 'nonzero'
export const cellName = (i: number) => 'A' + (1 + Math.floor(i / 3)) + (1 + (i % 3))
export function board(
  host: HTMLElement,
  gates: Gate[],
  selected: number,
  port: Port | null,
  visits: number[],
  path: ReadonlyMap<Target | 'fixed' | 'worst', number>,
  select: (i: number, p: Port | null) => void,
) {
  const depth = gates.map(() => 0)
  for (const [i, g] of gates.entries())
    for (const t of [g.zero, g.nonzero])
      if (typeof t === 'number') depth[t] = Math.max(depth[t], depth[i] + 1)
  const layers = depth.map((d) => depth.filter((x) => x === d).length)
  const height = Math.max(2, ...layers) * 122,
    width = (Math.max(...depth) + 1) * 154
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
  svg.setAttribute('width', String(width))
  svg.setAttribute('height', String(height))
  host.style.width = width + 'px'
  host.style.height = height + 'px'
  host.replaceChildren(svg)
  const positions = depth.map((d, i) => [
    12 + d * 154,
    ((depth.slice(0, i).filter((x) => x === d).length + 0.5) * height) / layers[i] - 46,
  ])
  gates.forEach((g, i) => {
    const [x, y] = positions[i]
    const node = tag('div', 'instGate')
    node.style.left = x + 'px'
    node.style.top = y + 'px'
    node.classList.toggle('traveled', path.has(i))
    node.classList.toggle('editing', selected === i)
    node.title = visits[i] + ' / 512 inputs reach this gate'
    const head = tag('button', '', i + 1 + ' · ' + cellName(g.cell) + (visits[i] ? '' : ' ○'))
    head.disabled = !!port && i <= selected
    head.onclick = () => select(i, null)
    node.append(head)
    for (const p of ['zero', 'nonzero'] as const) {
      const t = g[p],
        zero = p === 'zero'
      const hot = path.has(i) && (path.get(i) === 0) === zero
      const btn = tag(
        'button',
        hot ? 'taken' : '',
        (zero ? '0' : '≠0') + ' → ' + (typeof t === 'number' ? '#' + (t + 1) : t),
      )
      btn.setAttribute(
        'aria-label',
        'Gate ' + (i + 1) + ' ' + p + ' to ' + (typeof t === 'number' ? t + 1 : t),
      )
      btn.setAttribute('aria-pressed', String(i === selected && p === port))
      btn.onclick = () => select(i, p)
      node.append(btn)
      if (typeof t === 'number') {
        const [tx, ty] = positions[t],
          line = document.createElementNS(svg.namespaceURI, 'path')
        const a = x + 114,
          b = y + (zero ? 45 : 75),
          end = ty + 15
        line.setAttribute('d', `M${a} ${b} C${a + 22} ${b} ${tx - 22} ${end} ${tx} ${end}`)
        line.setAttribute('stroke', hot ? '#76f4d8' : zero ? '#5198b8' : '#ab8ce5')
        line.setAttribute('fill', 'none')
        line.setAttribute('stroke-width', hot ? '3' : '1.5')
        if (!zero) line.setAttribute('stroke-dasharray', '5 3')
        svg.append(line)
      }
    }
    host.append(node)
  })
}
