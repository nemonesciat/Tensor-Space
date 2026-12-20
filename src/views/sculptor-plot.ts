import { mesh, type Sculpt } from '../geometry/sculptor.ts'
import { surfaceSample } from '../tensorscript/fields/sculpt.ts'
import type { UV } from '../tensorscript/fields/paths.ts'

export const W = 860,
  H = 560
export function camera(s: Sculpt) {
  const a = Math.cos(s.yaw),
    b = Math.sin(s.yaw),
    c = Math.cos(s.tilt),
    d = Math.sin(s.tilt),
    k = 201 * s.zoom
  return (u: number, v: number, z: number) => {
    const y = b * u + a * v
    return {
      x: W / 2 + k * (a * u - b * v),
      y: H * 0.535 - k * (d * y + c * z),
      depth: d * z - c * y,
    }
  }
}
// Orthographic rasterization keeps the visible chart coordinates for picking,
// including when a steep fold occludes the back of the patch.
export function renderSurface(s: Sculpt, n = 64) {
  const project = camera(s),
    count = W * H,
    depth = new Float32Array(count).fill(-Infinity)
  const U = new Float32Array(count),
    V = new Float32Array(count),
    pixels = new Uint8ClampedArray(4 * count)
  const points = mesh(s.h, n).map((m) => {
    const { u, v, z, p, q, w } = m
    const value = [m.K, m.H, z, m.w - 1][s.style]
    const amount = Math.tanh(Math.abs(value) / (s.style < 2 ? s.contrast : 0.45))
    const light = 0.67 + 0.34 * Math.max(0, (0.83 + 0.37 * p - 0.4 * q) / w)
    const tint = value < 0 ? [255, 128, 76] : [47, 234, 204]
    const rgb = [86, 122, 169].map((x, i) => light * (x + (tint[i] - x) * amount))
    return { ...project(u, v, z), u, v, rgb }
  })
  type P = (typeof points)[number]
  function tri(a: P, b: P, c: P) {
    const x0 = Math.max(0, Math.ceil(Math.min(a.x, b.x, c.x))),
      x1 = Math.min(W - 1, Math.floor(Math.max(a.x, b.x, c.x)))
    const y0 = Math.max(0, Math.ceil(Math.min(a.y, b.y, c.y))),
      y1 = Math.min(H - 1, Math.floor(Math.max(a.y, b.y, c.y)))
    const ex = b.x - a.x,
      ey = b.y - a.y,
      fx = c.x - a.x,
      fy = c.y - a.y,
      det = ex * fy - ey * fx
    if (Math.abs(det) < 1e-10) return
    for (let y = y0; y <= y1; y++)
      for (let x = x0; x <= x1; x++) {
        const j = ((x - a.x) * fy - (y - a.y) * fx) / det,
          k = ((y - a.y) * ex - (x - a.x) * ey) / det,
          i = 1 - j - k
        if (Math.min(i, j, k) < -1e-7) continue
        const idx = y * W + x,
          z = i * a.depth + j * b.depth + k * c.depth
        if (z <= depth[idx]) continue
        depth[idx] = z
        const u = (U[idx] = i * a.u + j * b.u + k * c.u),
          v = (V[idx] = i * a.v + j * b.v + k * c.v)
        const grid =
          s.grid &&
          Math.min(Math.abs(u * 8 - Math.round(u * 8)), Math.abs(v * 8 - Math.round(v * 8))) <
            0.021 / s.zoom
        const rim = Math.max(Math.abs(u), Math.abs(v)) > 1 - 0.007 / s.zoom
        for (let m = 0; m < 3; m++) {
          const t = i * a.rgb[m] + j * b.rgb[m] + k * c.rgb[m]
          pixels[idx * 4 + m] = rim ? 210 : grid ? 0.68 * t + 70 : t
        }
        pixels[idx * 4 + 3] = 255
      }
  }
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const i = y * (n + 1) + x,
        j = i + n + 1
      tri(points[i], points[i + 1], points[j + 1])
      tri(points[i], points[j + 1], points[j])
    }
  function pick(x: number, y: number): UV | undefined {
    x = Math.round(x)
    y = Math.round(y)
    if (x < 0 || x >= W || y < 0 || y >= H || depth[y * W + x] === -Infinity) return
    const clamp = (t: number) => Math.max(-1, Math.min(1, t))
    return [clamp(U[y * W + x]), clamp(V[y * W + x])]
  }
  return { pixels, pick, depth }
}
export function display(
  canvas: HTMLCanvasElement,
  s: Sculpt,
  image: ReturnType<typeof renderSurface>,
) {
  const c = canvas.getContext('2d')!,
    buffer = c.createImageData(W, H)
  buffer.data.set(image.pixels)
  c.putImageData(buffer, 0, 0)
  const project = camera(s),
    m = surfaceSample(s.h, s.uv),
    [u, v] = s.uv,
    origin = project(u, v, m.z)
  function segment(a: typeof origin, b: typeof origin, color: string, width: number) {
    c.beginPath()
    c.moveTo(a.x, a.y)
    c.lineTo(b.x, b.y)
    c.strokeStyle = color
    c.lineWidth = width
    c.stroke()
  }
  c.font = 'bold 14px monospace'
  for (const [a, b, label] of [
    [1, 0, 'u'],
    [0, 1, 'v'],
  ] as const) {
    const tip = project(a * 1.13, b * 1.13, 0)
    segment(project(a, b, 0), tip, '#b4c6dd', 1.5)
    c.fillStyle = '#cfdfed'
    c.fillText(label, tip.x, tip.y)
  }
  const { x, y, depth } = origin
  if (x < 0 || x >= W || y < 0 || y >= H) return
  const hidden = image.depth[Math.round(y) * W + Math.round(x)] > depth + 0.035
  if (hidden) c.globalAlpha = 0.42
  if (s.axes) {
    const normal = project(u - (0.32 * m.p) / m.w, v - (0.32 * m.q) / m.w, m.z + 0.32 / m.w)
    segment(origin, normal, '#e4f5ff', 2)
    if (m.high - m.low > 1e-6)
      for (const [k, color] of [
        [m.high, '#ffdc72'],
        [m.low, '#ed9aff'],
      ] as const) {
        const a = m.a / m.w - k * m.E,
          b = m.b / m.w - k * m.F,
          d = m.c / m.w - k * m.G
        const [p, q] = Math.abs(a) > Math.abs(d) ? [-b, a] : [d, -b],
          z = m.p * p + m.q * q
        const t = 0.235 / Math.hypot(p, q, z)
        const end = (r: number) => project(u + r * p, v + r * q, m.z + r * z)
        segment(end(t), end(-t), '#071321', 5)
        segment(end(t), end(-t), color, 3)
      }
  }
  c.beginPath()
  c.arc(x, y, 6, 0, 2 * Math.PI)
  c.fillStyle = 'white'
  c.fill()
  c.strokeStyle = '#08253b'
  c.lineWidth = 2
  c.stroke()
  c.globalAlpha = 1
  if (hidden) {
    c.fillStyle = '#fff'
    c.fillText('Probe behind surface', 18, H - 20)
  }
}
