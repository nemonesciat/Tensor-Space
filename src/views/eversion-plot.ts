import { eversionPoint, type Point, type topology } from '../tensorscript/fields/eversion.ts'

import { intersections, type Crossing } from '../tensorscript/fields/intersections.ts'
const W = 800,
  H = 600,
  N = 128,
  M = 80
const clamp = (n: number, a: number, b: number) => Math.max(a, Math.min(b, n))
type Sample = ReturnType<typeof topology>

// A software depth buffer keeps overlapping sheets independently pickable
// without allocating another WebGL context in a floating laboratory.
export function eversionPlot(canvas: HTMLCanvasElement) {
  canvas.width = W
  canvas.height = H
  const ctx = canvas.getContext('2d')!,
    image = ctx.createImageData(W, H),
    depth = new Float32Array(W * H),
    pick = new Float32Array(W * H)
  const view = { yaw: -0.6, pitch: 0.34, zoom: 1, grid: true, bands: false, fit: true }
  let arcs: Crossing[][] = [],
    last = -1,
    targets: { x: number; y: number; z: number; pair: Crossing }[] = []
  function draw(sample: Sample, curves = true) {
    const ca = Math.cos(view.yaw),
      sa = Math.sin(view.yaw),
      cb = Math.cos(view.pitch),
      sb = Math.sin(view.pitch)
    function rotate([x, y, z]: Point) {
      const d = ca * x + sa * y
      return [ca * y - sa * x, sb * d - cb * z, cb * d + sb * z]
    }
    const vertices: number[][] = []
    let radius = 0
    for (let j = 0; j <= M; j++)
      for (let i = 0; i <= N; i++) {
        const p = rotate(
          eversionPoint(sample.stage, ((i / N) * 2 - 1) * Math.PI, (j / M - 0.5) * Math.PI),
        )
        radius = Math.max(radius, Math.hypot(...p))
        vertices.push([...p, i, j, 0])
      }
    const scale = (250 * view.zoom) / (view.fit ? radius : 2.7)
    const project = (p: number[]) => [W / 2 + p[0] * scale, H / 2 + p[1] * scale, p[2]]
    for (let j = 0; j <= M; j++)
      for (let i = 0; i <= N; i++) {
        const at = (u: number, v: number) => vertices[clamp(v, 0, M) * (N + 1) + ((u + N) % N)]
        const p = vertices[j * (N + 1) + i],
          r = at(i + 1, j),
          l = at(i - 1, j),
          t = at(i, j + 1),
          b = at(i, j - 1)
        const x = r[0] - l[0],
          y = r[1] - l[1],
          z = r[2] - l[2],
          u = t[0] - b[0],
          v = t[1] - b[1],
          w = t[2] - b[2]
        const nx = y * w - z * v,
          ny = z * u - x * w,
          nz = x * v - y * u
        p[5] =
          0.26 + 0.75 * Math.abs((0.38 * nx + 0.46 * ny + 0.8 * nz) / (Math.hypot(nx, ny, nz) || 1))
      }
    for (const p of vertices) {
      p[0] = W / 2 + p[0] * scale
      p[1] = H / 2 + p[1] * scale
    }
    depth.fill(-Infinity)
    image.data.fill(0)
    function triangle(a: number[], b: number[], c: number[]) {
      const dx = b[0] - a[0],
        dy = b[1] - a[1],
        ex = c[0] - a[0],
        ey = c[1] - a[1],
        det = dx * ey - dy * ex
      if (Math.abs(det) < 1e-8) return
      const x0 = Math.max(0, Math.ceil(Math.min(a[0], b[0], c[0]))),
        x1 = Math.min(W - 1, Math.max(a[0], b[0], c[0]))
      const y0 = Math.max(0, Math.ceil(Math.min(a[1], b[1], c[1]))),
        y1 = Math.min(H - 1, Math.max(a[1], b[1], c[1]))
      for (let y = y0; y <= y1; y++)
        for (let x = x0; x <= x1; x++) {
          const px = x - a[0],
            py = y - a[1],
            s = (px * ey - py * ex) / det,
            t = (py * dx - px * dy) / det,
            r = 1 - s - t
          if (r < 0 || s < 0 || t < 0) continue
          const k = x + y * W,
            z = r * a[2] + s * b[2] + t * c[2]
          if (z <= depth[k]) continue
          const i = r * a[3] + s * b[3] + t * c[3],
            j = r * a[4] + s * b[4] + t * c[4]
          if (view.bands && j % 10 > 6) continue
          depth[k] = z
          pick[k] = Math.round(j * 100) * 256 + i
          const line =
            view.grid &&
            (Math.abs(i - 4 * Math.round(i / 4)) < 0.055 ||
              Math.abs(j - 5 * Math.round(j / 5)) < 0.055)
          const f = r * a[5] + s * b[5] + t * c[5],
            g = line ? 49 : 0
          image.data[k * 4] = (det < 0 ? 31 : 246) * f + g
          image.data[k * 4 + 1] = (det < 0 ? 211 : 108) * f + g
          image.data[k * 4 + 2] = (det < 0 ? 202 : 83) * f + g
          image.data[k * 4 + 3] = 255
        }
    }
    for (let j = 0; j < M; j++)
      for (let i = 0; i < N; i++) {
        const k = j * (N + 1) + i
        triangle(vertices[k], vertices[k + 1], vertices[k + N + 1])
        triangle(vertices[k + N + 1], vertices[k + 1], vertices[k + N + 2])
      }

    ctx.putImageData(image, 0, 0)
    targets = []
    if (curves) {
      if (last !== sample.stage.time) {
        last = sample.stage.time
        arcs = intersections(last, 384)
      }
      ctx.save()
      ctx.beginPath()
      for (const arc of arcs) {
        let prev: number[] | undefined
        for (const pair of arc) {
          const p = project(rotate(pair.point)),
            [x, y, z] = p
          if (prev && Math.hypot(x - prev[0], y - prev[1]) < 60 * view.zoom) ctx.lineTo(x, y)
          else ctx.moveTo(x, y)
          if (Math.abs(pair.first.lat) <= 89.9 && Math.abs(pair.second.lat) <= 89.9)
            targets.push({ x, y, z, pair })
          prev = p
        }
      }
      ctx.strokeStyle = '#2c1b09'
      ctx.lineWidth = 6
      ctx.stroke()
      ctx.strokeStyle = '#ffd166'
      ctx.lineWidth = 3
      ctx.stroke()
      ctx.restore()
    }

    const [x, y] = project(rotate(sample.point))
    function arrow(vector: Point, color: string) {
      const [dx, dy] = rotate(vector),
        length = Math.hypot(...vector)
      if (!length || Math.hypot(dx, dy) < 1e-6) return
      ctx.save()
      ctx.translate(x, y)
      ctx.rotate(Math.atan2(dy, dx))
      const d = (90 * Math.hypot(dx, dy)) / length
      ctx.shadowColor = '#000'
      ctx.shadowBlur = 5
      ctx.strokeStyle = color
      ctx.fillStyle = color
      ctx.lineWidth = 4
      ctx.beginPath()
      ctx.moveTo(0, 0)
      ctx.lineTo(d, 0)
      ctx.stroke()
      ctx.beginPath()
      ctx.moveTo(d + 4, 0)
      ctx.lineTo(d - 10, 6)
      ctx.lineTo(d - 10, -6)
      ctx.fill()
      ctx.restore()
    }
    arrow(sample.normal, '#ffdc70')
    arrow(sample.vector, '#cfa7ff')
    ctx.beginPath()
    ctx.arc(x, y, 6, 0, 2 * Math.PI)
    ctx.fillStyle = 'white'
    ctx.fill()
    ctx.strokeStyle = '#122432'
    ctx.stroke()
    return radius
  }
  function hit(e: PointerEvent) {
    const box = canvas.getBoundingClientRect(),
      x = Math.floor(((e.clientX - box.left) * W) / box.width),
      y = Math.floor(((e.clientY - box.top) * H) / box.height),
      k = x + y * W
    if (!Number.isFinite(depth[k])) return
    return {
      lon: clamp(((pick[k] % 256) / N) * 360 - 180, -180, 180),
      lat: clamp((Math.floor(pick[k] / 256) / 100 / M) * 180 - 90, -89.9, 89.9),
    }
  }
  function crossing(e: PointerEvent) {
    const box = canvas.getBoundingClientRect(),
      x = ((e.clientX - box.left) * W) / box.width,
      y = ((e.clientY - box.top) * H) / box.height
    let best = 13,
      z = -Infinity,
      found: Crossing | undefined
    for (const t of targets) {
      const d = Math.hypot(t.x - x, t.y - y)
      if (d < best - 0.2 || (d < best && t.z > z)) {
        best = d
        found = t.pair
        z = t.z
      }
    }
    return found
  }
  return { draw, hit, view, crossing }
}
