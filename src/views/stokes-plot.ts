import { lift, type Point } from '../tensorscript/fields/stokes.ts'
import type { Experiment, study } from '../geometry/stokes.ts'
type Chart = ReturnType<typeof study>
const gold = '#ffcf78',
  ice = '#b6ddff'
const flat = ([x, y]: Point): Point => [230 + x * 98, 210 - y * 98]
export function locate(e: MouseEvent): Point {
  const r = (e.currentTarget as HTMLCanvasElement).getBoundingClientRect()
  const clamp = (v: number) => Math.max(-1.9, Math.min(1.9, +v.toFixed(2)))
  return [
    clamp((((e.clientX - r.left) * 460) / r.width - 230) / 98),
    clamp((210 - ((e.clientY - r.top) * 420) / r.height) / 98),
  ]
}
function brush(canvas: HTMLCanvasElement) {
  const c = canvas.getContext('2d')!
  c.setTransform(2, 0, 0, 2, 0, 0)
  c.fillStyle = '#091523'
  c.fillRect(0, 0, 460, 420)
  function path(pts: Point[], color: string, width = 1, fill = '') {
    c.beginPath()
    pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)))
    if (fill) {
      c.closePath()
      c.fillStyle = fill
      c.fill()
    }
    c.strokeStyle = color
    c.lineWidth = width
    c.stroke()
  }
  function arrow(a: Point, b: Point, color: string, r = 5) {
    const angle = Math.atan2(b[1] - a[1], b[0] - a[0])
    if (Math.hypot(b[1] - a[1], b[0] - a[0]) < 1) return
    const tip = (d: number): Point => [
      b[0] - r * Math.cos(angle + d),
      b[1] - r * Math.sin(angle + d),
    ]
    path([a, b], color, 1.4)
    path([tip(0.48), b, tip(-0.48)], color, 1.5)
  }
  function dot(p: Point, r: number, color: string) {
    c.beginPath()
    c.arc(...p, r, 0, 2 * Math.PI)
    c.fillStyle = color
    c.fill()
  }
  function label(p: Point, s: string, color = ice) {
    c.fillStyle = color
    c.font = '12px Consolas,monospace'
    c.fillText(s, ...p)
  }
  return { path, dot, arrow, label, c }
}
function blend(a: Point, b: Point, t: number): Point {
  return [a[0] * (1 - t) + b[0] * t, a[1] * (1 - t) + b[1] * t]
}
const tint = (v: number, a: number) =>
  'rgba(' + (v < 0 ? '245,119,65' : '36,214,192') + ',' + a + ')'
export function drawPatch(
  canvas: HTMLCanvasElement,
  s: Experiment,
  chart: Chart,
  orbit: boolean,
  focus: number,
  seams: boolean,
) {
  const { c, path, arrow, label, dot } = brush(canvas)
  const vs = s.vertices,
    co = Math.cos(s.yaw),
    si = Math.sin(s.yaw),
    st = Math.sin(s.tilt),
    ct = Math.cos(s.tilt)
  const size =
    s.zoom *
    Math.min(
      106,
      172 / Math.max(1, ...vs.map((p) => Math.hypot(...p))),
      170 /
        Math.max(1, ...vs.map((p) => Math.hypot(...p) * st + Math.abs(lift(p, s.bend)[2]) * ct)),
    )
  const project = (p: Point): Point => {
    if (!orbit) return flat(p)
    const [x, y, z] = lift(p, s.bend)
    return [
      230 + size * (co * x - si * y),
      210 - size * ((si * x + co * y) * st + ct * z) + size * ct * s.bend * 0.85,
    ]
  }
  if (!orbit) {
    for (let j = -4; j <= 4; j++)
      for (const d of [0, 1]) {
        const end = (x: number): Point => flat(d ? [j / 2, x] : [x, j / 2])
        path([end(-2), end(2)], j ? '#203245' : '#506079')
      }
    label([433, 206], 'x')
    label([236, 17], 'y')
  } else {
    const o: Point = [53, 363]
    for (const [x, y, t] of [
      [co, -si * st, 'x'],
      [-si, -co * st, 'y'],
      [0, -ct, 'z'],
    ] as const) {
      const q: Point = [o[0] + 32 * x, o[1] + 32 * y]
      arrow(o, q, ice)
      label([o[0] + 43 * x - 4, o[1] + 43 * y + 4], t)
    }
  }
  const tiles: { pts: Point[]; v: number; depth: number }[] = []
  let peak = 0
  const n = Math.min(12, Math.max(4, s.steps))
  vs.forEach((a, i) => {
    const b = vs[(i + 1) % vs.length]
    const at = (u: number, v: number): Point => [
      (a[0] * u + b[0] * v) / n,
      (a[1] * u + b[1] * v) / n,
    ]
    function tri(p: Point, q: Point, r: Point) {
      const m = blend(blend(p, q, 0.5), r, 1 / 3)
      const v = chart.sample(m)[2] * Math.sign(a[0] * b[1] - a[1] * b[0])
      peak = Math.max(peak, Math.abs(v))
      tiles.push({
        pts: [p, q, r].map(project),
        v,
        depth: (si * m[0] + co * m[1]) * ct - lift(m, s.bend)[2] * st,
      })
    }
    for (let j = 0; j < n; j++)
      for (let k = 0; k < n - j; k++) {
        const p = at(j + 1, k),
          q = at(j, k + 1)
        tri(at(j, k), p, q)
        if (j + k < n - 1) tri(p, at(j + 1, k + 1), q)
      }
  })
  for (const tile of tiles.sort((a, b) => b.depth - a.depth)) {
    const { pts, v } = tile
    path(pts, '#a8dbff20', 0.7, v ? tint(v, 0.09 + (0.62 * Math.abs(v)) / peak) : '#738ca433')
  }
  if (!orbit) {
    for (let j = -6; j <= 6; j++)
      for (let k = -6; k <= 6; k++) {
        const p: Point = [j * 0.3, k * 0.3],
          q = flat(p),
          [a, b] = chart.sample(p),
          r = 11 / (1 + Math.hypot(a, b))
        arrow(
          [q[0] - (a * r) / 2, q[1] + (b * r) / 2],
          [q[0] + (a * r) / 2, q[1] - (b * r) / 2],
          '#d8f6ffb5',
          3,
        )
      }
  }
  const edge = (a: Point, b: Point, color: string, w: number) => {
    const pts = Array.from({ length: 21 }, (_, k) => project(blend(a, b, k / 20)))
    path(pts, color, w)
    arrow(pts[9], pts[11], color, 8)
  }
  vs.forEach((a, i) => {
    if (seams) {
      const selected = focus === i || (focus + 1) % vs.length === i
      edge([0, 0], a, selected ? '#ceb7ff' : '#b0c1ff80', selected ? 2 : 1)
      arrow(project(blend([0, 0], a, 0.78)), project(blend([0, 0], a, 0.66)), '#e5ccff', 6)
    }
    const active = focus === i,
      b = vs[(i + 1) % vs.length]
    edge(a, b, active ? '#fff' : gold, active ? 4 : 2)
    if (!orbit || active) {
      dot(project(a), 7, '#081627')
      dot(project(a), active ? 6 : 4, active ? '#fff' : gold)
    }
    if (active) label(project(blend(a, b, 0.5)).map((x) => x + 10) as Point, 'E' + (i + 1), '#fff')
  })
  if (orbit) {
    c.fillStyle = '#b4c9de'
    c.font = '12px system-ui'
    c.fillText('Orbit · wheel zoom', 320, 400)
  }
}
