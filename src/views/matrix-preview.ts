import { apply } from '../algebra/spaces.ts'

// Project the eight corners in a common oblique frame. Bit k selects the
// kth input basis vector, so toggling one bit traces a parallel edge.
export function corners(m: number[]) {
  const rows = [m.slice(0, 3), m.slice(3, 6), m.slice(6)]
  return Array.from({ length: 8 }, (_, i) => apply(rows, [i & 1, (i >> 1) & 1, (i >> 2) & 1]))
}

export function mapPreview(m: number[], focus: number) {
  const before = corners([1, 0, 0, 0, 1, 0, 0, 0, 1]),
    after = corners(m)
  const project = ([x, y, z]: number[]) => [x - 0.62 * z, 0.28 * x - y + 0.46 * z]
  const points = [...before, ...after].map(project)
  const range = (i: number) => [
    Math.min(...points.map((p) => p[i])),
    Math.max(...points.map((p) => p[i])),
  ]
  const [x0, x1] = range(0),
    [y0, y1] = range(1)
  const scale = Math.min(168 / (x1 - x0), 106 / (y1 - y0))
  const at = points.map(([x, y]) => [
    106 + scale * (x - (x0 + x1) / 2),
    68 + scale * (y - (y0 + y1) / 2),
  ])
  const colors = ['#73e4cc', '#f8b970', '#baabff']
  const lines: string[] = []
  for (const offset of [0, 8])
    for (let j = 0; j < 3; j++) {
      for (let i = 0; i < 8; i++) {
        if (i & (1 << j)) continue
        const [x, y] = at[offset + i],
          [u, v] = at[offset + i + (1 << j)]
        const stroke = offset ? colors[j] : '#8095ac'
        const hot = offset && j === focus % 3
        lines.push(
          `<line x1="${x}" y1="${y}" x2="${u}" y2="${v}" stroke="${stroke}" stroke-width="${hot ? 2.5 : 1.3}" opacity="${hot ? 1 : 0.65}" ${offset ? '' : 'stroke-dasharray="3 3"'}/>`,
        )
      }
    }
  const legend = colors
    .map(
      (color, j) =>
        `<text x="228" y="${32 + j * 23}" fill="${color}">${'xyz'[j]} → (${[m[j], m[j + 3], m[j + 6]].map((v) => +v.toPrecision(3)).join(', ')})</text>`,
    )
    .join('')
  return `<svg viewBox="0 0 420 136" role="img" aria-label="Unit cube and transformed basis vectors" font-size="12" font-family="monospace">${lines.join('')}${legend}<text x="228" y="110" fill="#a6bcd3">┄┄ input · auto fit</text></svg>`
}
