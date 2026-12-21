import { plot } from './lab-kit.ts'
import { predict, type neighborhood } from '../tensorscript/fields/neighborhood.ts'
export type Run = ReturnType<typeof neighborhood>
export const fmt = (n: number) => (Math.abs(n) < 1e-12 ? '0' : String(+n.toPrecision(5)))
const tau = 2 * Math.PI,
  teal = '#56ead3',
  gold = '#ffcd73',
  pink = '#fd947d',
  violet = '#c1a0ff',
  grid = '#304660',
  muted = '#9eb8ce'
const loop = (n: number, fn: (t: number) => number[]) =>
  Array.from({ length: n + 1 }, (_, i) => fn(i / n))
export function neighborhoodPlot(canvas: HTMLCanvasElement, pick: (i: number, k: number) => void) {
  const { dot, line, text, clear, c } = plot(canvas, 490)
  let yaw = -0.96,
    pitch = 0.46,
    drag: number[] | undefined,
    run: Run,
    selected = 0,
    index = 0
  const coord = (e: PointerEvent) => {
    const box = canvas.getBoundingClientRect()
    return [((e.clientX - box.left) * 640) / box.width, ((e.clientY - box.top) * 490) / box.height]
  }
  canvas.onpointerdown = (e) => {
    const [x, y] = coord(e)
    if (y > 327) {
      pick(selected, Math.round(run.plan.steps * Math.max(0, Math.min(1, (x - 40) / 570))))
      return
    }
    if (x > 320) {
      const angle = (Math.atan2(161 - y, x - 480) + tau) % tau
      pick(
        Math.round((run.plan.rays * angle) / tau) % run.plan.rays,
        Math.round(run.plan.steps * Math.min(1, Math.hypot(161 - y, x - 480) / 124)),
      )
      return
    }
    drag = [x, y, yaw, pitch]
    canvas.setPointerCapture(e.pointerId)
  }
  canvas.onpointermove = (e) => {
    if (drag) {
      const [x, y] = coord(e)
      yaw = drag[2] - (x - drag[0]) * 0.012
      pitch = drag[3] + (y - drag[1]) * 0.012
      draw(run, selected, index)
    }
  }
  canvas.onpointerup = canvas.onpointercancel = () => {
    drag = undefined
  }
  let span = 1
  function draw(data: Run, i: number, k: number) {
    const { plan, fan } = data,
      { kind, steps, order, rays, radius } = plan
    if (data !== run && kind === 'chart')
      span =
        124 /
        Math.max(
          ...fan.map((a) =>
            Math.max(
              ...a.samples.map(({ point: p }) =>
                Math.hypot(p[0] - plan.center[0], p[1] - plan.center[1]),
              ),
            ),
          ),
        )
    run = data
    selected = i
    index = k
    clear()
    const ray = fan[i],
      r = ray.samples[k].r
    const project = ([x, y, z]: number[]) => {
      if (kind === 'disk') return [160 + 128 * x, 161 - 128 * y, 1]
      if (kind === 'chart')
        return [160 + span * (x - plan.center[0]), 161 - span * (y - plan.center[1]), 1]
      const a = x * Math.cos(yaw) + y * Math.sin(yaw),
        b = y * Math.cos(yaw) - x * Math.sin(yaw)
      return [
        160 + 128 * b,
        161 + 128 * (a * Math.sin(pitch) - z * Math.cos(pitch)),
        a * Math.cos(pitch) + z * Math.sin(pitch),
      ]
    }
    const circle = (x: number, size: number, color: string) =>
      line(
        loop(80, (t) => [x + size * Math.cos(tau * t), 161 + size * Math.sin(tau * t)]),
        color,
      )
    text(
      kind === 'sphere'
        ? 'S²  /  drag to orbit'
        : kind === 'disk'
          ? 'Poincaré disk'
          : 'Coordinate chart',
      16,
      20,
      muted,
    )
    text('Tangent disk  /  click to probe', 346, 20, muted)
    line(
      [
        [320, 8],
        [320, 310],
      ],
      grid,
    )
    if (kind !== 'chart') {
      dot([160, 161], 128, '#112b42')
      circle(160, 128, '#365977')
    } else
      for (let j = -4; j <= 4; j++) {
        line(
          [
            [160 + j * 31, 37],
            [160 + j * 31, 285],
          ],
          grid,
        )
        line(
          [
            [36, 161 + j * 31],
            [284, 161 + j * 31],
          ],
          grid,
        )
      }
    if (kind === 'sphere')
      for (let j = 1; j < 12; j++) {
        const a = (j * Math.PI) / 12
        const pts = loop(72, (t) =>
          project([Math.sin(a) * Math.cos(tau * t), Math.sin(a) * Math.sin(tau * t), Math.cos(a)]),
        )
        for (let n = 1; n < pts.length; n++)
          if (pts[n][2] > 0) line([pts[n - 1], pts[n]], '#23435c')
      }
    const disk = (angle: number, len: number) => [
      480 + 124 * len * Math.cos(angle),
      161 - 124 * len * Math.sin(angle),
    ]
    for (let j = 1; j <= 4; j++) circle(480, 31 * j, grid)
    for (const a of fan) {
      line([[480, 161], disk(a.angle, 1)], '#21394f')
      for (let n = 1; n <= k; n++) {
        const from = project(a.samples[n - 1].point),
          to = project(a.samples[n].point)
        c.globalAlpha = to[2] < 0 ? 0.16 : 0.58
        line([from, to], a.samples[n].j < 0 ? pink : '#69a6c7', 1.3)
      }
    }
    c.globalAlpha = 1
    function front(n: number, color: string, w: number) {
      const points = fan.map((a) => project(a.samples[n].point))
      for (let j = 0; j < rays; j++) {
        c.globalAlpha = points[j][2] < 0 ? 0.42 : 1
        line([points[j], points[(j + 1) % rays]], color, w)
      }
      c.globalAlpha = 1
    }
    for (let n = Math.ceil(steps / 8); n < k; n += Math.ceil(steps / 8)) front(n, '#417c91', 1)
    front(k, ray.samples[k].j < 0 ? pink : teal, 2.7)
    line(
      ray.samples.slice(0, k + 1).map((a) => project(a.point)),
      gold,
      2.4,
    )
    dot(project(ray.samples[0].point), 5, 'white')
    dot(project(ray.samples[k].point), 5, gold)
    circle(480, (124 * r) / radius, teal)
    line([[480, 161], disk(ray.angle, r / radius)], gold, 2.5)
    dot([480, 161], 4, 'white')
    dot(disk(ray.angle, r / radius), 5, gold)
    text('expₚ(v) · ' + fmt((i * 360) / rays) + '°', 22, 309, gold)
    text('‖v‖ = ' + fmt(r), 416, 309, gold)
    const values = ray.samples.map((s) => predict(ray.coefficients, s.r, order))
    const lo = Math.min(0, ...values, ...ray.samples.map((x) => x.j)),
      hi = Math.max(radius, ...values, ...ray.samples.map((x) => x.j))
    const chart = (s: number, y: number) => [
      40 + (570 * s) / radius,
      463 - (108 * (y - lo)) / (hi - lo),
    ]
    line([chart(0, 0), chart(radius, 0)], '#526c84')
    line([chart(0, 0), chart(radius, radius)], '#6d8aa4')
    line(
      ray.samples.map((s) => chart(s.r, s.j)),
      teal,
      2.6,
    )
    c.setLineDash([6, 4])
    line(
      values.map((v, j) => chart(ray.samples[j].r, v)),
      violet,
      2,
    )
    c.setLineDash([])
    if (ray.focus !== null) dot(chart(ray.focus, 0), 5, pink)
    line([chart(r, lo), chart(r, hi)], gold)
    dot(chart(r, ray.samples[k].j), 4, teal)
    dot(chart(r, values[k]), 3, violet)
    text('J · traced', 20, 341, teal)
    text('╌ center prediction', 164, 341, violet)
    text('flat r', 377, 341, muted)
    text('● focus', 516, 341, pink)
    text(fmt(hi), 3, 369)
    text('0', 36, 483)
    text('distance r', 276, 483)
    text(fmt(radius), 550, 483)
  }
  return {
    draw,
    reset() {
      yaw = -0.96
      pitch = 0.46
      draw(run, selected, index)
    },
  }
}
