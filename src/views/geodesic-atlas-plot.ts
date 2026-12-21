import { plot } from './lab-kit.ts'
import {
  chartDistance,
  wrapAngle,
  type geodesicAtlas,
} from '../tensorscript/fields/geodesic-atlas.ts'
import { sphereFrame } from '../tensorscript/fields/neighborhood.ts'

export type Study = ReturnType<typeof geodesicAtlas>
const pi = Math.PI,
  colors = ['#62e8d4', '#ba99ff', '#ffbd68'],
  rose = '#ff808d'
const nodes = [
  [95, 451],
  [320, 392],
  [545, 451],
]
export function atlasPlot(
  canvas: HTMLCanvasElement,
  move: (id: number, p: number[]) => void,
  toggle: (edge: string) => void,
) {
  const { c, dot, text, line, clear } = plot(canvas, 510)
  let study: Study,
    drag = -1,
    h = pi / 2
  const xy = ([u, v]: number[]) => [320 + (292 * u) / pi, 182 - (146 * v) / h]
  function pointer(e: PointerEvent) {
    const box = canvas.getBoundingClientRect()
    return [((e.clientX - box.left) * 640) / box.width, ((e.clientY - box.top) * 510) / box.height]
  }
  function dragTo([x, y]: number[]) {
    move(drag, [
      Math.max(-1, Math.min(1, (x - 320) / 292)) * pi,
      Math.max(-1, Math.min(1, (182 - y) / 146)) * h,
    ])
  }
  canvas.onpointerdown = (e) => {
    const [x, y] = pointer(e)
    if (y > 359) {
      for (const [edge, u, v] of [
        ['AB', 207, 418],
        ['BC', 433, 418],
        ['AC', 320, 451],
      ] as const)
        if (Math.abs(x - u) < 52 && Math.abs(y - v) < 17) {
          toggle(edge)
          return
        }
      return
    }
    if (x < 18 || x > 622 || y < 26 || y > 338) return
    drag = study.plan.centers.findIndex((p) => {
      const [a, b] = xy(p)
      return Math.hypot(a - x, b - y) < 16
    })
    canvas.setPointerCapture(e.pointerId)
    if (drag < 0) {
      drag = 3
      dragTo([x, y])
    }
  }
  canvas.onpointermove = (e) => {
    if (drag >= 0) dragTo(pointer(e))
  }
  canvas.onpointerup = canvas.onpointercancel = () => {
    drag = -1
  }
  function draw(run: Study) {
    study = run
    const { surface, probe, centers, radius, seams } = run.plan
    const sphere = surface === 'sphere'
    h = sphere ? pi / 2 : pi
    clear()
    text(
      sphere ? 'UNIT SPHERE  /  longitude × latitude' : 'FLAT TORUS  /  opposite edges identified',
      24,
      20,
    )
    text('A cut locus', 504, 20, rose)
    const fills = [
      '#0c1727',
      '#164042',
      '#302953',
      '#28536a',
      '#543726',
      '#565539',
      '#604059',
      '#66818a',
    ]
    c.save()
    c.beginPath()
    c.rect(28, 36, 584, 292)
    c.clip()
    for (let j = 0; j < 73; j++)
      for (let i = 0; i < 146; i++) {
        const p = [pi * ((i + 0.5) / 73 - 1), h * (1 - (j + 0.5) / 36.5)]
        let mask = 0
        centers.forEach((o, k) => {
          if (chartDistance(surface, o, p) < radius) mask |= 1 << k
        })
        c.fillStyle = fills[mask]
        c.fillRect(28 + 4 * i, 36 + 4 * j, 4, 4)
      }
    for (let i = 0; i <= 12; i++) {
      const x = 28 + (584 * i) / 12,
        y = 36 + (292 * i) / 12
      line(
        [
          [x, 36],
          [x, 328],
        ],
        '#b2dae326',
      )
      if (i % 2 === 0)
        line(
          [
            [28, y],
            [612, y],
          ],
          '#b2dae326',
        )
    }
    const [cx, cy] = centers[0],
      cut = xy([wrapAngle(cx + pi), sphere ? -cy : wrapAngle(cy + pi)])
    if (sphere) {
      dot(cut, 7, rose)
      dot(cut, 4, '#111c30')
    } else {
      c.setLineDash([5, 4])
      line(
        [
          [cut[0], 36],
          [cut[0], 328],
        ],
        rose,
        2,
      )
      line(
        [
          [28, cut[1]],
          [612, cut[1]],
        ],
        rose,
        2,
      )
      c.setLineDash([])
    }
    centers.forEach((center, i) => {
      const [o, e, n] = sphereFrame(center)
      function ray(angle: number, r: number) {
        if (!sphere)
          return xy([
            wrapAngle(center[0] + r * Math.cos(angle)),
            wrapAngle(center[1] + r * Math.sin(angle)),
          ])
        const [x, y, z] = o.map(
          (v, k) =>
            v * Math.cos(r) + (e[k] * Math.cos(angle) + n[k] * Math.sin(angle)) * Math.sin(r),
        )
        return xy([Math.atan2(y, x), Math.atan2(z, Math.hypot(x, y))])
      }
      function curve(fn: (t: number) => number[], color: string, width: number) {
        c.beginPath()
        let prev: number[] = []
        for (let j = 0; j <= 160; j++) {
          const [x, y] = fn(j / 160)
          if (!prev.length || Math.abs(x - prev[0]) > 292 || Math.abs(y - prev[1]) > 146)
            c.moveTo(x, y)
          else c.lineTo(x, y)
          prev = [x, y]
        }
        c.strokeStyle = color
        c.lineWidth = width
        c.stroke()
      }
      curve((t) => ray(2 * pi * t, radius), colors[i], 1.8)
      const chart = run.charts[i]
      const angles = chart.paths.length
        ? chart.paths.map(([x, y]) => Math.atan2(y, x))
        : Array.from({ length: 12 }, (_, j) => (j * pi) / 6)
      if (i === 0 || chart.active)
        for (const angle of angles)
          curve((t) => ray(angle, t * chart.distance), angles.length > 1 ? rose : colors[i], 2.2)
    })
    c.restore()
    function badge(p: number[], i: number) {
      dot(p, 14, '#0a1524')
      dot(p, 12, colors[i])
      text('ABC'[i], p[0] - 4, p[1] + 5, '#091729')
    }
    centers.forEach((p, i) => badge(xy(p), i))
    dot(xy(probe), 7, '#111b2c')
    dot(xy(probe), 4.5, 'white')
    text('Drag centers  ·  click to probe  ·  click seams below to cut or glue', 28, 351)
    for (const [edge, a, b] of [
      ['AB', 0, 1],
      ['BC', 1, 2],
      ['AC', 0, 2],
    ] as const) {
      const enabled = seams.includes(edge),
        active = !!run.transitions[edge]
      const color = active ? '#75eed7' : enabled ? '#f8b660' : '#8695a9'
      if (!active) c.setLineDash([5, 5])
      line([nodes[a], nodes[b]], color, 2)
      c.setLineDash([])
      const x = (nodes[a][0] + nodes[b][0]) / 2,
        y = (nodes[a][1] + nodes[b][1]) / 2
      c.fillStyle = '#102236'
      c.fillRect(x - 46, y - 14, 92, 28)
      text(edge + (active ? ' · cut' : enabled ? ' · idle' : ' · glue'), x - 37, y + 5, color)
    }
    nodes.forEach((p, i) => {
      badge(p, i)
      text(run.charts[i].active ? 'in' : 'out', p[0] - 11, p[1] + 29)
    })
    text(
      run.route ? 'Resolved route  ' + run.route : 'No active route',
      205,
      498,
      run.result?.compatible ? '#75eed7' : rose,
    )
  }
  return draw
}

export function tensorPlot(
  canvas: HTMLCanvasElement,
  edit: (i: number, x: number, y: number) => void,
) {
  const { dot, line, text, clear } = plot(canvas, 200)
  let scale = 32,
    drag = -1
  function coords(e: PointerEvent) {
    const box = canvas.getBoundingClientRect()
    return [
      ((640 * (e.clientX - box.left)) / box.width - 160) / scale,
      (111 - (200 * (e.clientY - box.top)) / box.height) / scale,
    ]
  }
  let tensor: number[] = []
  canvas.onpointerdown = (e) => {
    const [x, y] = coords(e)
    const d = [0, 1].map((i) => Math.hypot(x - tensor[i], y - tensor[i + 2]) * scale)
    if (Math.min(...d) > 18) return
    drag = e.shiftKey ? 1 : d[0] <= d[1] ? 0 : 1
    canvas.setPointerCapture(e.pointerId)
  }
  canvas.onpointermove = (e) => {
    if (drag < 0) return
    const [x, y] = coords(e).map((a) => Math.max(-1e6, Math.min(1e6, Math.round(a * 100) / 100)))
    edit(drag, x, y)
  }
  canvas.onpointerup = canvas.onpointercancel = () => {
    drag = -1
  }
  return (run: Study) => {
    clear()
    tensor = run.plan.tensor
    const result = run.result?.tensor
    if (drag < 0)
      scale = 73 / Math.max(2.3, ...tensor.map(Math.abs), ...(result ?? []).map(Math.abs))
    text('A  /  drag column tips', 45, 20, colors[0])
    text('C  /  transformed columns', 366, 20, colors[2])
    line(
      [
        [320, 8],
        [320, 192],
      ],
      '#38546c',
    )
    for (const [k, m] of [tensor, result].entries()) {
      const x = 160 + 320 * k
      if (!m) {
        text('No route', 445, 115)
        continue
      }
      line(
        [
          [x - 122, 111],
          [x + 122, 111],
        ],
        '#47637c',
      )
      line(
        [
          [x, 34],
          [x, 188],
        ],
        '#47637c',
      )
      const pt = (a: number, b: number) => [
        x + scale * (a * m[0] + b * m[1]),
        111 - scale * (a * m[2] + b * m[3]),
      ]
      line(
        Array.from({ length: 81 }, (_, i) =>
          pt(Math.cos((i * Math.PI) / 40), Math.sin((i * Math.PI) / 40)),
        ),
        '#6586a5',
        1.5,
      )
      for (const j of [0, 1]) {
        const tip = pt(1 - j, j)
        line([[x, 111], tip], colors[j], 3)
        dot(tip, 6, colors[j])
        text(String(j + 1), tip[0] + 9, tip[1] + 4, colors[j])
      }
    }
  }
}
