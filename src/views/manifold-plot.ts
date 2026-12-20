import type { geodesic } from '../tensorscript/fields/manifold.ts'

export type Path = ReturnType<typeof geodesic>
// Reserve room for the 44-unit transported vector at either pole.
export const globeRadius = 98
const tau = 2 * Math.PI
export const numberText = (x: number) => String(+x.toPrecision(5))
export const homeCamera = () => ({ zoom: 1, x: 0, y: 0, follow: false })
export type Camera = ReturnType<typeof homeCamera>
export function zoomAt(camera: Camera, factor: number, x = 0, y = 0) {
  const zoom = Math.min(8, Math.max(0.4, camera.zoom * factor))
  const ratio = zoom / camera.zoom
  return { ...camera, zoom, x: x + (camera.x - x) * ratio, y: y + (camera.y - y) * ratio }
}
export function drawPath(
  canvas: HTMLCanvasElement,
  path: Path,
  index: number,
  view: string,
  yaw: number,
  tilt: number,
  camera = homeCamera(),
) {
  const c = canvas.getContext('2d')!
  const pixel = (canvas.width || 1040) / 520
  c.setTransform(pixel, 0, 0, pixel, 260 * pixel, 145 * pixel)
  c.clearRect(-260, -145, 520, 290)
  const { zoom, follow } = camera
  if (follow && view === 'sphere') {
    const [theta, phi] = path[index].point
    yaw = phi
    tilt = Math.PI / 2 - theta
  }
  const globe = view === 'sphere',
    orbit = view === 'orbit'
  const [i, j] = view.split(',').map(Number)
  const rotate = ([x, y, z]: number[]) => {
    const a = Math.cos(yaw) * x + Math.sin(yaw) * y,
      b = Math.cos(yaw) * y - Math.sin(yaw) * x
    return [
      globeRadius * b,
      globeRadius * (Math.sin(tilt) * a - Math.cos(tilt) * z),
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
    c.translate(camera.x, camera.y)
    c.scale(zoom, zoom)
    const glow = c.createRadialGradient(-44, -62, 6, 0, 0, globeRadius + 3)
    glow.addColorStop(0, '#286e77')
    glow.addColorStop(0.84, '#103453')
    glow.addColorStop(1, '#236777')
    c.fillStyle = glow
    c.beginPath()
    c.arc(0, 0, globeRadius, 0, tau)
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
    scale = Math.min(420 / Math.max(1e-6, b - a), 192 / Math.max(1e-6, e - d))
    scale *= zoom
    ox = follow ? raw[index][0] : (a + b) / 2
    oy = follow ? raw[index][1] : (d + e) / 2
    ox -= camera.x / scale
    oy -= camera.y / scale
    for (let k = -7; k <= 7; k++) {
      const gx = k * 40 - ((ox * scale) % 40),
        gy = k * 40 - ((oy * scale) % 40)
      line([gx, -145], [gx, 145], '#59789f3d')
      line([-260, gy], [260, gy], '#59789f3d')
    }
    c.fillStyle = '#b4cce5'
    c.font = '12px system-ui'
    c.fillText('grid step ' + numberText(40 / scale), -247, 132)
    if (orbit) dot([-ox * scale, -oy * scale], 6, '#020712')
  }
  if (globe) {
    c.setTransform(pixel, 0, 0, pixel, 260 * pixel, 145 * pixel)
    scale = zoom
    ox = -camera.x / zoom
    oy = -camera.y / zoom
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
