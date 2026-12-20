import { sample, at, type Study, type PathState, type UV } from '../geometry/paths.ts'
// Orthographic view with a small tilt, or direct chart coordinates.
export function project(s: PathState, [u, v]: UV): UV {
  const [x, y, z] =
    s.flat || s.model === 2
      ? [u, v, 0]
      : s.model === 0
        ? [Math.cos(v) * Math.sin(u), Math.sin(v), Math.cos(v) * Math.cos(u) - 1]
        : [u, v, u * v]
  return [380 + 205 * x, 266 - 205 * (s.flat ? y : 0.98 * y + 0.199 * z)]
}
export function pick(s: PathState, [x, y]: UV): UV {
  const clamp = (z: number) => Math.max(-1, Math.min(1, z))
  let u = 0,
    v = 0
  for (let k = 0; k < 14; k++) {
    const [a, b] = project(s, [u, v]),
      [c, d] = project(s, [u + 0.0001, v]),
      [e, f] = project(s, [u, v + 0.0001])
    const det = (c - a) * (f - b) - (e - a) * (d - b)
    u = clamp(u + (0.0001 * ((x - a) * (f - b) - (y - b) * (e - a))) / det)
    v = clamp(v + (0.0001 * ((y - b) * (c - a) - (x - a) * (d - b))) / det)
  }
  return [u, v]
}
export function drawPath(canvas: HTMLCanvasElement, s: PathState, study: Study, draft?: UV[]) {
  const c = canvas.getContext('2d')!
  c.setTransform(2, 0, 0, 2, 0, 0)
  c.fillStyle = '#071321'
  c.fillRect(0, 0, 760, 540)
  const view = (p: UV) => project(s, p)
  function line(p: UV[], color: string, w = 1, fill = '') {
    c.beginPath()
    p.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)))
    if (fill) {
      c.fillStyle = fill
      c.fill()
    }
    c.lineWidth = w
    c.strokeStyle = color
    c.stroke()
  }
  function dot([x, y]: UV, r: number, color: string) {
    c.beginPath()
    c.arc(x, y, r, 0, 2 * Math.PI)
    c.fillStyle = color
    c.fill()
  }
  for (let i = -12; i < 12; i++)
    for (let j = -12; j < 12; j++) {
      const uv = (a: number, b: number) => view([(i + a) / 12, (j + b) / 12])
      line(
        [uv(0, 0), uv(1, 0), uv(1, 1), uv(0, 1), uv(0, 0)],
        '#65c7d740',
        0.8,
        'hsl(198 59% ' + (24 - 0.063 * (i * i + (j - 4) ** 2)) + '%)',
      )
    }
  const route = (p: UV[], color: string, w: number) =>
    line(
      Array.from({ length: 145 }, (_, i) => view(sample(p, i / 144))),
      color,
      w,
    )
  if (s.pin.length) route(s.pin, '#e3a1fc', 3)
  if (!draft) for (const row of study.rows.slice(1)) route(row.points, '#70efd4', 1.6)
  const p = draft ?? s.points
  route(p, '#ffc568', 3)
  p.forEach((v, i) => {
    if (i % 3) line([view(v), view(p[i % 3 === 1 ? i - 1 : i + 1])], '#c1d6eb99')
    dot(view(v), i % 3 ? 4 : 6, i % 3 ? '#9bb7d1' : '#ffc568')
  })
  c.font = '14px monospace'
  function label(str: string, x: number, y: number, color: string) {
    c.fillStyle = color
    c.fillText(str, x, y)
  }
  label('u →   v ↑', 20, 28, '#bdd2e4')
  label('x', 20, 466, '#58f1ff')
  label('T(x)', 20, 488, '#ff896c')
  label('α levels', 20, 510, '#d9a6ff')
  if (draft) return
  function arrow(p: UV, v: number[], color: string, length: number) {
    const [x, y] = view(p),
      [a, b] = view([p[0] + v[0] * 0.0001, p[1] + v[1] * 0.0001])
    const n = Math.hypot(a - x, b - y)
    if (n < 1e-12) return
    const u = (a - x) / n,
      w = (b - y) / n,
      r = Math.min(n * 10000 * length, 95)
    const end: UV = [x + r * u, y + r * w]
    line([[x, y], end], color, 2.5)
    const tip = (z: number): UV => [end[0] - 8 * u + z * w, end[1] - 8 * w - z * u]
    line([tip(4), end, tip(-4)], color, 2, color)
  }
  for (let i = 0; i < 12 * s.phase; i++) {
    const m = at(study, i / 12)
    arrow(m.point, m.x, '#74edff66', 0.18)
  }
  if (study.compare) arrow(s.points.at(-1)!, study.get('other').data, '#e3a1fc', 0.32)
  const { point, x, a, T, data } = at(study, s.phase)
  const norm = Math.hypot(...a)
  if (norm > 1e-8)
    for (let k = -2; k <= 2; k++) {
      const edge = (f: number): UV =>
        view([
          point[0] + (k * 0.04 * a[0] - f * a[1]) / norm,
          point[1] + (k * 0.04 * a[1] + f * a[0]) / norm,
        ])
      line([edge(-0.1), edge(0.1)], '#d9a6ff', 1.4)
    }
  arrow(point, [data[0], data[2]], '#fff9', 0.14)
  arrow(point, [data[1], data[3]], '#fff9', 0.14)
  arrow(point, [T[0] * x[0] + T[1] * x[1], T[2] * x[0] + T[3] * x[1]], '#ff896c', 0.32)
  arrow(point, x, '#58f1ff', 0.32)
  dot(view(point), 5, 'white')
}
