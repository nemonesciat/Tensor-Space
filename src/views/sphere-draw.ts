import { apply, product, type M } from '../algebra/spaces.ts'

// Orthographic silhouette from the two screen rows. Its covariance is
// A Aᵀ, even when the separation map has lost rank at a focus.
export function silhouette([[a, b, c], [d, e, f]]: M) {
  const x = a * a + b * b + c * c,
    y = d * d + e * e + f * f,
    z = a * d + b * e + c * f
  const gap = Math.hypot(x - y, 2 * z)
  return {
    angle: Math.atan2(2 * z, x - y) / 2,
    major: Math.sqrt((x + y + gap) / 2),
    minor: Math.sqrt(Math.max(0, (x + y - gap) / 2)),
  }
}

export function drawSphere(
  canvas: HTMLCanvasElement,
  map: M,
  yaw: number,
  pitch: number,
  scale: number,
  color: string,
  particles = false,
) {
  const ctx = canvas.getContext('2d')!
  const c = Math.cos(yaw),
    s = Math.sin(yaw),
    u = Math.cos(pitch),
    v = Math.sin(pitch)
  const view = [
    [c, 0, -s],
    [s * v, -u, c * v],
    [s * u, v, c * u],
  ]
  const screen = product(view, map)
  ctx.setTransform(2, 0, 0, 2, 400, 300)
  ctx.clearRect(-200, -150, 400, 300)
  ctx.lineWidth = 1
  ctx.font = '12px system-ui'
  ctx.textAlign = 'center'
  for (let i = 0; i < 3; i++) {
    const x = view[0][i],
      y = view[1][i]
    ctx.beginPath()
    ctx.moveTo(-128 * x, -128 * y)
    ctx.lineTo(128 * x, 128 * y)
    ctx.strokeStyle = '#7396b54a'
    ctx.stroke()
    ctx.fillStyle = '#b4c9dd'
    ctx.fillText('E' + (i + 1), 138 * x, 138 * y + 4)
  }
  const { angle, major, minor } = silhouette(screen)
  const r = major * scale
  const light = ctx.createRadialGradient(-0.28 * r, -0.32 * r, 0, 0, 0, Math.max(1, r))
  light.addColorStop(0, color + 'c0')
  light.addColorStop(0.62, color + '55')
  light.addColorStop(1, color + '24')
  ctx.fillStyle = light
  ctx.beginPath()
  ctx.ellipse(0, 0, r, minor * scale, angle, 0, 2 * Math.PI)
  ctx.fill()
  ctx.strokeStyle = color
  ctx.lineWidth = 1.6
  ctx.stroke()
  // Project latitude rings and meridians. Use the cofactor normal to
  // distinguish front and rear arcs, including after an axis reverses.
  const [[a, b, h], [d, e, f], [g, j, k]] = screen
  const normal = [b * f - h * e, h * d - a * f, a * e - b * d]
  const sign = Math.sign(normal[0] * g + normal[1] * j + normal[2] * k)
  for (const front of [false, true]) {
    ctx.beginPath()
    for (const ring of rings) {
      let pen = false
      for (const p of ring) {
        const visible = sign * (normal[0] * p[0] + normal[1] * p[1] + normal[2] * p[2]) >= 0
        if (visible !== front) {
          pen = false
          continue
        }
        const x = scale * (a * p[0] + b * p[1] + h * p[2]),
          y = scale * (d * p[0] + e * p[1] + f * p[2])
        if (pen) ctx.lineTo(x, y)
        else ctx.moveTo(x, y)
        pen = true
      }
    }
    ctx.strokeStyle = front ? color + 'b5' : color + '28'
    ctx.lineWidth = front ? 0.9 : 0.65
    ctx.stroke()
  }
  if (particles) {
    for (const p of cloud) {
      const [x, y, z] = apply(screen, p)
      ctx.beginPath()
      ctx.arc(x * scale, y * scale, z > 0 ? 1.85 : 1.15, 0, 2 * Math.PI)
      ctx.fillStyle = z > 0 ? '#f1ffff' : color + '85'
      ctx.fill()
    }
  }
  ctx.setLineDash([3, 5])
  ctx.strokeStyle = '#f1f7ffad'
  ctx.lineWidth = 1.2
  ctx.beginPath()
  ctx.arc(0, 0, scale, 0, 2 * Math.PI)
  ctx.stroke()
  ctx.setLineDash([])
  for (const [i, p] of [
    [1, 0, 0],
    [0, 1, 0],
    [0, 0, 1],
  ].entries()) {
    const [x, y] = apply(screen, p)
    ctx.fillStyle = '#ffffff'
    ctx.beginPath()
    ctx.arc(x * scale, y * scale, 3, 0, 2 * Math.PI)
    ctx.fill()
    ctx.fillText(String(i + 1), x * scale + 8, y * scale - 5)
  }
}

const rings = Array.from({ length: 25 }, (_, i) =>
  Array.from({ length: 97 }, (_, j) => {
    const t = (Math.PI * j) / 48
    const lat = i < 13 ? ((i - 6) * Math.PI) / 14 : t
    const lon = i < 13 ? t : ((i - 13) * Math.PI) / 12
    return [Math.cos(lat) * Math.cos(lon), Math.sin(lat), Math.cos(lat) * Math.sin(lon)]
  }),
)

const cloud = Array.from({ length: 256 }, (_, i) => {
  const z = 1 - (2 * i + 1) / 256,
    r = Math.sqrt(1 - z * z),
    a = i * Math.PI * (3 - Math.sqrt(5))
  return [r * Math.cos(a), r * Math.sin(a), z]
})
