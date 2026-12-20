import { stripPoint, letters, type Assembly, type Study } from '../geometry/seams.ts'
type P = number[]
export function drawSeams(canvas: HTMLCanvasElement, s: Assembly, study: Study, edit: number) {
  const c = canvas.getContext('2d')!,
    n = s.patches.length,
    active = Math.min(n - 1, Math.floor(s.position))
  c.setTransform(2, 0, 0, 2, 0, 0)
  c.clearRect(0, 0, 900, 510)
  const ca = Math.cos(s.yaw),
    sa = Math.sin(s.yaw),
    ct = Math.cos(s.tilt),
    st = Math.sin(s.tilt)
  const at = (x: number, t: number) => stripPoint(s.patches, x, t)
  function rot([x, y, z]: P) {
    const r = sa * x + ca * y
    return [ca * x - sa * y, -r * st - z * ct, r * ct - z * st]
  }
  const grid = Array.from({ length: n * 16 + 1 }, (_, i) =>
    [-0.62, 0.62].map((t) => rot(at(i / 16, t).p)),
  ).flat()
  const bounds = [0, 1].map((i) => [
    Math.min(...grid.map((p) => p[i])),
    Math.max(...grid.map((p) => p[i])),
  ])
  const scale =
    s.zoom * Math.min(745 / (bounds[0][1] - bounds[0][0]), 270 / (bounds[1][1] - bounds[1][0]), 260)
  function screen(p: P) {
    const a = rot(p)
    return [
      450 + scale * (a[0] - (bounds[0][0] + bounds[0][1]) / 2),
      186 + scale * (a[1] - (bounds[1][0] + bounds[1][1]) / 2),
      a[2],
    ]
  }
  function pt(x: number, t: number) {
    return screen(at(x, t).p)
  }
  function line(ps: P[], color: string, width = 1, fill = false) {
    c.beginPath()
    ps.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)))
    if (fill) {
      c.closePath()
      c.fillStyle = color
      c.fill()
    } else {
      c.strokeStyle = color
      c.lineWidth = width
      c.stroke()
    }
  }
  function arrow(a: P, b: P, color: string, w = 2) {
    const angle = Math.atan2(b[1] - a[1], b[0] - a[0])
    if (Math.hypot(a[0] - b[0], a[1] - b[1]) < 2) return
    line([a, b], color, w)
    line(
      [
        b,
        ...[-0.46, 0.46].map((t) => [
          b[0] - w * 3 * Math.cos(angle + t),
          b[1] - w * 3 * Math.sin(angle + t),
        ]),
      ],
      color,
      1,
      true,
    )
  }
  function text(t: string, x: number, y: number, color: string, size = 14) {
    c.font = '600 ' + size + 'px monospace'
    c.fillStyle = color
    c.fillText(t, x, y)
  }
  const hues = [180, 219, 268, 159, 199]
  const faces = []
  for (let i = 0; i < n * 24; i++) {
    const x = i / 24,
      k = Math.floor(x)
    faces.push({
      k,
      z: pt(x + 1 / 48, 0)[2],
      ps: [pt(x, -0.62), pt(x + 1 / 24, -0.62), pt(x + 1 / 24, 0.62), pt(x, 0.62)],
    })
  }
  for (const { k, z, ps } of faces.sort((a, b) => b.z - a.z)) {
    const color =
      'hsl(' + hues[k] + ' 58% ' + ((k === active ? 32 : 21) + 4 * Math.cos(z * 2)) + '%)'
    line(ps, color, 1, true)
    line(ps, color, 1)
  }
  s.patches.forEach(({ k, b, o }, i) => {
    const color = i === active ? '#c2fbff90' : '#98cde568'
    for (let j = 0; j <= Math.round(k * 7); j++) {
      const x = i + j / Math.round(k * 7)
      line([pt(x, -0.62), pt(x, 0.62)], color)
    }
    for (let j = -18; j <= 18; j++) {
      const ps = []
      for (let l = 0; l <= 48; l++) {
        const x = l / 48,
          t = o * (j * 0.16 - b * x)
        if (Math.abs(t) <= 0.62) ps.push(pt(i + x, t))
      }
      if (ps.length > 1) line(ps, color)
    }
    for (const t of [-0.62, 0.62])
      line(
        Array.from({ length: 25 }, (_, l) => pt(i + l / 24, t)),
        '#b8ebffbb',
        1.4,
      )
    if (i) {
      line([pt(i, -0.62), pt(i, 0.62)], '#ffcc74', 3)
      const p = pt(i, 0.62)
      text('J' + letters[i], p[0] - 9, p[1] - 9, '#ffdc95')
    }
  })
  const { p, angle } = at(s.position, 0),
    center = screen(p)
  function tangent(x: number, y: number) {
    return screen([p[0] + Math.cos(angle) * x, p[1] + y, p[2] + Math.sin(angle) * x])
  }
  const V = study.stages[active],
    patch = s.patches[active]
  const local = (x: number, y: number) => [x / patch.k, patch.o * (y - (patch.b * x) / patch.k)]
  const [x, y] = local(...(V.v as [number, number])),
    [u, v] = local(V.T[0] * V.v[0] + V.T[1] * V.v[1], V.T[2] * V.v[0] + V.T[3] * V.v[1])
  const f = 0.46 / Math.max(1, Math.hypot(x, y), Math.hypot(u, v))
  const [a, d] = s.a,
    r = Math.hypot(a, d)
  if (r > 0)
    for (let j = -2; j <= 2; j++)
      line(
        [-0.22, 0.22].map((t) => tangent((a * j * 0.08 - d * t) / r, (d * j * 0.08 + a * t) / r)),
        '#efb7ff',
        2,
      )
  arrow(center, tangent(u * f, v * f), '#ff986c', 4)
  arrow(center, tangent(x * f, y * f), '#58faff', 4)
  c.fillStyle = 'white'
  c.beginPath()
  c.arc(center[0], center[1], 5, 0, 7)
  c.fill()
  text('v  tangent', 18, 24, '#58faff')
  text('α  level lines', 153, 24, '#efb7ff')
  text('T(v)', 319, 24, '#ff986c')
  text('GOLD  chart join', 734, 24, '#ffcf7d')
  const width = 900 / n,
    max = Math.max(1, ...study.stages.flatMap((q) => [...q.v, ...q.a].map(Math.abs)))
  study.stages.forEach((q, i) => {
    const x = i * width,
      cx = x + width / 2,
      cy = 444
    c.fillStyle = i === active ? '#164057' : '#0b192b'
    c.fillRect(x + 3, 365, width - 6, 141)
    c.strokeStyle = i === edit ? '#ffcf7d' : '#355368'
    c.lineWidth = 1.5
    c.strokeRect(x + 3, 365, width - 6, 141)
    text(
      q.n + (i === active ? '   ● HERE' : '') + (s.patches[i].o === 1 ? '   +' : '   −'),
      x + 13,
      388,
      i === active ? '#82fff0' : '#b8cde5',
      16,
    )
    line(
      [
        [cx - 55, cy],
        [cx + 55, cy],
      ],
      '#62809c',
    )
    line(
      [
        [cx, cy - 46],
        [cx, cy + 46],
      ],
      '#62809c',
    )
    text('u', cx + 59, cy + 5, '#9bb4cc')
    text('v', cx + 6, cy - 38, '#9bb4cc')
    for (const [j, w] of [q.a, q.v].entries())
      arrow(
        [cx, cy],
        [cx + (43 * w[0]) / max, cy - (43 * w[1]) / max],
        j ? '#58faff' : '#efb7ff',
        2.8,
      )
  })
}
