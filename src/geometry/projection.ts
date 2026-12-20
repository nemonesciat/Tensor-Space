import {
  apply,
  compose,
  coordinates,
  determinant,
  fieldInfo,
  I,
  integral,
  principal,
  pullback,
  torus,
  type M,
  type V,
} from '../algebra/spaces.ts'
import type { Tensor } from '../algebra/math.ts'
export const targets = [
  'Sphere',
  'Grid',
  'Cube',
  'Plane',
  'Basis',
  'Metric',
  'Integers',
  'Finite field',
  'Torus',
  'Periodic square',
]
export type View = {
  target: string
  p: number
  yaw: number
  pitch: number
  zoom: number
  probe: number
}
export const camera = (target: string, p = 2): View => ({
  target,
  p,
  yaw: -0.54,
  pitch: 0.39,
  zoom: 1,
  probe: -1,
})
export const fmtN = (x: number) => String(+x.toPrecision(4))
const tau = Math.PI * 2,
  cyan = '#59ead3',
  orange = '#ffbc72',
  violet = '#bc9cff',
  ghost = '#9dabca50',
  blue = '#65bafa'
const seq = (n: number) => Array.from({ length: n }, (_, i) => i)
const unit = (u: number, v: number) => [
  Math.cos(u) * Math.cos(v),
  Math.sin(v),
  Math.sin(u) * Math.cos(v),
]
export function draw(
  canvas: HTMLCanvasElement,
  v: View,
  steps: Tensor[],
  basis: M,
  g: M,
  overlay: boolean,
  density: number,
) {
  const w = canvas.clientWidth,
    h = canvas.clientHeight,
    d = Math.min(2, devicePixelRatio)
  if (!w || !h) return ''
  canvas.width = w * d
  canvas.height = h * d
  const ctx = canvas.getContext('2d')!
  ctx.scale(d, d)
  const kind = v.target,
    finite = kind === 'Finite field',
    flat = kind === 'Periodic square',
    periodic = flat || kind === 'Torus'
  const a = compose(steps, finite ? v.p : 0)
  const A = kind === 'Basis' ? coordinates(a, basis) : a
  if (kind === 'Integers' || periodic) {
    steps.forEach((step) => {
      const b = integral(compose([step]))
      if (periodic) torus(b, 0, 0)
    })
    integral(A)
  }
  const c = Math.cos(v.yaw),
    s = Math.sin(v.yaw),
    b = Math.cos(v.pitch),
    t = Math.sin(v.pitch)
  let radius = 1,
    info = ''
  const project = ([x, y, z]: V) => {
    const k = (Math.min(w, h) * 0.415 * v.zoom) / radius
    return [
      w / 2 + k * (flat ? x : c * x + s * z),
      h / 2 - k * (flat ? y : b * y - t * (c * z - s * x)),
      t * y + b * (c * z - s * x),
    ]
  }
  function path(points: V[], color: string, width = 1) {
    ctx.beginPath()
    for (const q of points) {
      const [x, y] = project(q)
      ctx.lineTo(x, y)
    }
    ctx.lineWidth = width
    ctx.strokeStyle = color
    ctx.stroke()
  }
  const curve = (f: (u: number) => V, color: string, n = 64, width = 1) =>
    path(
      seq(n + 1).map((i) => f(i / n)),
      color,
      width,
    )
  const dots: { q: V; r: number; color: string }[] = []
  function point(q: V, color: string, r = 3) {
    dots.push({ q: project(q), r, color })
  }
  function axes() {
    for (const i of seq(3)) {
      const q = I[i].map((x) => x * radius * 0.94)
      path([q.map((x) => -x), q], '#899dbb42')
      const [x, y] = project(q)
      ctx.fillStyle = '#aabdd8'
      ctx.font = '11px Consolas'
      ctx.fillText('xyz'[i], x + 3, y - 3)
    }
  }
  if (finite) {
    const p = v.p,
      F = fieldInfo(A, p),
      center = (p - 1) / 2
    radius = Math.max(1, center * 1.55)
    axes()
    const seen = new Set<string>()
    for (const i of seq(p))
      for (const j of seq(p))
        for (const k of seq(p)) {
          const q = [i, j, k],
            out = apply(A, q).map((x) => (x % p) - center)
          if (overlay)
            point(
              q.map((x) => x - center),
              '#90a8c655',
              Math.max(1, 5 / p),
            )
          if (!seen.has(out.join())) point(out, cyan, Math.max(1.75, Math.min(6, 13 / p)))
          seen.add(out.join())
        }
    info =
      'Rank ' +
      F.rank +
      '   ·   ' +
      F.size +
      ' / ' +
      p ** 3 +
      ' points   ·   ' +
      F.fiber +
      (F.fiber === 1 ? ' preimage each' : ' preimages each')
  } else if (periodic) {
    if (Math.max(...A.slice(0, 2).flatMap((r) => r.slice(0, 2).map(Math.abs))) > 100)
      throw Error('Winding too dense to display. Use smaller coefficients.')
    const loc = (u: number, v: number) =>
      flat
        ? [2 * u - 1, 2 * v - 1, 0]
        : [
            (0.76 + 0.29 * Math.cos(tau * v)) * Math.cos(tau * u),
            0.29 * Math.sin(tau * v),
            (0.76 + 0.29 * Math.cos(tau * v)) * Math.sin(tau * u),
          ]
    for (const i of seq(17)) {
      curve((u) => loc(u, i / 16), '#89abcb52')
      curve((u) => loc(i / 16, u), '#89abcb52')
    }
    for (const j of seq(2)) {
      const color = j ? orange : cyan
      const track = (u: number, m: M) => {
        const [x, y] = torus(m, j ? 0.18 : u, j ? u : 0.23)
        return loc(x, y)
      }
      if (overlay) curve((u) => track(0.999999 * u, I), ghost, 120, 3)
      const n = Math.min(4000, 240 * (1 + Math.max(...A.flat().map(Math.abs))))
      for (const i of seq(n)) point(track(i / n, A), color + 'ae', 1.1)
      point(track(0.06, A), color, 4)
    }
    info =
      'Winding (' +
      A[0][0] +
      ', ' +
      A[1][0] +
      ')  ·  (' +
      A[0][1] +
      ', ' +
      A[1][1] +
      ')   ·   degree ' +
      (A[0][0] * A[1][1] - A[0][1] * A[1][0])
  } else if (kind === 'Metric') {
    const H = pullback(g, A)
    const data = principal(H)
    radius = 2.7
    axes()
    function surface(m: M, ref: boolean) {
      const { values: l, frame } = principal(m)
      const pos = l.findIndex((x) => x > 0),
        neg = l.findIndex((x) => x < 0)
      const color = ref ? ghost : violet
      // Solve the level equation in principal coordinates, clipping far branches.
      const mesh = (axis: number, level: number, col: string) => {
        const j = (axis + 1) % 3,
          k = (axis + 2) % 3
        for (const swap of [true, false])
          for (const sign of [-1, 1])
            for (const i of seq(23)) {
              let points: V[] = []
              const flush = () => {
                if (points.length > 1) path(points, col)
                points = []
              }
              for (const u of seq(121)) {
                const q = [0, 0, 0]
                q[swap ? j : k] = (i - 11) * 0.2
                q[swap ? k : j] = (u - 60) * 0.04
                const r = (level - l[j] * q[j] ** 2 - l[k] * q[k] ** 2) / l[axis]
                if (r < 0 || r > 6.25) {
                  flush()
                  continue
                }
                q[axis] = sign * Math.sqrt(r)
                if (Math.hypot(...q) > 2.64) {
                  flush()
                  continue
                }
                points.push(apply(frame, q))
              }
              flush()
            }
      }
      if (pos >= 0) mesh(pos, 1, ref ? ghost : cyan + 'b5')
      if (neg >= 0) mesh(neg, -1, ref ? ghost : orange + 'aa')
      if (pos >= 0 && neg >= 0) mesh(pos, 0, color + '')
    }
    if (overlay) surface(g, true)
    surface(H, false)
    info =
      'AᵀgA   ·   (+, −, 0) = (' +
      data.signature.join(', ') +
      ')   ·   ' +
      (data.values.every((x) => !x) ? 'zero form' : '±1 shells / null cone')
  } else {
    const grid = kind === 'Grid' || kind === 'Integers',
      cube = kind === 'Cube',
      plane = kind === 'Plane'
    const n = kind === 'Integers' ? Math.min(4, density) : density
    const corners = seq(8).map((i) => [i & 1 ? 1 : -1, i & 2 ? 1 : -1, plane ? 0 : i & 4 ? 1 : -1])
    radius =
      Math.max(1, ...corners.map((q) => Math.hypot(...apply(A, q)))) *
      (grid || cube || plane ? 1 : 0.82)
    if (overlay) radius = Math.max(radius, grid || cube || plane ? 1.72 : 1.2)
    axes()
    function shape(m: M, ref: boolean) {
      const f = (q: V) => apply(m, q)
      const ink = ref ? ghost : cyan + 'af'
      if (grid || cube || plane) {
        const steps = cube ? [-1, 1] : seq(2 * n + 1).map((j) => (j - n) / n)
        for (const i of seq(plane ? 2 : 3))
          for (const j of steps)
            for (const k of plane ? [0] : steps) {
              const at = (x: number) => {
                const q = [0, 0, 0]
                q[i] = x
                q[(i + 1) % 3] = j
                q[(i + 2) % 3] = k
                if (plane) {
                  q[1 - i] = j
                  q[2] = 0
                }
                return f(q)
              }
              path([at(-1), at(1)], ref ? ghost : cube || plane ? ink : cyan + '42', cube ? 1.8 : 1)
              if (kind === 'Integers' && !i)
                for (const u of steps) point(at(u), ref ? '#8297af6a' : orange, ref ? 1.4 : 2.3)
            }
      } else {
        for (const i of seq(4 * n)) {
          curve((u) => f(unit((i * Math.PI) / (4 * n), u * tau)), ink)
          curve((u) => f(unit(u * tau, (i / (4 * n) - 0.5) * Math.PI)), ref ? ghost : blue + 'a5')
        }
      }
      if (!ref)
        for (const i of seq(plane ? 2 : 3)) {
          const col = [cyan, orange, violet][i],
            q = f(I[i])
          path([[0, 0, 0], q], col, 2.4)
          point(q, col, 4)
        }
    }
    if (overlay) shape(I, true)
    shape(A, false)
    const D = determinant(A)
    info =
      kind === 'Integers'
        ? 'Index ' + (D ? Math.abs(D) : '∞') + '  ·  sample [−' + n + ', ' + n + ']³'
        : kind === 'Basis'
          ? 'P⁻¹AP   ' + A.map((r) => r.map(fmtN).join(' ')).join('  /  ')
          : 'det A = ' +
            fmtN(D) +
            '   ·   ' +
            (D < 0 ? 'orientation reversed' : D ? 'orientation preserved' : 'singular')
  }
  dots.sort((a, b) => a.q[2] - b.q[2])
  for (const {
    q: [x, y],
    r,
    color,
  } of dots) {
    ctx.beginPath()
    ctx.fillStyle = color
    ctx.arc(x, y, r, 0, tau)
    ctx.fill()
  }
  return info
}
