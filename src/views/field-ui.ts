import { lab, plot, fmt, type Insert } from './lab-kit.ts'
import { chart, advance, field, fieldSource, type Brush } from '../physics/field.ts'
import { models } from '../algebra/model.ts'
export function fieldUI(insert: Insert) {
  const { q, sliders, play, stop, snapshot } = lab(
    'mobilityLab',
    'Tensor fields',
    `<div class="controls"><select aria-label="Surface"></select><button class="prep">▶ Flow</button><button class="pause">Pause</button><button class="rewind">Reseed</button></div>
 <canvas aria-label="Paint the square chart on the left. Orbit the embedded surface on the right."></canvas>
 <small>Paint on the left · orbit on the right. Gold strokes show the principal axis. Mint trails follow the transformed drive.</small>
 <div class="controls"><button class="brush">Paint</button><button class="inspect">Probe</button><button class="undo">Undo stroke</button><button class="clear">Clear field</button></div>
 <div class="ranges"></div><output></output>
 <details><summary>Define a surface · X, Y, Z on separate lines</summary><textarea rows="3" style="width:100%" aria-label="Custom surface">cos(u)*(1.5+0.5*cos(pi*v))
0.5*sin(pi*v)
sin(u)*(1.5+0.5*cos(pi*v))</textarea><button class="apply">Apply surface</button></details>
 <small>Chart coordinates x,y ∈ [−1,1] map to u = π(x+1), v = y. T = I + Σ Gaussian · gain · nnᵀ acts in this chart. Particles stop at the patch boundary, including seams.</small>
 <button class="send">＋ Insert sampled map and velocity</button>`,
    780,
  )
  const canvas = q<HTMLCanvasElement>('canvas'),
    { clear, line, dot, text } = plot(canvas, 332)
  const select = q<HTMLSelectElement>('select')
  for (const k of ['toroidal', 'saddle', 'mobius', 'sphere', 'enneper', 'helicoid', 'custom'])
    select.add(new Option(models[k]?.name ?? 'Custom', k))
  const settings = sliders(
    '.ranges',
    [
      ['Axis °', -90, 90, 1, 50],
      ['Gain', 0, 4, 0.1, 2],
      ['Radius', 0.08, 0.65, 0.01, 0.24],
      ['Drive °', -180, 180, 1, 0],
    ],
    () => {
      reset()
      draw()
    },
  )
  const rad = (i: number) => (+settings[i].value * Math.PI) / 180
  let strokes: Brush[][] = [
    [
      { x: -0.35, y: 0, theta: 0.85, gain: 3, radius: 0.32 },
      { x: 0.35, y: 0.2, theta: -0.9, gain: 3, radius: 0.28 },
    ],
  ]
  let probe = [-0.35, 0],
    yaw = 0.5,
    pitch = 0.45,
    paint = true,
    tracks: number[][][] = [],
    mesh: number[][][] = [],
    scale = 1,
    center = [0, 0, 0]
  let map = chart('toroidal', []),
    key = 'toroidal'
  const f = () => strokes.flat()
  function reset() {
    tracks = Array.from({ length: 17 }, (_, i) => [[-0.96, -0.9 + i * 0.11]])
  }
  function surface() {
    try {
      const candidate = chart(
        select.value,
        q<HTMLTextAreaElement>('textarea').value.trim().split('\n'),
      )
      const rows = Array.from({ length: 31 }, (_, j) =>
        Array.from({ length: 49 }, (_, i) => candidate(i / 24 - 1, j / 15 - 1)),
      )
      const all = rows.flat()
      center = [0, 1, 2].map(
        (i) => (Math.max(...all.map((p) => p[i])) + Math.min(...all.map((p) => p[i]))) / 2,
      )
      scale =
        143 / Math.max(0.0001, ...all.map((p) => Math.hypot(...p.map((v, i) => v - center[i]))))
      cache = new WeakMap()
      mesh = rows
      map = candidate
      key = select.value
      q('[role=status]').textContent = ''
      draw()
    } catch (e) {
      select.value = key
      q('[role=status]').textContent = String(e)
    }
  }
  function rect([x, y]: number[]) {
    return [156 + 140 * x, 169 - 140 * y]
  }
  function project(p: number[]) {
    const [x, y, z] = p.map((v, i) => (v - center[i]) * scale)
    return [
      477 + x * Math.cos(yaw) - z * Math.sin(yaw),
      169 - y * Math.cos(pitch) + (x * Math.sin(yaw) + z * Math.cos(yaw)) * Math.sin(pitch),
    ]
  }
  let cache = new WeakMap<number[], number[]>()
  function draw() {
    clear()
    const brushes = f()
    text('01   CHART  ·  x, y', 16, 18)
    text('02   SURFACE  ·  u, v', 327, 18)
    for (let i = 0; i <= 20; i++) {
      const x = i / 10 - 1
      line([rect([x, -1]), rect([x, 1])], '#254158')
      line([rect([-1, x]), rect([1, x])], '#254158')
    }
    for (const row of mesh) line(row.map(project), '#4285a166')
    for (let i = 0; i < 49; i++)
      line(
        mesh.map((row) => project(row[i])),
        '#609cc26b',
      )
    try {
      const embed = (p: number[]) => {
        if (!cache.has(p)) cache.set(p, map(p[0], p[1]))
        return project(cache.get(p)!)
      }
      for (let i = -9; i <= 9; i += 2)
        for (let j = -9; j <= 9; j += 2) {
          const x = i / 10,
            y = j / 10,
            { angle, values } = field(x, y, brushes),
            r = Math.min(0.095, 0.025 * (values[0] - values[1]))
          if (r < 0.002) continue
          const segment = [-r, r].map((d) => [x + Math.cos(angle) * d, y + Math.sin(angle) * d])
          line(segment.map(rect), '#ffbf76', 2)
          line(segment.map(embed), '#ffbf76', 2)
        }
      for (const track of tracks)
        for (const fn of [rect, embed]) {
          const points = track.map(fn)
          line(points, '#46ffe1b0', 1.6)
          dot(points.at(-1)!, 2.7, '#b5fff7')
        }
      dot(rect(probe), 4, 'white')
      dot(embed(probe), 4, 'white')
    } catch (e) {
      stop()
      q('[role=status]').textContent = String(e)
      return false
    }
    const p = field(probe[0], probe[1], brushes)
    q('output').textContent =
      'Probe (' +
      probe.map(fmt) +
      ') · T = [' +
      [p.a, p.b, p.b, p.d].map(fmt).join(', ') +
      '] · λ = ' +
      p.values.map(fmt).join(', ')
    return true
  }
  function mode(value: boolean) {
    paint = value
    q('.brush').classList.toggle('on', value)
    q('.inspect').classList.toggle('on', !value)
  }
  q('.brush').onclick = () => mode(true)
  q('.inspect').onclick = () => mode(false)
  canvas.onpointerdown = (e) => {
    const box = canvas.getBoundingClientRect(),
      left = e.clientX - box.left < box.width * 0.49
    let x = e.clientX,
      y = e.clientY
    canvas.setPointerCapture(e.pointerId)
    const stroke: Brush[] = []
    if (left && paint) {
      if (strokes.length >= 30) strokes.shift()
      strokes.push(stroke)
    }
    function move(m: PointerEvent) {
      if (!canvas.hasPointerCapture(m.pointerId)) return
      if (left) {
        probe = [
          (((m.clientX - box.left) * 640) / box.width - 156) / 140,
          (169 - ((m.clientY - box.top) * 332) / box.height) / 140,
        ].map((n) => Math.max(-1, Math.min(1, n)))
        const last = stroke.at(-1)
        if (
          paint &&
          stroke.length < 32 &&
          (!last || Math.hypot(probe[0] - last.x, probe[1] - last.y) > 0.12)
        ) {
          stroke.push({
            x: probe[0],
            y: probe[1],
            theta: rad(0),
            gain: +settings[1].value,
            radius: +settings[2].value,
          })
          reset()
        }
      } else {
        yaw += (m.clientX - x) * 0.01
        pitch += (m.clientY - y) * 0.01
      }
      x = m.clientX
      y = m.clientY
      draw()
    }
    canvas.onpointermove = move
    move(e)
  }
  q('.prep').onclick = () =>
    play((dt) => {
      const brushes = f()
      let active = false
      for (const track of tracks) {
        const [x, y] = track.at(-1)!,
          p = advance(x, y, dt * 0.35, brushes, rad(3))
        if (p.every((v) => Math.abs(v) <= 1)) {
          track.push(p)
          if (track.length > 100) track.shift()
          active = true
        }
      }
      return draw() && active
    })
  q('.pause').onclick = stop
  q('.rewind').onclick = () => {
    reset()
    draw()
  }
  q('.undo').onclick = () => {
    strokes.pop()
    reset()
    draw()
  }
  q('.clear').onclick = () => {
    strokes = []
    reset()
    draw()
  }
  select.onchange = surface
  q('.apply').onclick = () => {
    select.value = 'custom'
    surface()
  }
  snapshot(insert, () => fieldSource(field(probe[0], probe[1], f()), rad(3)))
  mode(true)
  reset()
  surface()
}
