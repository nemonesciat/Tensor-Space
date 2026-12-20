import { initialAtlas, visit } from '../geometry/atlas.ts'
import type { Run } from '../geometry/dynamic.ts'
import type { UV } from '../tensorscript/fields/paths.ts'
import { mesh, scene, line, label, dot, type SurfaceScene, camera } from './living-plot.ts'

type C = CanvasRenderingContext2D
export function stage(run: Run, done: number, cam: ReturnType<typeof camera>, ctx: C) {
  const marks = done ? run.legs[done - 1].after.stamps! : []
  const points = run.s.path
  const a: SurfaceScene = {
    p: {
      atlas: { ...initialAtlas(), tiles: [marks], joins: [], route: [visit(0)] },
      tiles: points.map(() => 0),
      paths: {},
    },
    s: { points, left: 7, right: 7 },
    side: 'right',
    wires: points.map((from, i) => ({
      e: { id: String(i) },
      legs: [{ from, to: points[(i + 1) % points.length], tile: 0 }],
    })),
  }
  const view = scene(a, mesh(a, 0), cam, ctx, String(done % points.length))
  view.nodes.forEach((p, i) => {
    dot(ctx, p, 5, '#f8e2ab')
    label(ctx, [p[0], p[1] + 21], String(i + 1), '#ffe8c2')
  })
  return view
}
const mint = '#62ffdb',
  gold = '#ffb968',
  violet = '#c69dff'
export function markers(
  ctx: C,
  view: ReturnType<typeof stage>,
  a: ReturnType<Run['read']>,
  control: ReturnType<Run['read']>,
  offset: number,
) {
  const point = a.site.point,
    pos = view.at(0, point),
    axes = view.model.tangent(0, point)
  const base = view.model.point(0, point)
  function arrow(d: number[], color: string) {
    const x = d[offset],
      y = d[offset + 1],
      k = 68 / (view.scale * Math.max(1e-12, Math.hypot(...d)))
    const tip = view.xy(
      base
        .clone()
        .addScaledVector(axes.u, k * x)
        .addScaledVector(axes.v, k * y),
    )
    const angle = Math.atan2(tip[1] - pos[1], tip[0] - pos[0])
    line(ctx, [pos, tip], color, 3.7)
    if (Math.hypot(pos[0] - tip[0], pos[1] - tip[1]) > 6)
      for (const dt of [-0.47, 0.47])
        line(
          ctx,
          [tip, [tip[0] - 11 * Math.cos(angle + dt), tip[1] - 11 * Math.sin(angle + dt)]],
          color,
          3,
        )
  }
  ctx.setLineDash([6, 4])
  arrow(control.value.data, violet)
  ctx.setLineDash([])
  arrow(a.value.data, mint)
  dot(ctx, pos, 6, 'white')
  label(ctx, [116, 34], 'Transported row', mint)
  label(ctx, [116, 56], 'Control row', violet)
  const state = a.done > a.index ? a.leg.info.next : a.leg.info.state
  const center: UV = [910, 112]
  ctx.strokeStyle = '#617893'
  ctx.lineWidth = 1
  ctx.beginPath()
  ctx.arc(...center, 61, 0, Math.PI * 2)
  ctx.stroke()
  for (const [x, y, color] of [
    [Math.cos(state.t), Math.sin(state.t), mint],
    [state.x / 1.5, state.y / 1.5, gold],
  ] as const) {
    const end: UV = [center[0] + 61 * x, center[1] - 61 * y]
    line(ctx, [center, end], color, 2.7)
    dot(ctx, end, 4, color)
  }
  label(ctx, [910, 197], 'u · phase', mint)
  label(ctx, [910, 218], 'w / 1.5 · memory', gold)
}
export function timeline(ctx: C, r: Run, ref: Run, tick: number) {
  ctx.clearRect(0, 0, 1020, 126)
  const width = 976 / r.s.ticks
  line(
    ctx,
    [
      [22, 62],
      [998, 62],
    ],
    '#45647f',
    1,
  )
  r.legs.forEach((leg, i) => {
    const h = leg.info.strength * 77
    ctx.fillStyle = h >= 0 ? mint : gold
    ctx.globalAlpha = i < tick ? 0.8 : 0.24
    ctx.fillRect(24 + i * width, 62 - h, width - 4, h)
    ctx.globalAlpha = 1
    label(ctx, [22 + (i + 0.5) * width, 120], String(i + 1), '#9db5c8', 11)
  })
  const gap: UV[] = r.legs.map(({ end }, i) => {
    const d = ref.legs[i].end.data
    const rel = Math.hypot(...d.map((x, j) => x - end.data[j])) / Math.max(1e-12, Math.hypot(...d))
    return [22 + (i + 1) * width, 101 - Math.min(2, rel) * 44]
  })
  line(ctx, [[22, 101], ...gap], violet, 2.4)
  const x = 22 + tick * width
  line(
    ctx,
    [
      [x, 4],
      [x, 106],
    ],
    '#ffffff',
    2,
  )
}
