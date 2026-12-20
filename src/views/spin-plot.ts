import { evolve, duration, type Pulse } from '../physics/spin.ts'
const cyan = '#59efdb',
  amber = '#ffc475',
  violet = '#ba9cff'
export function spinPlot(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext('2d')!
  canvas.width = 1240
  canvas.height = 580
  ctx.scale(2, 2)
  let yaw = 0.65,
    pitch = 0.27
  const { cos, sin } = Math
  function project([x, y, z]: number[]) {
    const d = x * sin(yaw) + y * cos(yaw)
    return [
      158 + 109 * (x * cos(yaw) - y * sin(yaw)),
      144 + 109 * (d * sin(pitch) - z * cos(pitch)),
      d * cos(pitch) + z * sin(pitch),
    ]
  }
  function path(points: number[][], color: string, width = 1) {
    ctx.strokeStyle = color
    ctx.lineWidth = width
    ctx.beginPath()
    points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)))
    ctx.stroke()
  }
  function dot([x, y]: number[], r: number, color: string) {
    ctx.fillStyle = color
    ctx.beginPath()
    ctx.arc(x, y, r, 0, Math.PI * 2)
    ctx.fill()
  }
  function label(text: string, x: number, y: number, color = '#99b3cf') {
    ctx.fillStyle = color
    ctx.font = '13px Consolas, monospace'
    ctx.fillText(text, x, y)
  }
  const samples = Array.from({ length: 81 }, (_, i) => (i * Math.PI) / 40)
  let saved: Pulse[] = [],
    trace: ReturnType<typeof evolve>[] = []
  function update(ps: Pulse[]) {
    saved = ps
    const steps = Math.max(240, Math.ceil(duration(ps) * 50))
    trace = Array.from({ length: steps + 1 }, (_, i) => evolve(ps, (i * duration(ps)) / steps))
  }
  function draw(t: number) {
    const total = duration(saved),
      f = t / total,
      now = evolve(saved, t)
    ctx.clearRect(0, 0, 620, 290)
    const grad = ctx.createRadialGradient(123, 103, 10, 158, 144, 111)
    grad.addColorStop(0, '#214664')
    grad.addColorStop(1, '#0a182c')
    ctx.fillStyle = grad
    ctx.beginPath()
    ctx.arc(158, 144, 109, 0, 7)
    ctx.fill()
    ctx.strokeStyle = '#41627f'
    ctx.lineWidth = 1
    ctx.stroke()
    for (let i = -3; i <= 3; i++) {
      const a = (i * Math.PI) / 8
      path(
        samples.map((b) => project([cos(a) * cos(b), cos(a) * sin(b), sin(a)])),
        i ? '#537ca440' : '#89bade80',
      )
      path(
        samples.map((b) => project([cos(a) * cos(b), sin(a) * cos(b), sin(b)])),
        '#537ca440',
      )
    }
    for (const [name, v] of [
      ['X', [1, 0, 0]],
      ['Y', [0, 1, 0]],
      ['Z · |0⟩', [0, 0, 1]],
      ['|1⟩', [0, 0, -1]],
    ] as const) {
      const end = project(v.map((x) => x * 1.17))
      path([[158, 144], end], '#799bb888')
      label(name, end[0] - 5, end[1] + 4)
    }
    const trail = trace.map((p) => project(p.vector))
    path(trail, '#658cb7', 1.7)
    for (let i = 1; i < trail.length && i <= (trail.length - 1) * f; i++)
      path([trail[i - 1], trail[i]], trail[i][2] < 0 ? '#488f96' : cyan, 2.6)
    const tip = project(now.vector),
      angle = Math.atan2(tip[1] - 144, tip[0] - 158)
    ctx.shadowColor = cyan
    ctx.shadowBlur = 12
    path([[158, 144], tip], cyan, 2.8)
    path(
      [-0.5, 0.5]
        .map((a) => [tip[0] - 12 * cos(angle + a), tip[1] - 12 * sin(angle + a)])
        .flatMap((p, i) => (i ? [tip, p] : [p])),
      cyan,
      3,
    )
    dot(tip, 4, '#ffffff')
    ctx.shadowBlur = 0
    const left = 334,
      width = 260
    for (const [index, key] of (['excited', 'port'] as const).entries()) {
      const y = 46 + index * 131,
        color = index ? violet : amber
      label(
        (index ? 'Reference +' : 'P(|1⟩)') + '   ' + (100 * now[key]).toFixed(1) + '%',
        left,
        y - 15,
        color,
      )
      for (const k of [0, 0.5, 1])
        path(
          [
            [left, y + 80 * k],
            [left + width, y + 80 * k],
          ],
          '#28405a',
        )
      label('1', 316, y + 4)
      label('0', 316, y + 83)
      let time = 0
      for (const pulse of saved) {
        time += pulse.duration
        const x = left + (width * time) / total
        path(
          [
            [x, y],
            [x, y + 80],
          ],
          '#39536e',
        )
      }
      path(
        trace.map((p, i) => [left + (width * i) / (trace.length - 1), y + 80 * (1 - p[key])]),
        color,
        2,
      )
      const x = left + width * f
      path(
        [
          [x, y],
          [x, y + 80],
        ],
        '#e0ecff99',
      )
      dot([x, y + 80 * (1 - now[key])], 4, color)
    }
    label('0', left, 278)
    label(+total.toFixed(2) + 'π', 552, 278)
  }
  return {
    update,
    draw,
    orbit(dx: number, dy: number) {
      yaw += dx * 0.01
      pitch = Math.max(-1.5, Math.min(1.5, pitch + dy * 0.01))
    },
  }
}
