import type { Tab, Desk } from '../project/studio.ts'
import type { NodeResult } from '../schematic/schematic.ts'
const { PI, sin, cos } = Math
export function direction(lon: number, lat: number) {
  return [sin(lon) * cos(lat), sin(lat), cos(lon) * cos(lat)]
}
export function field(n: NodeResult, u: number[]) {
  return n.kind === 'vector'
    ? n.value
    : [0, 3, 6].map((i) => n.value[i] * u[0] + n.value[i + 1] * u[1] + n.value[i + 2] * u[2])
}
// Orthographic unit sphere and its equirectangular chart share one longitude and latitude.
export function drawField(
  canvas: HTMLCanvasElement,
  n: NodeResult,
  t: Tab,
  d: Desk,
  probe: (x: number, y: number) => void,
) {
  const chart = t.view === 'Chart'
  let start: number[] | undefined
  const draw = () => {
    const w = canvas.clientWidth,
      h = canvas.clientHeight
    if (!w || !h) return
    const px = Math.min(2, window.devicePixelRatio || 1)
    canvas.width = w * px
    canvas.height = h * px
    const c = canvas.getContext('2d')!
    c.scale(px, px)
    const r = Math.min(w, h) * 0.39 * t.zoom,
      a = Math.min(w * 0.46, h * 0.84)
    const cp = cos(t.pitch),
      sp = sin(t.pitch)
    function project(x: number, y: number) {
      if (chart) return [w / 2 + (x * a) / PI, h / 2 - (y * a) / PI, 1]
      const [i, j, k] = direction(x + t.yaw, y)
      return [w / 2 + r * i, h / 2 - r * (cp * j - sp * k), sp * j + cp * k]
    }
    const norm = Math.hypot(...n.value) || 1
    const cols = 56,
      rows = 28
    const grid = Array.from({ length: rows + 1 }, (_, j) =>
      Array.from({ length: cols + 1 }, (_, i) =>
        project(((i - 28) * PI) / 28, ((j - 14) * PI) / 28),
      ),
    )
    for (let j = 0; j < rows; j++)
      for (let i = 0; i < cols; i++) {
        const points = [grid[j][i], grid[j][i + 1], grid[j + 1][i + 1], grid[j + 1][i]]
        if (points.reduce((s, p) => s + p[2], 0) < 0) continue
        const z = Math.min(
          1,
          Math.hypot(...field(n, direction(((i - 27.5) * PI) / 28, ((j - 13.5) * PI) / 28))) / norm,
        )
        c.beginPath()
        for (const [x, y] of points) c.lineTo(x, y)
        c.closePath()
        c.fillStyle = 'hsl(' + (259 - 98 * z) + ' 62% ' + (31 + 26 * z) + '%)'
        c.fill()
        c.strokeStyle = c.fillStyle
        c.lineWidth = 1
        c.stroke()
        c.strokeStyle = 'rgba(4,18,42,.19)'
        c.stroke()
      }
    c.lineWidth = 1
    for (let j = 0; j <= rows; j++)
      for (let i = 0; i <= cols; i++) {
        const [x, y, z] = grid[j][i]
        if (z < 0) continue
        for (const p of [
          j % 7 === 0 ? grid[j][i + 1] : null,
          i % 7 === 0 ? grid[j + 1]?.[i] : null,
        ]) {
          if (!p || p[2] < 0) continue
          c.beginPath()
          c.moveTo(x, y)
          c.lineTo(p[0], p[1])
          c.strokeStyle = 'rgba(224,255,255,.55)'
          c.stroke()
        }
      }
    const [x, y, z] = project(d.lon, d.lat)
    c.beginPath()
    c.arc(x, y, 6, 0, 2 * PI)
    c.fillStyle = z < 0 ? '#102338' : '#ffc878'
    c.fill()
    c.strokeStyle = '#fff'
    c.lineWidth = 2
    c.stroke()
    c.font = '11px monospace'
    c.fillStyle = '#d2e6fa'
    if (chart) {
      c.fillText('−π', w / 2 - a, 12)
      c.fillText('+π', w / 2 + a - 16, 12)
      c.fillText('λ  ·  latitude ↑', w / 2 - 48, 12)
    } else if (z < 0) c.fillText('Probe on far side', 10, 16)
    canvas.onclick = (e) => {
      if (start && Math.hypot(e.clientX - start[0], e.clientY - start[1]) > 4 && !chart) return
      const rect = canvas.getBoundingClientRect(),
        i = e.clientX - rect.left - w / 2,
        j = h / 2 - e.clientY + rect.top
      if (chart) {
        if (Math.abs(i) <= a && Math.abs(j) <= a / 2) probe((i * PI) / a, (j * PI) / a)
        return
      }
      if (i * i + j * j > r * r) return
      const k = Math.sqrt(Math.max(0, r * r - i * i - j * j))
      const lon = Math.atan2(i, cp * k - sp * j) - t.yaw
      probe(
        Math.atan2(sin(lon), cos(lon)),
        Math.asin(Math.max(-1, Math.min(1, (cp * j + sp * k) / r))),
      )
    }
  }
  canvas.onpointerdown = (e) => {
    canvas.setPointerCapture(e.pointerId)
    start = [e.clientX, e.clientY, t.yaw, t.pitch]
  }
  canvas.onpointermove = (e) => {
    if (!chart && start && canvas.hasPointerCapture(e.pointerId) && e.buttons) {
      t.yaw = (start[2] + (e.clientX - start[0]) * 0.01) % (2 * PI)
      t.pitch = Math.max(-1.57, Math.min(1.57, start[3] + (e.clientY - start[1]) * 0.01))
      draw()
    }
  }
  if (!chart)
    canvas.onwheel = (e) => {
      e.preventDefault()
      t.zoom = Math.min(4, Math.max(0.4, t.zoom * Math.exp(-e.deltaY * 0.001)))
      draw()
    }
  const observer = new ResizeObserver(draw)
  observer.observe(canvas)
  draw()
  return () => observer.disconnect()
}
