import type { SeamExperiment, geometricObserver } from '../tensorscript/geometric-observer.ts'
type Report = ReturnType<typeof geometricObserver>
const pair = (a: string, b: string) => [a, b].sort().join('')
export function seamDiagram(
  host: HTMLElement,
  s: SeamExperiment,
  r: Report,
  read: (e: string) => void,
) {
  const special = s.seams.map((x) => x.edge).join(' ') === 'AB BC AC CD DE EF DF'
  const n = r.patches.length
  const points = r.patches.map((_, i) => {
    if (special)
      return [
        [70, 66],
        [70, 270],
        [248, 168],
        [464, 168],
        [642, 66],
        [642, 270],
      ][i]
    const a = (2 * Math.PI * i) / n - Math.PI / 2
    return [356 + 275 * Math.cos(a), 172 + 130 * Math.sin(a)]
  })
  const pos = (p: string) => points[r.patches.indexOf(p)]
  const loop = r.cycle.slice(1).map((b, i) => pair(r.cycle[i], b))
  const values = new Map<string, number>([[r.patches[0], 1]])
  if (!loop.length)
    for (const _ of r.patches)
      for (const { edge, sign } of s.seams) {
        if (!s.visible.includes(edge)) continue
        const [a, b] = edge
        if (values.has(a)) values.set(b, sign * values.get(a)!)
        if (values.has(b)) values.set(a, sign * values.get(b)!)
      }
  const used: number[][] = []
  const lines: string[] = [],
    labels: string[] = []
  for (const { edge, sign, cost } of s.seams) {
    const [x, y] = pos(edge[0]),
      [u, v] = pos(edge[1])
    const seen = s.visible.includes(edge)
    const color = loop.includes(edge) ? '#ffa96b' : seen ? '#63ebcf' : '#809cb7'
    lines.push(
      `<line x1="${x}" y1="${y}" x2="${u}" y2="${v}" stroke="${color}" stroke-width="${loop.includes(edge) ? 6 : 3}" stroke-dasharray="${seen ? 'none' : '6 6'}"/>`,
    )
    const options = [0.5, 0.35, 0.65, 0.25, 0.75].map((t) => [x + (u - x) * t, y + (v - y) * t])
    const [lx, ly] =
      options.find(
        ([cx, cy]) =>
          used.every(([a, b]) => Math.abs(cx - a) > 96 || Math.abs(cy - b) > 36) &&
          points.every(([a, b]) => Math.abs(cx - a) > 76 || Math.abs(cy - b) > 46),
      ) ?? options[0]
    used.push([lx, ly])
    labels.push(`<g data-edge="${edge}" transform="translate(${lx},${ly})" style="cursor:pointer">
 <rect x="-47" y="-17" width="94" height="34" rx="9" fill="#102336" stroke="${color}"/>
 <text y="5" fill="${color}">${edge} ${seen ? (sign === 1 ? '+1' : '−1') : '?'} ·${cost}</text></g>`)
  }
  const nodes = r.patches.map((p, i) => {
    const [x, y] = points[i],
      value = values.get(p)
    return `<g transform="translate(${x},${y})"><circle r="29" fill="#1b3649" stroke="${i ? '#5786a3' : '#f9c276'}" stroke-width="2"/><text y="-2" font-size="18" fill="#ffffff">${p}</text><text y="16" fill="#75edcf">${value === 1 ? '+1' : value === -1 ? '−1' : '?'}</text></g>`
  })
  host.innerHTML = `<svg viewBox="0 0 712 344" text-anchor="middle" font-family="Consolas, monospace" font-size="13" aria-label="Signed seam graph">${lines.join('')}${labels.join('')}${nodes.join('')}</svg>`
  for (const label of host.querySelectorAll<SVGGElement>('[data-edge]'))
    label.onclick = () => read(label.dataset.edge!)
}
