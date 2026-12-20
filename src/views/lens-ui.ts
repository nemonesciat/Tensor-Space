import { lab, plot, fmt, type Insert } from './lab-kit.ts'
import { metric, ray, screen, metricCode, type Lens } from '../physics/lens.ts'
export function lensUI(insert: Insert) {
  const { q, sliders, play, stop, snapshot } = lab(
    'lensLab',
    'Spacetime',
    `<strong>Light through a curved patch</strong>
 <div class="controls"><button class="prep">▶ Trace rays</button><button class="pause">Pause</button><button class="flat">Flat</button><button class="focus">Converging</button><button class="diverge">Diverging</button></div>
 <canvas aria-label="Light rays, reference and lensed strip, transverse separation"></canvas>
 <output></output><div class="ranges"></div>
 <small>ds² = −dt² + e²ᵠ(dx² + dy²) + dz² · φ = A exp(−[x² + (y−b)²] / 2σ²). Adjust A, width σ and center b. Drag across the view strips to aim.</small>
 <details><summary>How to read the experiment</summary>Rays leave the eye at x = −3 and sample a striped screen at x = 3. The two strips compare the same angular field in flat and curved space. Black means no crossing by t = 8. Warm regions have positive Gaussian curvature, blue negative. The gold ticks are a parallel transported direction along the selected ray. The graph compares signed transverse separation per radian J with flat space, using J″ = −KJ, J(0) = 0, J′(0) = 1. This illustrative ultrastatic metric is not a black hole solution.</details>
 <button class="send">＋ Insert metric and curvature at the cursor</button>`,
    740,
  )
  const canvas = q<HTMLCanvasElement>('canvas'),
    { c, line, dot, text, clear } = plot(canvas, 404)
  const slidersList = sliders(
    '.ranges',
    [
      ['Strength A', -0.45, 0.65, 0.01, 0.35],
      ['Width σ', 0.55, 1.4, 0.01, 0.86],
      ['Center b', -1, 1, 0.01, 0],
      ['Eye y', -1, 1, 0.01, 0.18],
      ['Aim °', -22, 22, 0.2, 0],
      ['Time', 0, 8, 0.01, 5],
    ],
    update,
  )
  const value = (i: number) => +slidersList[i].value
  function set(i: number, n: number) {
    const s = slidersList[i]
    s.value = String(n)
    s.nextElementSibling!.textContent = s.value
  }
  let p: Lens,
    paths: number[][][] = [],
    strip: (number | undefined)[] = [],
    trace: number[][] = [],
    last = ''
  const xy = ([x, y]: number[]) => [320 + x * 92, 119 - y * 52]
  function update() {
    const key = slidersList
      .slice(0, 4)
      .map((s) => s.value)
      .join()
    if (last !== key) {
      last = key
      p = { strength: value(0), width: value(1), offset: value(2) }
      paths = Array.from({ length: 17 }, (_, i) =>
        ray(p, value(3), ((i - 8) * Math.PI * 22) / 1440),
      )
      strip = Array.from({ length: 300 }, (_, i) =>
        screen(ray(p, value(3), ((i / 299 - 0.5) * 44 * Math.PI) / 180, 150)),
      )
    }
    trace = ray(p, value(3), (value(4) * Math.PI) / 180)
    draw()
  }
  function draw() {
    clear()
    const n = Math.round((value(5) * 220) / 8)
    c.save()
    c.beginPath()
    c.rect(0, 0, 640, 230)
    c.clip()
    for (let i = 0; i < 640; i += 8)
      for (let j = 0; j < 230; j += 8) {
        const k = metric(p, (i - 320) / 92, (119 - j) / 52).K
        c.fillStyle = k > 0 ? '#ffad54' : '#477bff'
        c.globalAlpha = Math.min(0.56, Math.abs(k) * 0.72)
        c.fillRect(i, j, 8, 8)
      }
    c.globalAlpha = 1
    for (const path of paths) {
      line(path.map(xy), '#79acdb44')
      line(path.slice(0, n + 1).map(xy), '#74e7edaa', 1.35)
      dot(xy(path[n]), 2, '#82fdf1')
    }
    line(trace.map(xy), '#ffc47b', 2)
    for (let i = 0; i <= n; i += 16) {
      const [x, y, a] = trace[i],
        u = Math.sin(a - (value(4) * Math.PI) / 180),
        v = Math.cos(a - (value(4) * Math.PI) / 180)
      line([xy([x - 0.13 * u, y + 0.13 * v]), xy([x + 0.13 * u, y - 0.13 * v])], '#ffdb9c', 2)
    }
    dot(xy(trace[n]), 5, 'white')
    dot(xy(trace[0]), 5, '#ffbb78')
    line(
      [
        [596, 0],
        [596, 230],
      ],
      '#bc8fff',
      2,
    )
    c.restore()
    text('Eye', 16, 18)
    text('Screen', 569, 18)
    function color(y: number | undefined) {
      if (y === undefined) return '#03060a'
      const r = Math.floor((y + 6) * 4)
      return Math.abs(y) < 0.055
        ? 'white'
        : 'hsl(' + (190 + y * 55) + ' 75% ' + (r % 2 ? '62' : '30') + '%)'
    }
    for (let i = 0; i < 300; i++) {
      c.fillStyle = color(value(3) + 6 * Math.tan(((i / 299 - 0.5) * 44 * Math.PI) / 180))
      c.fillRect(20 + 2 * i, 251, 2, 18)
      c.fillStyle = color(strip[i])
      c.fillRect(20 + 2 * i, 276, 2, 24)
    }
    text('Flat / curved    −22°                         +22°', 20, 246)
    const aim = 20 + (600 * (value(4) + 22)) / 44
    line(
      [
        [aim, 247],
        [aim, 304],
      ],
      '#fff',
      2,
    )
    const max = Math.max(8, ...trace.map((r) => Math.abs(r[3]))),
      pos = (i: number, v: number) => [20 + (i * 600) / 220, 362 - (v * 35) / max]
    line(
      [
        [20, 362],
        [620, 362],
      ],
      '#354f69',
    )
    line([pos(0, 0), pos(220, 8)], '#98adcc')
    line(
      trace.map((s, i) => pos(i, s[3])),
      '#73ead1',
      2,
    )
    dot(pos(n, trace[n][3]), 4, '#ffbf70')
    text('J(t)  ·  gray = flat', 20, 324)
    text('t = 8', 568, 394)
    const [x, y, , j] = trace[n]
    q('output').textContent =
      't ≈ ' +
      fmt((n * 8) / 220) +
      '  ·  (x,y) = (' +
      fmt(x) +
      ', ' +
      fmt(y) +
      ')  ·  K = ' +
      fmt(metric(p, x, y).K) +
      '  ·  J = ' +
      fmt(j)
  }
  canvas.onpointerdown = (e) => {
    canvas.setPointerCapture(e.pointerId)
    const aim = (m: PointerEvent) => {
      if (!canvas.hasPointerCapture(m.pointerId)) return
      const box = canvas.getBoundingClientRect()
      set(4, ((((m.clientX - box.left) * 640) / box.width - 320) * 44) / 600)
      update()
    }
    canvas.onpointermove = aim
    aim(e)
  }
  q('.flat').onclick = () => {
    set(0, 0)
    update()
  }
  q('.focus').onclick = () => {
    set(0, 0.35)
    update()
  }
  q('.diverge').onclick = () => {
    set(0, -0.35)
    update()
  }
  q('.pause').onclick = stop
  q('.prep').onclick = () => {
    let t = 0
    play((dt) => {
      t += dt * 1.35
      set(5, t)
      draw()
      return t < 8
    })
  }
  snapshot(insert, () => {
    const [x, y] = trace[Math.round((value(5) * 220) / 8)]
    return metricCode(p, x, y)
  })
  update()
}
