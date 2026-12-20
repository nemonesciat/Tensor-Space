import { relief, type Pin } from '../tensorscript/fields/relief.ts'
export function scene(pins: Pin[], raised: boolean) {
  const field = relief(pins)
  const rays = Array.from({ length: 11 }, (_, i) => field.ray((i - 5) * 0.31))
  const central = rays[5]
  const project = (x: number, y: number, phi = field.sample(x, y).phi) => [
    400 + 93 * x,
    230 - (raised ? 57 : 78) * y - (raised ? 112 * phi : 0),
  ]
  const centers = pins.map((p) => project(p.x, p.y))
  const focus = central.flatMap((p, i) => {
    if (!i || p.j * central[i - 1].j > 0 || central[i - 1].j === 0) return []
    const a = central[i - 1]
    return [i - 1 + a.j / (a.j - p.j)]
  })
  const handles = pins.map((p, i) => {
    const angle = ((p.angle ?? 0) * Math.PI) / 180,
      r = 32 + 144 * (p.stretch ?? 0)
    return [centers[i][0] + r * Math.cos(angle), centers[i][1] - r * Math.sin(angle)]
  })
  return {
    field,
    rays,
    central,
    project,
    centers,
    focus,
    handles,
    directional: pins.some((p) => p.stretch),
  }
}
export type Scene = ReturnType<typeof scene>
export function terrain(c: CanvasRenderingContext2D, m: Scene, active: number) {
  const { project, field } = m
  c.fillStyle = '#071421'
  c.fillRect(0, 0, 800, 470)
  const row = (j: number) =>
    Array.from({ length: 81 }, (_, i) => {
      const x = i / 10 - 4,
        y = 3 - j / 10,
        p = field.sample(x, y)
      return { point: project(x, y, p.phi), k: p.curvature }
    })
  let a = row(0)
  for (let j = 1; j <= 60; j++) {
    const b = row(j)
    for (let i = 1; i <= 80; i++) {
      const k = (a[i].k + b[i - 1].k) / 2,
        t = Math.tanh(2 * Math.abs(k))
      const [r, g, blue] = k > 0 ? [26, 173, 161] : [205, 98, 48]
      c.fillStyle = 'rgb(' + [17 + t * r, 35 + t * g, 58 + t * blue] + ')'
      c.beginPath()
      for (const {
        point: [x, y],
      } of [a[i - 1], a[i], b[i], b[i - 1]])
        c.lineTo(x, y)
      c.closePath()
      c.fill()
      c.strokeStyle = c.fillStyle
      c.lineWidth = 0.8
      c.stroke()
    }
    a = b
  }
  for (const vertical of [true, false]) {
    for (let i = vertical ? -8 : -6; i <= (vertical ? 8 : 6); i++) {
      c.beginPath()
      for (let j = vertical ? -30 : -40; j <= (vertical ? 30 : 40); j++) {
        const [x, y] = vertical ? project(i / 2, j / 10) : project(j / 10, i / 2)
        c.lineTo(x, y)
      }
      c.strokeStyle = i ? '#c5e6ff33' : '#c5e6ff77'
      c.lineWidth = 1
      c.stroke()
    }
  }
  c.setLineDash([5, 6])
  c.strokeStyle = '#fff8'
  c.beginPath()
  c.moveTo(102, 230)
  c.lineTo(698, 230)
  c.stroke()
  c.setLineDash([])
  // Glyphs are unit metric circles in chart coordinates, at one common scale.
  if (m.directional) {
    for (let j = -3; j <= 3; j++)
      for (let i = -5; i <= 5; i++) {
        const x = i * 0.7,
          y = j * 0.72
        const { E, F, G, phi } = field.sample(x, y)
        const [a, b] = project(x, y, phi)
        const gap = Math.hypot(E - G, 2 * F),
          angle = Math.atan2(2 * F, E - G) / 2
        c.beginPath()
        c.ellipse(
          a,
          b,
          14 / Math.sqrt((E + G + gap) / 2),
          14 / Math.sqrt((E + G - gap) / 2),
          -angle,
          0,
          2 * Math.PI,
        )
        c.strokeStyle = '#bae2ff91'
        c.lineWidth = 1.2
        c.stroke()
      }
  }
  if (m.handles[active]) {
    const [x, y] = m.centers[active],
      [a, b] = m.handles[active]
    c.beginPath()
    c.moveTo(x, y)
    c.lineTo(a, b)
    c.lineWidth = 3
    c.strokeStyle = '#dcacff'
    c.stroke()
    c.beginPath()
    c.arc(a, b, 8, 0, Math.PI * 2)
    c.fillStyle = '#dbafff'
    c.fill()
    c.strokeStyle = '#38184d'
    c.lineWidth = 2
    c.stroke()
  }
  m.centers.forEach(([x, y], i) => {
    c.fillStyle = i === active ? '#ffcf77' : '#b3cdf8'
    c.beginPath()
    c.arc(x, y, 12, 0, 2 * Math.PI)
    c.fill()
    c.fillStyle = '#061322'
    c.font = 'bold 14px system-ui'
    c.textAlign = 'center'
    c.fillText(String(i + 1), x, y + 5)
  })
}
export function paths(c: CanvasRenderingContext2D, m: Scene, tick: number) {
  for (const [i, ray] of m.rays.entries()) {
    const color = i === 5 ? '#ffdc85' : '#c6fbff'
    const pts = ray.map((p) => m.project(p.x, p.y, p.phi))
    for (const past of [false, true]) {
      c.beginPath()
      for (const [x, y] of past ? pts.slice(0, tick + 1) : pts.slice(tick)) c.lineTo(x, y)
      c.strokeStyle = color + (past ? 'ee' : '56')
      c.lineWidth = i === 5 ? 3 : 1.4
      c.stroke()
    }
    const [x, y] = pts[tick]
    c.beginPath()
    c.arc(x, y, i === 5 ? 6 : 3, 0, Math.PI * 2)
    c.fillStyle = color
    c.fill()
  }
  c.fillStyle = '#091728'
  c.fillRect(0, 463, 800, 94)
  const max = Math.max(1, ...m.central.map((p) => Math.abs(p.j)))
  c.beginPath()
  c.moveTo(40, 510)
  c.lineTo(760, 510)
  c.strokeStyle = '#94a8c2'
  c.stroke()
  c.beginPath()
  m.central.forEach((p, i) => c.lineTo(40 + (720 * i) / 192, 510 - (p.j * 36) / max))
  c.strokeStyle = '#7bf3d8'
  c.lineWidth = 2
  c.stroke()
  for (const i of [...m.focus, tick]) {
    c.fillStyle = i === tick ? '#fff' : '#ffae61'
    c.fillRect(40 + (720 * i) / 192, 469, 2, 82)
  }
  c.font = '15px system-ui'
  c.fillStyle = '#bcd7ee'
  c.fillText('J', 15, 493)
  c.fillText('0', 15, 515)
}
