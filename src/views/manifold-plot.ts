import type { geodesic } from '../tensorscript/fields/manifold.ts'

export type Path = ReturnType<typeof geodesic>
const tau = 2 * Math.PI
export const numberText = (x: number) => String(+x.toPrecision(5))
export function drawPath(
  canvas: HTMLCanvasElement,
  path: Path,
  index: number,
  view: string,
  yaw: number,
  tilt: number,
) {
  const c = canvas.getContext('2d')!
  c.setTransform(2, 0, 0, 2, 520, 290)
  c.clearRect(-260, -145, 520, 290)
  const globe = view === 'sphere',
    orbit = view === 'orbit'
  const [i, j] = view.split(',').map(Number)
  const rotate = ([x, y, z]: number[]) => {
    const a = Math.cos(yaw) * x + Math.sin(yaw) * y,
      b = Math.cos(yaw) * y - Math.sin(yaw) * x
    return [
      118 * b,
      118 * (Math.sin(tilt) * a - Math.cos(tilt) * z),
      Math.cos(tilt) * a + Math.sin(tilt) * z,
    ]
  }
  function ball(t: number, p: number) {
    return rotate([Math.sin(t) * Math.cos(p), Math.sin(t) * Math.sin(p), Math.cos(t)])
  }
  function project(x: number[]) {
    if (globe) return ball(x[0], x[1])
    if (orbit) return [x[0] * Math.cos(x[2]), -x[0] * Math.sin(x[2])]
    return [x[i], -x[j]]
  }
  function line(a: number[], b: number[], stroke: string, width = 1) {
    c.beginPath()
    c.moveTo(a[0], a[1])
    c.lineTo(b[0], b[1])
    c.lineWidth = width
    c.strokeStyle = stroke
    c.stroke()
  }
  function dot(x: number[], r: number, color: string) {
    c.beginPath()
    c.arc(x[0], x[1], r, 0, tau)
    c.fillStyle = color
    c.fill()
  }
  const raw = path.map((s) => project(s.point))
  let scale = 1,
    ox = 0,
    oy = 0
  if (globe) {
    const glow = c.createRadialGradient(-44, -62, 6, 0, 0, 121)
    glow.addColorStop(0, '#286e77')
    glow.addColorStop(0.84, '#103453')
    glow.addColorStop(1, '#236777')
    c.fillStyle = glow
    c.beginPath()
    c.arc(0, 0, 118, 0, tau)
    c.fill()
    for (let k = 0; k < 23; k++) {
      const f = (x: number) => (k < 12 ? ball(x, (k * tau) / 24) : ball(((k - 11) * tau) / 24, x))
      let a = f(0)
      for (let t = 1; t <= 80; t++) {
        const b = f((t * tau) / 80)
        if (b[2] >= 0) line(a, b, '#77d6ed55', 0.75)
        a = b
      }
    }
  } else {
    const bounds = (k: number) => {
      const values = raw.map((p) => p[k])
      if (orbit) values.push(0)
      return [Math.min(...values), Math.max(...values)]
    }
    const [a, b] = bounds(0),
      [d, e] = bounds(1)
    scale = Math.min(420 / Math.max(1e-6, b - a), 195 / Math.max(1e-6, e - d))
    ox = (a + b) / 2
    oy = (d + e) / 2
    for (let k = -6; k <= 6; k++) {
      line([k * 40, -145], [k * 40, 145], '#59789f3d')
      line([-260, k * 40], [260, k * 40], '#59789f3d')
    }
    c.fillStyle = '#b4cce5'
    c.font = '12px system-ui'
    c.fillText('grid step ' + numberText(40 / scale), -247, 132)
    if (orbit) dot([-ox * scale, -oy * scale], 6, '#020712')
  }
  const points = raw.map(([x, y, z]) => [(x - ox) * scale, (y - oy) * scale, z ?? 1])
  for (let k = 1; k < points.length; k++) {
    const p = points[k]
    line(
      points[k - 1],
      p,
      k > index ? '#adcbe775' : p[2] < 0 ? '#5ad6c088' : '#70ffe0',
      k > index ? 1.6 : 3,
    )
  }
  function arrow(k: number, v: number[], color: string, length: number) {
    const a = points[k],
      x = path[k].point
    const b = project(x.map((q, l) => q + v[l] * 1e-6)),
      dx = (b[0] - raw[k][0]) * scale,
      dy = (b[1] - raw[k][1]) * scale
    if (Math.hypot(dx, dy) < 1e-11) return
    const angle = Math.atan2(dy, dx),
      end = [a[0] + length * Math.cos(angle), a[1] + length * Math.sin(angle)]
    line(a, end, color, 2.2)
    for (const sign of [-1, 1])
      line(
        end,
        [end[0] - 7 * Math.cos(angle + sign * 0.5), end[1] - 7 * Math.sin(angle + sign * 0.5)],
        color,
        2,
      )
  }
  dot(points[0], 4, '#c3d9ff')
  arrow(0, path[0].vector, '#b0c4e8aa', 34)
  arrow(index, path[index].velocity, '#61e3ff', 34)
  arrow(index, path[index].vector, '#ffbe68', 44)
  dot(points[index], 4.5, 'white')
}
