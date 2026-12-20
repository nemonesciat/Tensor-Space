import type { Diagram, Comparison } from '../geometry/diagram-environment.ts'
import type { UV } from '../tensorscript/fields/paths.ts'
import { basis, evaluateShape } from '../tensorscript/fields/sculpt.ts'

const scale = [188, 150, 205, 188, 188]
export function projectNode(id: number, [u, v]: UV): UV {
  let x = u,
    y = v
  if (id === 1 || id === 2) {
    const C = id === 1 ? Math.cos : Math.cosh,
      S = id === 1 ? Math.sin : Math.sinh
    const k = 2 / (1 + C(v) * C(u))
    x = k * S(u) * C(v)
    y = k * S(v)
  }
  return [300 + scale[id] * x, 248 - scale[id] * y]
}
export function unprojectNode(id: number, [a, b]: UV): UV {
  const x = (a - 300) / scale[id],
    y = (248 - b) / scale[id],
    d = (x * x + y * y) / 4
  const clamp = (z: number) => Math.max(-1, Math.min(1, z))
  if (id === 1) return [clamp(Math.atan2(x, 1 - d)), clamp(Math.asin(clamp(y / (1 + d))))]
  if (id === 2)
    return [clamp(Math.atanh(clamp(x / (1 + d)))), clamp(Math.asinh(y / Math.max(0.0001, 1 - d)))]
  return [clamp(x), clamp(y)]
}
export function drawDiagram(
  canvas: HTMLCanvasElement,
  s: Diagram,
  c: Comparison,
  side: 'left' | 'right',
  wire: string,
) {
  const ctx = canvas.getContext('2d')!,
    { id, values } = c[side],
    at = (p: UV) => projectNode(id, p)
  ctx.setTransform(2, 0, 0, 2, 0, 0)
  ctx.fillStyle = '#081423'
  ctx.fillRect(0, 0, 600, 496)
  function line(coords: UV[], color: string, width: number) {
    ctx.strokeStyle = color
    ctx.lineWidth = width
    ctx.beginPath()
    coords.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)))
    ctx.stroke()
  }
  function disc([x, y]: UV, r: number, fill: string, edge: string) {
    ctx.beginPath()
    ctx.arc(x, y, r, 0, 2 * Math.PI)
    ctx.fillStyle = fill
    ctx.fill()
    ctx.lineWidth = 2
    ctx.strokeStyle = edge
    ctx.stroke()
  }
  function arrow([x, y]: UV, t: number, color: string, len: number) {
    line(
      [
        [x - len * Math.cos(t - 0.5), y - len * Math.sin(t - 0.5)],
        [x, y],
        [x - len * Math.cos(t + 0.5), y - len * Math.sin(t + 0.5)],
      ],
      color,
      2.3,
    )
  }
  function label(x: number, y: number, str: string, color: string) {
    ctx.font = 'bold 14px monospace'
    ctx.textAlign = 'center'
    ctx.lineWidth = 5
    ctx.strokeStyle = '#081423'
    ctx.strokeText(str, x, y)
    ctx.fillStyle = color
    ctx.fillText(str, x, y)
  }
  if (id === 3) {
    const axis = Array.from({ length: 32 }, (_, i) => basis((i + 0.5) / 16 - 1))
    axis.forEach((v, j) =>
      axis.forEach((u, i) => {
        const m = evaluateShape(s.shape, u, v)
        ctx.fillStyle = m.K > 0 ? '#32e1cd' : '#ff8056'
        ctx.globalAlpha = 0.34 * Math.tanh(Math.abs(m.K) / 4)
        ctx.fillRect(112 + i * 11.75, 60 + (31 - j) * 11.75, 12, 12)
      }),
    )
    ctx.globalAlpha = 1
  }
  for (let j = -8; j <= 8; j++) {
    const coords = Array.from({ length: 49 }, (_, i) => i / 24 - 1),
      color = j ? '#36567480' : '#798da7a0'
    line(
      coords.map((t) => at([j / 8, t])),
      color,
      1,
    )
    line(
      coords.map((t) => at([t, j / 8])),
      color,
      1,
    )
  }
  for (const e of c.links) {
    const highlight = e.id === wire,
      bend = s.bends[e.id],
      points = [s.points[e.from], ...(bend ? [bend] : []), s.points[e.to]]
    const color = highlight ? '#ffcf76' : e.to === s.focus ? '#6ef5e1' : '#80accb'
    ctx.setLineDash(c.nodes[e.from].kind === 'scalar' ? [5, 5] : [])
    for (let i = 1; i < points.length; i++) {
      const a = points[i - 1],
        b = points[i]
      const curve = Array.from({ length: 33 }, (_, j) =>
        at([a[0] + ((b[0] - a[0]) * j) / 32, a[1] + ((b[1] - a[1]) * j) / 32]),
      )
      line(curve, color, highlight ? 3 : 1.7)
      ctx.setLineDash([])
      const [x, y] = curve[19],
        [u, v] = curve[17]
      arrow([x, y], Math.atan2(y - v, x - u), color, 8)
    }
    if (bend) disc(at(bend), 6, '#ffc867', '#18172c')
  }
  const draw = (i: number) => {
    const n = c.nodes[i],
      data = values[i].data,
      p = at(s.points[i]),
      [x, y] = p
    const color =
      i === s.focus
        ? '#ffd476'
        : n.kind === 'map'
          ? '#68ecd2'
          : n.kind === 'scalar'
            ? '#eea6ff'
            : '#7edcff'
    disc(p, 16, '#0c2036', color)
    if (n.kind === 'vector' || n.kind === 'covector') {
      const r = Math.hypot(...data)
      if (r > 1e-10) {
        const dx = data[0] / r,
          dy = -data[1] / r
        const end: UV = [x + 34 * dx, y + 34 * dy]
        line([p, end], color, 3)
        if (Math.hypot(dx, dy) > 0.1) arrow(end, Math.atan2(dy, dx), color, 8)
      } else disc(p, 3, color, color)
    } else if (n.kind === 'map') {
      const k = 13 / Math.max(1, ...data.map(Math.abs))
      line(
        Array.from({ length: 33 }, (_, j) => {
          const u = k * Math.cos((j * Math.PI) / 16),
            v = k * Math.sin((j * Math.PI) / 16)
          return [x + u * data[0] + v * data[1], y - u * data[3] - v * data[4]]
        }),
        color,
        2,
      )
    } else label(x, y, n.kind === 'scalar' ? 's' : 'T', color)
    label(Math.min(535, Math.max(65, x)), y + (y > 435 ? -26 : 33), n.name.slice(0, 14), color)
  }
  c.nodes.forEach((_, i) => {
    if (i !== s.focus) draw(i)
  })
  draw(s.focus)
  label(564, 478, 'u →', '#a1bbce')
  label(35, 26, 'v ↑', '#a1bbce')
}
