import { initialAtlas, visit } from '../geometry/atlas.ts'
import type { Experiment } from '../geometry/shared.ts'
import type { UV } from '../tensorscript/fields/paths.ts'
import { camera, scene, mesh, dot, line, label, type SurfaceScene } from './living-plot.ts'
type C = CanvasRenderingContext2D
const colors = ['#5dffcf', '#ffb052', '#d6a2ff']
export function ground(c: C, r: Experiment, i: number, cam: ReturnType<typeof camera>) {
  const a: SurfaceScene = {
    p: {
      atlas: {
        ...initialAtlas(),
        tiles: [r.live.frames[i].metric.stamps!],
        joins: [],
        route: [visit(0)],
      },
      tiles: [],
      paths: {},
    },
    s: { points: [], left: 7, right: 7 },
    side: 'right',
    wires: [],
  }
  return scene(a, mesh(a, 0), cam, c, '')
}
export function paint(c: C, chart: C, r: Experiment, t: number, v: ReturnType<typeof ground>) {
  const i = Math.floor(t)
  for (const run of [r.ref, r.live]) {
    const ghost = run === r.ref
    run.read(t).forEach(({ point, data }, j) => {
      const color = colors[j],
        p = v.at(0, point)
      c.globalAlpha = ghost ? 0.62 : 1
      c.setLineDash(ghost ? [5, 6] : [])
      for (let k = 0; k <= i; k++) {
        const a = run.frames[k].agents[j].site!.point,
          b = k === i ? point : run.frames[k + 1].agents[j].site!.point
        const trail = Array.from({ length: 17 }, (_, l) =>
          v.at(0, [a[0] + ((b[0] - a[0]) * l) / 16, a[1] + ((b[1] - a[1]) * l) / 16]),
        )
        line(c, trail, color, ghost ? 2 : 3.5)
        if (!ghost) dot(c, trail[0], 3, color)
      }
      c.setLineDash([])
      dot(c, p, ghost ? 4 : 7, color)
      c.globalAlpha = 1
      if (ghost) return
      const axes = v.model.tangent(0, point),
        base = v.model.point(0, point)
      const tip = v.xy(
        base
          .clone()
          .addScaledVector(axes.u, (data[0] * 55) / v.scale)
          .addScaledVector(axes.v, (data[1] * 55) / v.scale),
      )
      line(c, [p, tip], color, 3)
      const angle = Math.atan2(tip[1] - p[1], tip[0] - p[0])
      for (const d of [-0.5, 0.5])
        line(
          c,
          [tip, [tip[0] - 11 * Math.cos(angle + d), tip[1] - 11 * Math.sin(angle + d)]],
          color,
          3,
        )
      label(c, [p[0], p[1] - 17], run.names[j], color, 17)
      label(c, [80, 34 + 26 * j], run.names[j] + '  ' + r.rows[i][j].strength.toFixed(3), color)
    })
  }
  label(c, [905, 34], 'Round ' + i + ' / ' + r.live.rounds, '#e1f2ff')
  chart.clearRect(0, 0, 1020, 126)
  const peak = Math.max(0.001, ...r.rows.flat().map((x) => x.gap))
  const x = (k: number) => 70 + (k * 922) / r.live.rounds
  for (let k = 0; k <= r.live.rounds; k++) {
    line(
      chart,
      [
        [x(k), 13],
        [x(k), 95],
      ],
      '#36526a',
      1,
    )
    label(chart, [x(k), 114], String(k), '#9fbad3', 12)
  }
  label(chart, [33, 17], peak.toFixed(3), '#bad8ef', 12)
  label(chart, [33, 96], '0', '#bad8ef', 12)
  r.live.names.forEach((_, j) => {
    const path = r.rows.map((a, k): UV => [x(k), 95 - (80 * a[j].gap) / peak])
    line(chart, path, colors[j], 2.5)
    dot(chart, path[i], 5, colors[j])
  })
  line(
    chart,
    [
      [x(t), 5],
      [x(t), 98],
    ],
    '#fff',
    1.5,
  )
}
