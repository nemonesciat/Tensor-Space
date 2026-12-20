import { surface, tau, type Loop, type LoopStudy, moving } from '../geometry/loops.ts'
type P = number[]
export function drawLoop(canvas: HTMLCanvasElement, s: Loop, r: LoopStudy) {
  const c = canvas.getContext('2d')!,
    frame = moving(s, r),
    m = s.model,
    v = m < 2 ? 0 : (s.latitude * Math.PI) / 180
  const ca = Math.cos(s.yaw),
    sa = Math.sin(s.yaw),
    ct = Math.cos(s.tilt),
    st = Math.sin(s.tilt)
  const scale = (m === 3 ? 170 : m === 2 ? 200 : 209) * s.zoom
  function view([x, y, z]: P) {
    const b = sa * x + ca * y
    return [370 + scale * (ca * x - sa * y), 258 - scale * (st * b + ct * z), b * ct - z * st]
  }
  const pt = (u: number, t: number) => view(surface(m, u, t).p)
  function line(ps: P[], color: string, w = 1, fill = false) {
    c.beginPath()
    ps.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)))
    if (fill) {
      c.closePath()
      c.fillStyle = color
      c.fill()
    } else {
      c.lineWidth = w
      c.strokeStyle = color
      c.stroke()
    }
  }
  function arrow(a: P, b: P, color: string, w = 3) {
    if (Math.hypot(a[0] - b[0], a[1] - b[1]) < 2) return
    line([a, b], color, w)
    const t = Math.atan2(b[1] - a[1], b[0] - a[0])
    line(
      [
        b,
        ...[-0.44, 0.44].map((k) => [
          b[0] - 3.6 * w * Math.cos(t + k),
          b[1] - 3.6 * w * Math.sin(t + k),
        ]),
      ],
      color,
      1,
      true,
    )
  }
  c.setTransform(2, 0, 0, 2, 0, 0)
  c.clearRect(0, 0, 740, 518)
  const n = 80,
    k = m < 2 ? 12 : 28,
    half = [0.38, 0.42, Math.PI / 2, Math.PI][m]
  const grid = Array.from({ length: n + 1 }, (_, i) =>
    Array.from({ length: k + 1 }, (_, j) => pt((tau * i) / n, half * ((2 * j) / k - 1))),
  )
  const faces = []
  for (let i = 0; i < n; i++)
    for (let j = 0; j < k; j++) {
      const p = [grid[i][j], grid[i + 1][j], grid[i + 1][j + 1], grid[i][j + 1]]
      const z = p.reduce((a, q) => a + q[2], 0) / 4
      const shade = 26 - 9 * z + 6 * Math.cos((i * tau) / n + (2 * j) / k)
      faces.push({ p, z, shade, j })
    }
  for (const { p, shade, j } of faces.sort((a, b) => b.z - a.z)) {
    line(p, 'hsl(' + (205 - (32 * j) / k) + ' 59% ' + shade + '%)', 1, true)
    line([...p, p[0]], '#8ae2ef45', 0.7)
  }
  // The marked route and traveling glyphs are overlays, visible on the far side.
  const route = Array.from({ length: 181 }, (_, i) => pt((tau * i) / 180, v))
  line(route, '#06132999', 6)
  line(route, '#f8c565', 2.6)
  for (const i of [21, 66, 111, 156]) arrow(route[i], route[i + 2], '#ffdf99')
  if (m < 2) line(grid[0], '#fff0bf', 3)
  const { p, du, dv } = surface(m, frame.angle, v),
    origin = view(p)
  const tangent = (a: number, b: number) => du.map((x, i) => a * x + b * dv[i])
  const norm = (a: number, b: number) => Math.hypot(...tangent(a, b))
  const length = 0.49 / Math.max(1, norm(s.x[0], s.x[1]), norm(frame.v[0], frame.v[1]))
  const end = (a: number, b: number, f: number) => view(tangent(a, b).map((d, i) => p[i] + d * f))
  const basis = surface(m, 0, v)
  const start = view(basis.p)
  arrow(
    start,
    view(basis.p.map((q, i) => q + length * (s.x[0] * basis.du[i] + s.x[1] * basis.dv[i]))),
    '#e4afff',
    3,
  )
  const [a, b, d, e] = frame.T
  const gain =
    0.23 / Math.max(0.01, Math.hypot(...s.T) * Math.max(1, Math.hypot(...du) / Math.hypot(...dv)))
  const ellipse = Array.from({ length: 65 }, (_, i) => {
    const x = Math.cos((tau * i) / 64) / Math.hypot(...du),
      y = Math.sin((tau * i) / 64) / Math.hypot(...dv)
    return end(a * x + b * y, d * x + e * y, gain)
  })
  line(ellipse, '#ff9976', 2.3)
  arrow(origin, end(frame.v[0], frame.v[1], length), '#65fff2', 4)
  c.beginPath()
  c.arc(origin[0], origin[1], 5, 0, tau)
  c.fillStyle = '#fff'
  c.fill()
  c.font = '600 15px monospace'
  for (const [i, t] of [
    'Start vector',
    'Transported vector',
    'Tensor ellipse',
    'Route',
  ].entries()) {
    c.fillStyle = ['#e4afff', '#65fff2', '#ff9976', '#f8c565'][i]
    c.fillText(t, [16, 190, 430, 640][i], 24)
  }
  c.fillStyle = '#b4d5ee'
  c.fillText(
    'u = ' + (frame.angle / Math.PI).toFixed(2) + 'π    ·    laps completed  ' + frame.lap,
    18,
    500,
  )
}
