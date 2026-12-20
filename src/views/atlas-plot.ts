import { surfaceSample } from '../tensorscript/fields/sculpt.ts'
import { carried, names, type Atlas, type AtlasStudy } from '../geometry/atlas.ts'
import { edges, paintScale, type Edge } from '../tensorscript/fields/atlas.ts'
import { product2 } from '../tensorscript/fields/holonomy.ts'
import type { UV } from '../tensorscript/fields/paths.ts'
const colors = ['#55e8d0', '#efa5ff', '#ffb362', '#6bb9ff', '#fc8b93', '#d0ed8d']
export const height = (n: number) => 310 * Math.ceil(n / 3)
export function center(i: number, n: number): UV {
  return [
    420 + 280 * ((i % 3) - (Math.min(3, n - 3 * Math.floor(i / 3)) - 1) / 2),
    155 + 310 * Math.floor(i / 3),
  ]
}
export function hit(n: number, x: number, y: number) {
  for (let i = 0; i < n; i++) {
    const [a, b] = center(i, n),
      u = (x - a) / 106,
      v = (b - y) / 106,
      r = Math.max(Math.abs(u), Math.abs(v))
    if (r > 1.22) continue
    const e: Edge = Math.abs(u) > Math.abs(v) ? (u > 0 ? 'E' : 'W') : v > 0 ? 'N' : 'S'
    return {
      tile: i,
      uv: [u, v] as UV,
      key: r >= 0.96 ? names[i] + e : '',
      t: Math.max(-0.94, Math.min(0.94, Math.abs(u) > Math.abs(v) ? v : u)),
    }
  }
}
type View = { xy: (p: UV) => UV; k: number; tile: number }
function card(tile: number, n: number): View {
  const [x, y] = center(tile, n)
  return { tile, k: 106, xy: ([u, v]) => [x + 106 * u, y - 106 * v] }
}
const apply = ([a, b, c, d]: number[], [u, v]: UV): UV => [a * u + b * v, c * u + d * v]
// Unfold using only the inverse edge identifications. Do not cancel metric transport.
export function unfold(study: AtlasStudy): View[] {
  let basis = [1, 0, 0, 1],
    origin: UV = [0, 0]
  const layouts = study.runs.map((run, i) => {
    if (i) {
      const [a, b, c, d] = study.get('J' + i).data
      const prev = apply(basis, study.runs[i - 1].points.at(-1)!)
      basis = product2(basis, [a, c, b, d])
      const next = apply(basis, run.points[0])
      origin = [origin[0] + prev[0] - next[0], origin[1] + prev[1] - next[1]]
    }
    return { basis, origin, tile: run.tile }
  })
  const range = (j: number) => {
    const v = layouts.map((m) => m.origin[j])
    return [Math.min(...v), Math.max(...v)]
  }
  const [x, X] = range(0),
    [y, Y] = range(1),
    k = Math.min(780 / (2 + X - x), 234 / (2 + Y - y))
  return layouts.map(({ basis, origin, tile }) => ({
    tile,
    k,
    xy: (p: UV): UV => {
      const [u, v] = apply(basis, p)
      return [420 + k * (origin[0] + u - (x + X) / 2), 140 - k * (origin[1] + v - (y + Y) / 2)]
    },
  }))
}
function pen(canvas: HTMLCanvasElement) {
  const c = canvas.getContext('2d')!
  c.setTransform(2, 0, 0, 2, 0, 0)
  function line(p: UV[], color: string, w: number) {
    c.beginPath()
    p.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)))
    c.lineWidth = w
    c.strokeStyle = color
    c.stroke()
  }
  function dot([x, y]: UV, r: number, color: string) {
    c.fillStyle = color
    c.beginPath()
    c.arc(x, y, r, 0, Math.PI * 2)
    c.fill()
  }
  function text(p: UV, msg: string, color: string) {
    c.fillStyle = color
    c.font = 'bold 15px monospace'
    c.textAlign = 'center'
    c.fillText(msg, p[0], p[1] + 5)
  }
  return { c, line, dot, text }
}
export function backdrop(
  canvas: HTMLCanvasElement,
  s: Atlas,
  study: AtlasStudy,
  flat: boolean,
  pending: string,
) {
  const n = s.tiles.length,
    h = flat ? 280 : height(n)
  canvas.width = 1680
  canvas.height = h * 2
  const { c, line, dot, text } = pen(canvas)
  c.fillStyle = '#081522'
  c.fillRect(0, 0, 840, h)
  const views = flat ? unfold(study) : s.tiles.map((_, i) => card(i, n))
  for (const { tile, xy, k } of views) {
    const count = 48
    for (let a = 0; a < count; a++)
      for (let b = 0; b < count; b++) {
        const u = (2 * (a + 0.5)) / count - 1,
          v = (2 * (b + 0.5)) / count - 1
        const net = s.shapes?.[names[tile]],
          z = net
            ? Math.log(surfaceSample(net, [u, v]).w) / 2
            : Math.log(paintScale([u, v], s.tiles[tile]))
        const [x, y] = xy([u, v]),
          r = k / count + 0.35
        c.fillStyle =
          'hsl(' + (z > 0 ? 170 : 18) + ' 74% ' + (12 + 42 * Math.min(1, Math.abs(z) * 2.3)) + '%)'
        if (Math.abs(z) < 0.006) c.fillStyle = '#13273c'
        c.fillRect(x - r, y - r, 2 * r, 2 * r)
      }
    for (let j = -5; j <= 5; j++) {
      const t = j / 5,
        color = j ? '#99ddef35' : '#b6dfed80'
      line([xy([-1, t]), xy([1, t])], color, 1)
      line([xy([t, -1]), xy([t, 1])], color, 1)
    }
    if (flat) continue
    text(
      xy([0, 1.34]),
      'PATCH ' +
        names[tile] +
        '  ·  ' +
        (s.shapes?.[names[tile]] ? '3D' : s.tiles[tile].length + '/5'),
      '#bfd8eb',
    )
    for (const e of edges) {
      const key = names[tile] + e,
        j = s.joins.findIndex((l) => l.a === key || l.b === key),
        join = s.joins[j]
      const tint = key === pending ? 'white' : j < 0 ? '#5b7996' : colors[j % colors.length]
      const edge = (t: number, r = 1) =>
        xy(e === 'E' ? [r, t] : e === 'W' ? [-r, t] : e === 'N' ? [t, r] : [t, -r])
      line([edge(-1), edge(1)], tint, j < 0 ? 2 : 4)
      const tag = edge(0, 1.115)
      text(tag, j < 0 ? e : String(j + 1) + (join.sign < 0 ? '−' : '+'), tint)
      if (join) dot(edge(join.b === key ? join.sign * 0.76 : 0.76), 5, tint)
    }
  }
  study.runs.forEach((run, i) => {
    const { xy } = views[flat ? i : run.tile]
    line(run.points.map(xy), '#ffd375', 3)
    const p = xy(s.route[i].via)
    dot(p, 10, '#ffce70')
    text(p, String(i + 1), '#17283a')
    if (i) dot(xy(run.points[0]), 5, '#ffffff')
  })
  return views
}
export function overlay(
  canvas: HTMLCanvasElement,
  bg: HTMLCanvasElement,
  views: View[],
  flat: boolean,
  m: ReturnType<typeof carried>,
) {
  if (canvas.height !== bg.height || canvas.width !== bg.width) {
    canvas.width = bg.width
    canvas.height = bg.height
  }
  const { c, line, dot } = pen(canvas)
  c.drawImage(bg, 0, 0, 840, canvas.height / 2)
  const { xy, k } = views[flat ? m.i : m.tile],
    p = xy(m.point)
  const { x, a, T } = m
  const offset = (u: number, v: number) => xy([m.point[0] + u, m.point[1] + v])
  function arrow(u: number, v: number, color: string) {
    const r = Math.min(0.39, 52 / (k * Math.hypot(u, v)))
    if (Math.hypot(u, v) < 1e-8) return
    const q = offset(r * u, r * v),
      theta = Math.atan2(q[1] - p[1], q[0] - p[0])
    const tip = (t: number): UV => [q[0] - 8 * Math.cos(theta + t), q[1] - 8 * Math.sin(theta + t)]
    line([p, q], color, 3)
    line([tip(0.5), q, tip(-0.5)], color, 3)
  }
  const d = Math.hypot(...a)
  if (d > 1e-9)
    for (let j = -2; j <= 2; j++) {
      const v = (f: number) =>
        offset((j * 0.06 * a[0] - f * a[1]) / d, (j * 0.06 * a[1] + f * a[0]) / d)
      line([v(-0.14), v(0.14)], '#e6acff', 1.7)
    }
  arrow(T[0] * x[0] + T[1] * x[1], T[2] * x[0] + T[3] * x[1], '#ff8966')
  arrow(x[0], x[1], '#61edff')
  dot(p, 5, 'white')
}
