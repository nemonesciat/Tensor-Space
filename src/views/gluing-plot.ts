import { plot } from './lab-kit.ts'
import { gluingProbe, resolvedField, type glueFields } from '../tensorscript/fields/gluing.ts'
export type Region = ReturnType<typeof glueFields>
const colors = [
  '#0b1726',
  '#155355',
  '#47396b',
  '#237b78',
  '#754c25',
  '#237b78',
  '#237b78',
  '#359c90',
]
const keys = ['#6df6d8', '#c4a1ff', '#ffd078']
const pi = Math.PI
export function gluingPlot(
  canvas: HTMLCanvasElement,
  select: (p: number[]) => void,
  move: (i: number, p: number[]) => void,
) {
  const { c, line, text, dot, clear } = plot(canvas, 425)
  let drag = -1,
    run: Region,
    h = pi
  const screen = ([x, y]: number[]) => [320 + (x * 300) / pi, 181 - (y * 150) / h]
  function coord(e: PointerEvent) {
    const b = canvas.getBoundingClientRect()
    return [(640 * (e.clientX - b.left)) / b.width, (425 * (e.clientY - b.top)) / b.height]
  }
  const world = ([x, y]: number[]) => [
    pi * Math.min(1, Math.max(-1, (x - 320) / 300)),
    h * Math.min(1, Math.max(-1, (181 - y) / 150)),
  ]
  canvas.onpointerdown = (e) => {
    const [x, y] = coord(e)
    if (y < 31 || y > 331 || x < 20 || x > 620) return
    drag = run.plan.centers.findIndex((p) => {
      const [a, b] = screen(p)
      return Math.hypot(x - a, y - b) < 15
    })
    if (drag < 0) {
      select(world([x, y]))
      return
    }
    canvas.setPointerCapture(e.pointerId)
  }
  canvas.onpointermove = (e) => {
    if (drag >= 0) move(drag, world(coord(e)))
  }
  canvas.onpointerup = canvas.onpointercancel = () => {
    drag = -1
  }
  return (r: Region, point: number[], glyphs: boolean) => {
    run = r
    clear()
    h = run.plan.surface === 'sphere' ? pi / 2 : pi
    const { width, height, plan, cells } = run,
      w = 600 / width,
      b = 300 / height
    const peak = Math.max(...run.pairs.map((p) => p.maximum))
    text(
      plan.surface === 'sphere'
        ? 'UNIT SPHERE   /   longitude × latitude'
        : 'FLAT TORUS   /   periodic edges',
      20,
      20,
    )
    text(width + ' × ' + height + ' samples', 478, 20)
    for (let i = 0; i < cells.length; i++) {
      const x = i % width,
        y = Math.floor(i / width),
        s = cells[i]
      c.fillStyle = colors[s.mask]
      c.fillRect(20 + w * x, 31 + b * y, w + 0.4, b + 0.4)
      if (s.gap > 1e-10) {
        c.fillStyle = 'rgba(255,88,76,' + (0.25 + 0.75 * Math.sqrt(s.gap / peak)) + ')'
        c.fillRect(20 + w * x, 31 + b * y, w + 0.4, b + 0.4)
      }
    }
    for (let j = 0; j <= 12; j++) {
      const x = 20 + j * 50,
        y = 31 + j * 25
      line(
        [
          [x, 31],
          [x, 331],
        ],
        '#a2c7ee22',
      )
      if (j % 2 === 0)
        line(
          [
            [20, y],
            [620, y],
          ],
          '#a2c7ee22',
        )
    }
    if (glyphs && run.output) {
      const samples = []
      for (let i = 0; i < 18; i++)
        for (let j = 0; j < 9; j++) {
          const x = 20 + ((i + 0.5) * 600) / 18,
            y = 31 + ((j + 0.5) * 300) / 9
          const m = resolvedField(run, world([x, y]))
          if (m) samples.push({ x, y, m })
        }
      const scale = 13 / Math.max(1e-12, ...samples.map((s) => Math.hypot(...s.m)))
      for (const { x, y, m } of samples) {
        const tip = (a: number, t: number) => [
          x + scale * (a * m[0] + t * m[1]),
          y - scale * (a * m[2] + t * m[3]),
        ]
        line(
          Array.from({ length: 25 }, (_, i) =>
            tip(Math.cos((i * pi) / 12), Math.sin((i * pi) / 12)),
          ),
          '#e4fffaad',
          1.1,
        )
        line([[x, y], tip(1, 0)], '#ffe49f', 1.5)
      }
    }
    plan.centers.forEach((p, i) => {
      const xy = screen(p)
      dot(xy, 14, '#0a1524')
      dot(xy, 11, keys[i])
      text('ABC'[i], xy[0] - 4, xy[1] + 5, '#061120')
    })
    const [x, y] = screen(point)
    dot([x, y], 7, '#071422')
    dot([x, y], 4, 'white')
    for (const [i, s] of ['A', 'B', 'C', 'Overlap', 'Gap > 10⁻¹⁰'].entries()) {
      const pos = [27, 86, 145, 212, 360][i]
      dot([pos, 357], 5, [...keys, '#359c90', '#ff6758'][i])
      text(s, pos + 12, 362)
    }
    const count = gluingProbe(plan, point).values.filter(Boolean).length
    text(count + ' charts here', 500, 362)
    text(
      glyphs && run.output
        ? 'Ellipses show the output on unit circles · gold = first column'
        : 'Drag centers  ·  click the map to inspect a point',
      20,
      398,
    )
  }
}
