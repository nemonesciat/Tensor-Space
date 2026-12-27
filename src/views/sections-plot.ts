import type { sections } from '../tensorscript/c1/sections.ts'
export type Point = [number, number]
export function sectionPlot(
  r: ReturnType<typeof sections>,
  points: Map<string, Point>,
  selected: number,
  pending: string,
) {
  const { spaces, seams, probe, mode } = r.system
  const small = spaces.length > 6
  const width = small ? 88 : 132
  let offset = 0
  const nodes = spaces.map(({ name, dimension }, i) => {
    const angle = (i * Math.PI * 2) / spaces.length - Math.PI / 2
    const [x, y] =
      points.get(name) ??
      (spaces.length === 1
        ? [320, 176]
        : spaces.length === 2
          ? [150 + 340 * i, 176]
          : [320 + 228 * Math.cos(angle), 176 + 130 * Math.sin(angle)])
    points.set(name, [x, y])
    const local =
      mode === 'glue' && probe
        ? probe.slice(offset, offset + dimension).join(', ')
        : 'dim ' + dimension
    offset += dimension
    const color = pending === name ? '#ffc466' : '#78ead7'
    return `<g data-space="${name}" transform="translate(${x} ${y})"><title>${name} · dim ${dimension} · ${local}</title>
<rect x="${-width / 2}" y="-30" width="${width}" height="60" rx="10" fill="#102639" stroke="${color}" stroke-width="2"/>
<text y="-5" fill="${color}" font-weight="bold">${name.slice(0, small ? 8 : 12)}</text>
<text y="17" fill="white">${local.length > width / 9 ? local.slice(0, width / 9 - 1) + '…' : local}</text></g>`
  })
  const edges = seams.map(({ a, b, active, name }, i) => {
    const [x, y] = points.get(a)!,
      [u, v] = points.get(b)!
    const peers = seams.filter((e) => (e.a === a && e.b === b) || (e.a === b && e.b === a))
    const d = Math.hypot(x - u, y - v) || 1
    const shift = (peers.indexOf(seams[i]) - (peers.length - 1) / 2) * 46 * (a < b ? 1 : -1)
    const mx = (x + u) / 2,
      my = (y + v) / 2,
      dx = ((y - v) * shift) / d,
      dy = ((u - x) * shift) / d
    const color = !active ? '#8297b0' : r.failed.includes(name) ? '#ffb662' : '#5be4cf'
    const path = `M${x} ${y} Q${mx + 2 * dx} ${my + 2 * dy} ${u} ${v}`
    return `<g data-edge="${i}"><title>${name} · ${a} ↔ ${b}</title><path d="${path}" stroke="${color}" opacity="${selected === i ? 0.22 : 0}" stroke-width="12"/>
<path d="${path}" stroke="${color}" stroke-width="3" stroke-dasharray="${active ? 'none' : '7 6'}"/>
<circle cx="${mx + dx}" cy="${my + dy}" r="16" fill="#091425" stroke="${selected === i ? 'white' : color}"/>
<text x="${mx + dx}" y="${my + dy + 5}" fill="${color}">${i + 1}</text></g>`
  })
  return `<g text-anchor="middle" font-size="15" fill="none" style="cursor:pointer">${edges.join('')}${nodes.join('')}</g>`
}
