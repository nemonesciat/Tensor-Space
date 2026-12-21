import { Vector3 } from 'three'
import type { patch } from '../tensorscript/fields/local.ts'
type Patch = ReturnType<typeof patch>
export function localPlot(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext('2d')!
  canvas.width = 720
  canvas.height = 410
  let yaw = -0.48,
    pitch = 0.76,
    last: Patch | undefined,
    tangent = true
  function render(p: Patch) {
    last = p
    const a = new Vector3(...p.u),
      b = new Vector3(...p.v)
    const e = (a.length() ? a : b).clone().normalize()
    if (!e.length()) e.set(1, 0, 0)
    const n = a.clone().cross(b).normalize()
    if (p.rank < 2)
      n.crossVectors(
        e,
        Math.abs(e.y) < 0.9 ? new Vector3(0, 1, 0) : new Vector3(0, 0, 1),
      ).normalize()
    const f = n.clone().cross(e)
    const size = Math.max(p.max * p.r, ...p.grid.flat().map((q) => Math.hypot(...q))) || 1
    const scale = 180 / size
    const project = (v: Vector3) => {
      const x = v.dot(e),
        y = v.dot(f),
        z = v.dot(n)
      return [
        360 + scale * (x * Math.cos(yaw) - y * Math.sin(yaw)),
        205 -
          scale * ((x * Math.sin(yaw) + y * Math.cos(yaw)) * Math.sin(pitch) + z * Math.cos(pitch)),
      ]
    }
    ctx.clearRect(0, 0, 720, 410)
    function line(points: number[][], color: string, width: number) {
      ctx.beginPath()
      ctx.strokeStyle = color
      ctx.lineWidth = width
      points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)))
      ctx.stroke()
    }
    const screen = p.grid.map((row) => row.map((q) => project(new Vector3(...q))))
    for (let j = 0; j < 12; j++)
      for (let i = 0; i < 12; i++) {
        ctx.beginPath()
        for (const [x, y] of [
          screen[j][i],
          screen[j][i + 1],
          screen[j + 1][i + 1],
          screen[j + 1][i],
        ])
          ctx.lineTo(x, y)
        ctx.fillStyle = j >= 6 ? '#2fcfb547' : '#38bffa42'
        ctx.fill()
      }
    for (let i = 0; i <= 12; i++) {
      const w = i === 6 ? 3 : 1.4
      line(screen[i], i === 6 ? '#fff' : '#62e2ce', w)
      line(
        screen.map((row) => row[i]),
        i === 6 ? '#fff' : '#62b8f4',
        w,
      )
    }
    if (tangent) {
      ctx.setLineDash([6, 5])
      for (let i = -6; i <= 6; i += 3)
        for (const swap of [false, true]) {
          line(
            [-6, 6].map((j) =>
              project(
                a
                  .clone()
                  .multiplyScalar((p.r * (swap ? i : j)) / 6)
                  .addScaledVector(b, (p.r * (swap ? j : i)) / 6),
              ),
            ),
            '#ffd57d',
            1.7,
          )
        }
      ctx.setLineDash([])
    }
    ctx.fillStyle = '#fff'
    ctx.beginPath()
    ctx.arc(360, 205, 6, 0, Math.PI * 2)
    ctx.fill()
  }
  let drag: number[] | undefined
  canvas.onpointerdown = (e) => {
    drag = [e.clientX, e.clientY, yaw, pitch]
    canvas.setPointerCapture(e.pointerId)
  }
  canvas.onpointermove = (e) => {
    if (!drag || !last) return
    yaw = drag[2] + (e.clientX - drag[0]) * 0.01
    pitch = drag[3] + (e.clientY - drag[1]) * 0.01
    render(last)
  }
  canvas.onpointerup = canvas.onpointercancel = () => {
    drag = undefined
  }
  return {
    render,
    reset: () => {
      yaw = -0.48
      pitch = 0.76
      if (last) render(last)
    },
    plane: (v: boolean) => {
      tangent = v
      if (last) render(last)
    },
  }
}
