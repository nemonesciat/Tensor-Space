import { names } from '../geometry/atlas.ts'
import { itinerary, type Placement } from '../geometry/network-atlas.ts'
import type { Diagram, Comparison } from '../geometry/diagram-environment.ts'
import type { UV } from '../tensorscript/fields/paths.ts'
import { paintScale, edges, type Edge } from '../tensorscript/fields/atlas.ts'
import { basis, evaluateShape } from '../tensorscript/fields/sculpt.ts'

function grid(p: Placement, i: number) {
  const n = p.atlas.tiles.length,
    cols = Math.min(3, n),
    rows = Math.ceil(n / 3)
  const width = 600 / cols,
    height = 456 / rows
  return {
    x: 300 + width * ((i % cols) - (Math.min(cols, n - 3 * Math.floor(i / 3)) - 1) / 2),
    y: 228 + height * (Math.floor(i / 3) - (rows - 1) / 2),
    r: Math.min(width, height) / 2 - 28,
  }
}
export function atlasXY(p: Placement, i: number, [u, v]: UV): UV {
  const { x, y, r } = grid(p, i)
  return [x + r * u, y - r * v]
}
export function atlasHit(p: Placement, [a, b]: UV) {
  for (let i = 0; i < p.atlas.tiles.length; i++) {
    const { x, y, r } = grid(p, i),
      u = (a - x) / r,
      v = (y - b) / r
    if (Math.max(Math.abs(u), Math.abs(v)) <= 1) return { tile: i, uv: [u, v] as UV }
  }
}
export function atlasDraw(
  ctx: CanvasRenderingContext2D,
  s: Diagram,
  c: Comparison,
  side: 'left' | 'right',
  wire: string,
) {
  const p = s.map!,
    a = p.atlas,
    flat = s[side] === 8
  function line([x, y]: UV, [u, v]: UV, color: string, width = 1) {
    ctx.strokeStyle = color
    ctx.lineWidth = width
    ctx.beginPath()
    ctx.moveTo(x, y)
    ctx.lineTo(u, v)
    ctx.stroke()
  }
  function dot([x, y]: UV, r: number, color: string) {
    ctx.fillStyle = color
    ctx.beginPath()
    ctx.arc(x, y, r, 0, 2 * Math.PI)
    ctx.fill()
  }
  function label([x, y]: UV, text: string, color: string, size = 12) {
    ctx.font = 'bold ' + size + 'px monospace'
    ctx.textAlign = 'center'
    ctx.lineWidth = 4
    ctx.strokeStyle = '#071525'
    ctx.strokeText(text, x, y)
    ctx.fillStyle = color
    ctx.fillText(text, x, y)
  }
  const gold = '#ffce6d',
    mint = '#72eddf'
  a.tiles.forEach((marks, i) => {
    const { x, y, r } = grid(p, i),
      id = names[i],
      h = a.shapes?.[id]
    ctx.fillStyle = '#11283d'
    ctx.fillRect(x - r, y - r, 2 * r, 2 * r)
    if (!flat && (h || marks.length)) {
      const m = 32,
        w = (2 * r) / m
      for (let l = 0; l < m; l++)
        for (let k = 0; k < m; k++) {
          const u = ((k + 0.5) * 2) / m - 1,
            v = 1 - ((l + 0.5) * 2) / m
          const z = h
            ? Math.log(evaluateShape(h, basis(u), basis(v)).w)
            : Math.log(paintScale([u, v], marks))
          ctx.globalAlpha = 0.86 * Math.tanh(3 * Math.abs(z))
          ctx.fillStyle = z >= 0 ? '#22d6bf' : '#ff8448'
          ctx.fillRect(x - r + k * w, y - r + l * w, w + 0.5, w + 0.5)
        }
      ctx.globalAlpha = 1
    }
    for (let k = -4; k <= 4; k++) {
      line([x - r, y + (r * k) / 4], [x + r, y + (r * k) / 4], '#98bddd36')
      line([x + (r * k) / 4, y - r], [x + (r * k) / 4, y + r], '#98bddd36')
    }
    const edgePoint = (e: Edge, t: number, d: number): UV => [
      x + (e === 'E' ? d : e === 'W' ? -d : r * t),
      y - (e === 'N' ? d : e === 'S' ? -d : r * t),
    ]
    for (const e of edges) {
      const key = id + e,
        j = a.joins.findIndex((l) => l.a === key || l.b === key),
        link = a.joins[j]
      const color = link ? gold : '#80a3bb'
      line(edgePoint(e, -1, r), edgePoint(e, 1, r), color, link ? 2.5 : 1)
      label(edgePoint(e, 0, r + 13), e + (link ? String(j + 1) : ''), color, 11)
      if (link) dot(edgePoint(e, link.b === key ? link.sign : 1, r), 3, gold)
    }
    label([x - r + 6, y - r - 7], id, mint, 16)
  })
  for (const e of [...c.links].sort((a, b) => Number(a.id === wire) - Number(b.id === wire))) {
    const on = e.id === wire,
      color = on ? gold : e.to === s.focus ? mint : '#96bde2'
    let start = atlasXY(p, p.tiles[e.from], s.points[e.from])
    function segment(end: UV) {
      const [x, y] = start,
        [u, v] = end,
        d = Math.atan2(v - y, u - x)
      if (c.nodes[e.from].kind === 'scalar') ctx.setLineDash([4, 4])
      line(start, end, color, on ? 3 : 1.6)
      ctx.setLineDash([])
      if (Math.hypot(u - x, v - y) > 18)
        for (const t of [-0.55, 0.55]) {
          const m: UV = [(x + u) / 2, (y + v) / 2]
          line(m, [m[0] - 7 * Math.cos(d + t), m[1] - 7 * Math.sin(d + t)], color, 2)
        }
      start = end
    }
    if (s.bends[e.id]) {
      segment(atlasXY(p, p.tiles[e.from], s.bends[e.id]))
      dot(start, 5, gold)
    }
    for (const hop of itinerary(p, e)) {
      segment(atlasXY(p, hop.from, hop.out))
      dot(start, on ? 6 : 4, color)
      start = atlasXY(p, hop.to, hop.into)
      dot(start, on ? 6 : 4, color)
    }
    segment(atlasXY(p, p.tiles[e.to], s.points[e.to]))
  }
  c.nodes.forEach((n, i) => {
    const pos = atlasXY(p, p.tiles[i], s.points[i]),
      [x, y] = pos,
      value = c[side].values[i],
      d = value.data
    const color = i === s.focus ? gold : n.kind === 'scalar' ? '#e2a4ff' : mint
    dot(pos, 10, color)
    dot(pos, 8, '#0c192c')
    if (n.kind === 'vector' || n.kind === 'covector') {
      const k = 21 / Math.max(1e-8, Math.hypot(...d)),
        tip: UV = [x + k * d[0], y - k * d[1]]
      line(pos, tip, color, 2.5)
      dot(tip, 3, color)
    } else label([x, y + 4], value.slots.length ? 'T' + value.slots.length : 's', color, 10)
    label([Math.max(36, Math.min(564, x)), y + 22], n.name.slice(0, 10), color)
  })
  label(
    [300, 473],
    flat
      ? 'Flat control · same seams and paths'
      : 'Teal stretches · orange shrinks · gold pairs edges',
    mint,
  )
}
