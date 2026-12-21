import { plot } from './lab-kit.ts'
import type { covariantTaylor } from '../tensorscript/fields/covariant-taylor.ts'

type Run = ReturnType<typeof covariantTaylor>
const mint = '#61eed1',
  violet = '#bc9dff',
  gold = '#ffc76e',
  gray = '#9fb8cd',
  grid = '#2a465f'
const pi = Math.PI
export const fmt = (x: number) => String(+x.toPrecision(5))
const steps = (n: number, fn: (t: number) => number[]) =>
  Array.from({ length: n + 1 }, (_, i) => fn(i / n))

export function covariantPlot(canvas: HTMLCanvasElement) {
  const { c, line, dot, text, clear } = plot(canvas, 462)
  let yaw = pi / 2,
    pitch = 0.82,
    drag: number[] | undefined
  let last: () => void = () => {}
  canvas.onpointerdown = (e) => {
    drag = [e.clientX, e.clientY, yaw, pitch]
    canvas.setPointerCapture(e.pointerId)
  }
  canvas.onpointermove = (e) => {
    if (drag) {
      yaw = drag[2] - (e.clientX - drag[0]) * 0.012
      pitch = drag[3] + (e.clientY - drag[1]) * 0.012
      last()
    }
  }
  canvas.onpointercancel = canvas.onpointerup = () => {
    drag = undefined
  }
  function draw(run: Run, i: number, component: number) {
    last = () => draw(run, i, component)
    clear()
    const { plan, samples, alternate, coframe } = run,
      other = alternate?.samples
    const sphere = plan.metric.join(';').replace(/\s/g, '') === '1;0;sin(' + plan.vars[0] + ')^2'
    const points = [...samples, ...(other ?? [])].map((s) => s.point)
    const bounds = [0, 1].map((k) => {
      const a = points.map((p) => p[k])
      return [Math.min(...a), Math.max(...a)]
    })
    function project([x, y]: number[]) {
      if (!sphere)
        return [x, y].map((v, j) => {
          const [lo, hi] = bounds[j]
          return 155 + ((v - (lo + hi) / 2) / (hi - lo || 1)) * (j ? -208 : 226)
        })
      const a = Math.sin(x) * Math.cos(y - yaw),
        b = Math.sin(x) * Math.sin(y - yaw),
        d = Math.cos(x)
      return [
        155 + 125 * b,
        155 + 125 * (a * Math.sin(pitch) - d * Math.cos(pitch)),
        a * Math.cos(pitch) + d * Math.sin(pitch),
      ]
    }
    text(sphere ? 'S²  /  drag to orbit' : 'Chart  /  ' + plan.vars.join(', '), 12, 19, gray)
    if (sphere) {
      dot([155, 155], 125, '#102b42')
      for (let k = 0; k < 18; k++) {
        const meridian = steps(60, (t) => project([t * pi, (k * pi) / 9]))
        const latitude = steps(100, (t) => project([(k * pi) / 18, t * 2 * pi]))
        for (const points of [meridian, latitude])
          for (let j = 1; j < points.length; j++)
            if (points[j][2] > 0) line([points[j - 1], points[j]], '#2c5871', 0.8)
      }
    } else {
      for (let k = 0; k <= 6; k++) {
        line(
          [
            [42, 51 + (k * 208) / 6],
            [268, 51 + (k * 208) / 6],
          ],
          grid,
        )
        line(
          [
            [42 + (k * 226) / 6, 51],
            [42 + (k * 226) / 6, 259],
          ],
          grid,
        )
      }
      text(plan.vars[0] + ' →', 233, 282)
      text(plan.vars[1] + ' ↑', 18, 41)
    }
    function track(route: Run['samples'], color: string) {
      const pts = route.map((s) => project(s.point))
      for (let k = 1; k < pts.length; k++) {
        c.globalAlpha = (k <= i ? 1 : 0.38) * (pts[k][2] < 0 ? 0.42 : 1)
        line([pts[k - 1], pts[k]], color, k <= i ? 3 : 2)
      }
      c.globalAlpha = 1
      dot(pts[0], 5, 'white')
      dot(pts[i], 7, '#09121f')
      dot(pts[i], 5, color)
    }
    track(samples, mint)
    if (other) track(other, violet)
    line(
      [
        [308, 25],
        [308, 290],
      ],
      grid,
    )
    const s = samples[i],
      o = other?.[i]
    const rankOne = plan.slots === 'u' || plan.slots === 'd'
    if (rankOne) {
      text('At the start · orthonormal', 333, 20, gray)
      const [a, b, , d] = coframe
      const transform = ([x, y]: number[]) =>
        plan.slots === 'u' ? [a * x + b * y, d * y] : [x / a, (y - (b * x) / a) / d]
      const arrows = [samples[0].value, s.returned, s.prediction, ...(o ? [o.returned] : [])].map(
        transform,
      )
      const max = Math.max(...arrows.map((v) => Math.hypot(...v))) || 1
      const scale = 105 / max
      for (const r of [52.5, 105])
        line(
          steps(80, (t) => [470 + r * Math.cos(2 * pi * t), 154 + r * Math.sin(2 * pi * t)]),
          grid,
        )
      line(
        [
          [342, 154],
          [598, 154],
        ],
        grid,
      )
      line(
        [
          [470, 37],
          [470, 271],
        ],
        grid,
      )
      arrows.forEach(([x, y], j) => {
        const color = [gray, mint, gold, violet][j],
          X = 470 + scale * x,
          Y = 154 - scale * y
        if (!x && !y) return
        if (j === 2) c.setLineDash([5, 4])
        line(
          [
            [470, 154],
            [X, Y],
          ],
          color,
          j === 1 ? 4 : 2,
        )
        c.setLineDash([])
        const angle = Math.atan2(-y, x)
        for (const sign of [-1, 1])
          line(
            [
              [X, Y],
              [X - 10 * Math.cos(angle + sign * 0.45), Y - 10 * Math.sin(angle + sign * 0.45)],
            ],
            color,
            2,
          )
      })
      dot([470, 154], 3, 'white')
      text('Outer radius ' + fmt(max), 347, 286)
    } else {
      text('Base components · row-major', 330, 20, gray)
      const rows = [s.returned, s.prediction, ...(o ? [o.returned] : [])]
      const peak = Math.max(...rows.flat().map(Math.abs)) || 1
      rows.forEach((r, k) => {
        const y = 62 + 82 * k
        text(['Returned', 'Taylor', 'Detour'][k], 330, y - 7, [mint, gold, violet][k])
        r.forEach((x, j) => {
          const w = 280 / r.length
          c.fillStyle = x < 0 ? '#fc9963' : '#51e1c8'
          c.globalAlpha = 0.15 + (0.85 * Math.abs(x)) / peak
          c.fillRect(330 + j * w, y, w - 2, 23)
          c.globalAlpha = 1
          if (j === component) {
            c.strokeStyle = 'white'
            c.strokeRect(330 + j * w, y, w - 2, 23)
          }
        })
        text(fmt(r[component]), 330, y + 41)
      })
    }
    text('Returned component ' + (component + 1) + '  ·  t = ' + fmt(s.t), 18, 320)
    const values = [...samples, ...(other ?? [])].flatMap((x) => [
      x.returned[component],
      x.prediction[component],
    ])
    const peak = Math.max(...values.map(Math.abs)) || 1
    line(
      [
        [30, 385],
        [610, 385],
      ],
      grid,
    )
    const curve = (row: Run['samples'], key: 'returned' | 'prediction', color: string) => {
      if (key === 'prediction') c.setLineDash([5, 4])
      line(
        row.map((p, k) => [30 + (k / plan.steps) * 580, 385 - (47 * p[key][component]) / peak]),
        color,
        2,
      )
      c.setLineDash([])
    }
    curve(samples, 'returned', mint)
    curve(samples, 'prediction', gold)
    if (other) {
      curve(other, 'returned', violet)
      curve(other, 'prediction', '#ed9dbc')
    }
    const x = 30 + (580 * i) / plan.steps
    line(
      [
        [x, 330],
        [x, 436],
      ],
      gray,
    )
    dot([x, 385 - (47 * s.returned[component]) / peak], 4, mint)
    text('0', 26, 455)
    text('±' + fmt(peak), 260, 455)
    text(fmt(plan.range), 544, 455)
  }
  return {
    draw,
    reset() {
      yaw = pi / 2
      pitch = 0.82
      last()
    },
  }
}
