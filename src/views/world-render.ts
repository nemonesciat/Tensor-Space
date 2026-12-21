import { cameraBasis, colors, rotate, type World } from '../project/world.ts'
import { worldSample } from '../tensorscript/fields/world.ts'
const { sin, cos, PI } = Math
const dot = (a: number[], b: number[]) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
export function worldRender(
  canvas: HTMLCanvasElement,
  w: World,
  links: ReturnType<typeof import('./world-links.ts').edges> = [],
  pending = 0,
) {
  const width = canvas.clientWidth || 800,
    height = canvas.clientHeight || 520
  const c = canvas.getContext('2d')!,
    ratio = Math.min(2, window.devicePixelRatio || 1)
  if (canvas.width !== Math.round(width * ratio) || canvas.height !== Math.round(height * ratio)) {
    canvas.width = Math.round(width * ratio)
    canvas.height = Math.round(height * ratio)
  }
  c.setTransform(ratio, 0, 0, ratio, 0, 0)
  c.clearRect(0, 0, width, height)
  const cam = w.camera,
    basis = cameraBasis(cam),
    scale = Math.min(width, height) / cam.span
  const project = (p: number[]) => {
    const q = p.map((v, i) => v - cam.center[i])
    return [
      width / 2 + scale * dot(q, basis[0]),
      height / 2 - scale * dot(q, basis[1]),
      dot(q, basis[2]),
    ]
  }
  const shift = (dx: number, dy: number) =>
    basis[0].map((v, i) => (dx * v - dy * basis[1][i]) / scale)
  const hits: { x: number; y: number; id: number; r: number }[] = []
  const line = (a: number[], b: number[], color: string, size = 1) => {
    c.beginPath()
    c.moveTo(a[0], a[1])
    c.lineTo(b[0], b[1])
    c.strokeStyle = color
    c.lineWidth = size
    c.stroke()
  }
  const dotAt = (x: number, y: number, r: number, color: string) => {
    c.beginPath()
    c.arc(x, y, r, 0, 2 * PI)
    c.fillStyle = color
    c.fill()
  }
  const unit = 10 ** Math.floor(Math.log10(cam.span / 3))
  const step = unit * (cam.span / unit > 14 ? 2 : 1)
  const mid = cam.center.map((v) => Math.round(v / step) * step)
  for (let i = -36; i <= 36; i++) {
    for (const k of [0, 2]) {
      const a = [mid[0], -1.35, mid[2]],
        b = [...a]
      a[k] = b[k] = mid[k] + i * step
      a[2 - k] -= 36 * step
      b[2 - k] += 36 * step
      line(project(a), project(b), a[k] === 0 ? '#53779870' : '#34547445')
    }
  }
  c.font = '12px monospace'
  ;['x', 'y', 'z'].forEach((k, i) => {
    const x = 51 + 33 * basis[0][i],
      y = height - 52 - 33 * basis[1][i],
      color = ['#fe9c8e', '#78eacc', '#a5acff'][i]
    line([51, height - 52], [x, y], color, 1.6)
    c.fillStyle = color
    c.fillText(k, x + 3, y - 2)
  })
  const visible = w.items
    .filter((a) => !a.hidden)
    .sort((a, b) => project(a.position)[2] - project(b.position)[2])
  for (const { from, to, port } of links) {
    const a = project(from.position),
      b = project(to.position)
    const angle = Math.atan2(b[1] - a[1], b[0] - a[0]),
      bend = (port % 2 ? 1 : -1) * Math.min(38, Math.hypot(a[0] - b[0], a[1] - b[1]) * 0.2)
    const x = (a[0] + b[0]) / 2 - bend * sin(angle),
      y = (a[1] + b[1]) / 2 + bend * cos(angle)
    const color = colors[from.color],
      lit = to.id === w.selected || from.id === w.selected
    c.beginPath()
    c.moveTo(a[0], a[1])
    c.quadraticCurveTo(2 * x - (a[0] + b[0]) / 2, 2 * y - (a[1] + b[1]) / 2, b[0], b[1])
    c.strokeStyle = lit ? color : color + '99'
    c.lineWidth = lit ? 2.5 : 1.5
    c.stroke()
    const tip = [x + 17 * cos(angle), y + 17 * sin(angle)]
    for (const sign of [-1, 1])
      line(
        tip,
        [tip[0] - 9 * cos(angle + sign * 0.55), tip[1] - 9 * sin(angle + sign * 0.55)],
        color,
        2,
      )
    dotAt(x, y, 10, '#091522')
    c.fillStyle = color
    c.fillText(String(port), x - 4, y + 4)
  }
  for (const obj of visible) {
    const active = w.selected === obj.id,
      color = colors[obj.color],
      { matrix: m, output } = worldSample(obj.tensor, w.input)
    const origin = project(obj.position)
    function local(v: number[]) {
      return project(rotate(v, obj.rotation).map((x, i) => obj.position[i] + obj.scale * x))
    }
    const sample = (u: number, v: number) =>
      local(
        [0, 3, 6].map(
          (k) => m![k] * cos(u) * cos(v) + m![k + 1] * sin(v) + m![k + 2] * sin(u) * cos(v),
        ),
      )
    let top = origin[1]
    if (m) {
      const mesh = Array.from({ length: 17 }, (_, j) =>
        Array.from({ length: 33 }, (_, i) => sample((i * PI) / 16, ((j - 8) * PI) / 16)),
      )
      const tiles: { p: number[][]; z: number }[] = []
      for (let j = 0; j < 16; j++)
        for (let i = 0; i < 32; i++) {
          const p = [mesh[j][i], mesh[j][i + 1], mesh[j + 1][i + 1], mesh[j + 1][i]]
          tiles.push({ p, z: p.reduce((s, a) => s + a[2], 0) / 4 })
        }
      tiles.sort((a, b) => a.z - b.z)
      for (const { p, z } of tiles) {
        const front = z >= origin[2]
        c.beginPath()
        for (const [x, y] of p) c.lineTo(x, y)
        c.closePath()
        c.fillStyle = color + (front ? (active ? '38' : '26') : '0d')
        c.fill()
        c.strokeStyle = color + (front ? (active ? 'a0' : '78') : '29')
        c.lineWidth = 0.85
        c.stroke()
        const [x, y] = p[0]
        top = Math.min(y, top)
        hits.push({ x, y, id: obj.id, r: 11 })
      }
    }
    const end = local(output),
      [x, y] = origin,
      [ex, ey] = end,
      angle = Math.atan2(ey - y, ex - x)
    top = Math.min(top, ey)
    const len = Math.hypot(ey - y, ex - x)
    if (len > 3) {
      line(origin, end, '#071222', 5)
      line(origin, end, color, 3)
      for (const sign of [-1, 1])
        line(
          end,
          [
            ex - Math.min(11, len * 0.3) * cos(angle + sign * 0.45),
            ey - Math.min(11, len * 0.3) * sin(angle + sign * 0.45),
          ],
          color,
          3,
        )
      for (let i = 0; i < 40; i++)
        hits.push({ x: x + ((ex - x) * i) / 40, y: y + ((ey - y) * i) / 40, id: obj.id, r: 10 })
    }
    dotAt(x, y, 6, '#091a26')
    dotAt(x, y, 3.5, color)
    if (obj.id === pending) dotAt(x, y, 14, '#ffbb5588')
    if (active) {
      c.beginPath()
      c.arc(x, y, 10, 0, 2 * PI)
      c.strokeStyle = '#fff'
      c.lineWidth = 1.5
      c.stroke()
    }
    hits.push({ x, y, id: obj.id, r: 17 })
    const label = obj.tensor.name.slice(0, 21) + '  ·  ' + obj.id
    const tw = c.measureText(label).width + 20,
      ty = top - 35
    c.fillStyle = active ? color : '#122239'
    c.fillRect(x - tw / 2, ty, tw, 23)
    c.fillStyle = active ? '#091522' : color
    c.fillText(label, x - tw / 2 + 10, ty + 16)
    for (let dx = 6; dx < tw; dx += 10)
      hits.push({ x: x - tw / 2 + dx, y: ty + 11, id: obj.id, r: 13 })
  }
  hits.reverse()
  return {
    shift,
    at: (x: number, y: number) =>
      shift(x - width / 2, y - height / 2).map((v, i) => v + cam.center[i]),
    hit: (x: number, y: number) =>
      hits.find((h) => (h.x - x) ** 2 + (h.y - y) ** 2 < h.r * h.r)?.id,
  }
}
