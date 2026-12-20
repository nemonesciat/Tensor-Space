import { lab, plot, fmt, type Insert } from './lab-kit.ts'
import {
  start,
  gate,
  gates,
  analyze,
  bloch,
  bell,
  pairSource,
  type Ket,
  type C,
} from '../physics/pair.ts'
export function pairUI(insert: Insert) {
  const { q, play, stop, sliders, snapshot } = lab(
    'pairLab',
    'Entanglement',
    `<div class="controls"><button class="prep">▶ Create Bell pair</button><button class="reset">|00⟩</button><button class="undo">Undo gate</button><button class="axes">Bell axes</button></div>
 <canvas aria-label="Reduced Bloch vectors and joint Pauli correlations"></canvas>
 <output></output><div class="controls gates"></div><div class="ranges angle"></div>
 <small>Y A and Y B rotate each qubit separately. Phase acts on |11⟩. CNOT uses A as control.</small>
 <strong>CHSH · measurement angles from Z toward X</strong><div class="ranges axesBox"></div><div class="score"></div>
 <details><summary>State and partial traces</summary><pre></pre></details>
 <button class="send">＋ Insert amplitudes and correlation tensor</button>`,
  )
  const { clear, line, dot, text, c } = plot(q<HTMLCanvasElement>('canvas'), 259)
  let v = start()
  const past: Ket[] = []
  const angle = sliders('.angle', [['Gate °', -180, 180, 1, 90]], () => {})[0]
  const defaults = [0, 90, 45, -45]
  const axes = sliders(
    '.axesBox',
    defaults.map((a, i) => [['A', 'A′', 'B', 'B′'][i], -180, 180, 1, a]),
    draw,
  )
  function push() {
    stop()
    past.push(v)
    if (past.length > 80) past.shift()
  }
  for (const name of gates) {
    const b = document.createElement('button')
    b.textContent = name
    q('.gates').append(b)
    b.onclick = () => {
      push()
      v = gate(v, name, (+angle.value * Math.PI) / 180)
      draw()
    }
  }
  q('.reset').onclick = () => {
    push()
    v = start()
    draw()
  }
  q('.undo').onclick = () => {
    stop()
    v = past.pop() ?? v
    draw()
  }
  q('.axes').onclick = () =>
    axes.forEach((s, i) => {
      s.value = String(defaults[i])
      s.dispatchEvent(new Event('input'))
    })
  q('.prep').onclick = () => {
    push()
    let t = 0
    play((dt) => {
      t = Math.min(1, t + dt / 3)
      v = gate(gate(start(), 'Y A', (t * Math.PI) / 2), 'CNOT')
      draw()
      return t < 1
    })
  }
  function draw() {
    clear()
    const { a, b, S, corr } = analyze(v)
    const colors = ['#5df2d8', '#ffb977']
    const angles = axes.map((s) => +s.value)
    ;[a, b].forEach((r, i) => {
      const x = i ? 526 : 114,
        y = 122,
        color = colors[i],
        vec = bloch(r)
      const project = ([u, v, w]: number[]) => [
        x + 84 * (0.8 * u - 0.6 * v),
        y + 84 * (0.18 * u + 0.24 * v - Math.sqrt(0.91) * w),
      ]
      const g = c.createRadialGradient(x - 29, y - 31, 4, x, y, 86)
      g.addColorStop(0, '#244966')
      g.addColorStop(1, '#0b172b')
      c.fillStyle = g
      c.beginPath()
      c.arc(x, y, 84, 0, 7)
      c.fill()
      c.strokeStyle = '#5b829c'
      c.lineWidth = 1
      c.stroke()
      for (let j = 0; j < 6; j++) {
        const t = (j * Math.PI) / 6
        line(
          Array.from({ length: 65 }, (_, k) => {
            const p = (k * Math.PI) / 32
            return project([Math.cos(t) * Math.sin(p), Math.sin(t) * Math.sin(p), Math.cos(p)])
          }),
          '#4e88a353',
        )
      }
      line(
        Array.from({ length: 65 }, (_, k) =>
          project([Math.cos((k * Math.PI) / 32), Math.sin((k * Math.PI) / 32), 0]),
        ),
        '#74a5c3aa',
      )
      for (let j = 0; j < 2; j++) {
        const t = (angles[2 * i + j] * Math.PI) / 180,
          end = project([Math.sin(t), 0, Math.cos(t)])
        c.setLineDash([3, 4])
        line([[x, y], end], j ? '#c2a0ff' : '#d1edff', 2)
        c.setLineDash([])
        dot(end, 3, j ? '#c2a0ff' : '#d1edff')
      }
      const p = project(vec)
      line([[x, y], p], color, 4)
      c.shadowColor = color
      c.shadowBlur = 15
      dot(p, 6, color)
      c.shadowBlur = 0
      text((i ? 'B' : 'A') + '  |r| = ' + fmt(Math.hypot(...vec)), x - 60, 24, color)
      text(vec.map(fmt).join('  '), x - 89, 233)
    })
    text('⟨σᵢ ⊗ σⱼ⟩', 276, 27)
    corr.forEach((n, i) => {
      const x = 257 + (i % 3) * 46,
        y = 58 + Math.floor(i / 3) * 46
      c.fillStyle = n < 0 ? '#b084fa' : '#51e7cd'
      c.globalAlpha = 0.1 + 0.68 * Math.abs(n)
      c.fillRect(x, y, 42, 42)
      c.globalAlpha = 1
      text(String(+n.toFixed(1)), x + 4, y + 26, '#fff')
      if (i < 3) {
        text('XYZ'[i], x + 16, 52)
        text('XYZ'[i], 241, y + 25)
      }
    })
    text('S = ' + fmt(S) + ' bits', 258, 220)
    text('joint purity 1', 258, 242)
    q('output').textContent = ['00', '01', '10', '11']
      .map((s, i) => 'P(' + s + ') ' + fmt(Math.hypot(...v[i]) ** 2))
      .join('   ·   ')
    const value = Math.abs(bell(corr, angles))
    q('.score').textContent =
      '|CHSH| = ' +
      fmt(value) +
      (value > 2 + 1e-10
        ? '  ·  exceeds the local bound of 2'
        : '  ·  within the local bound of 2') +
      '   ·   ideal expectations'
    const z = ([x, y]: C) => fmt(x) + (y < 0 ? ' − ' : ' + ') + fmt(Math.abs(y)) + 'i'
    const matrix = (m: C[]) =>
      m.map(z).slice(0, 2).join('   ') + '\n' + m.map(z).slice(2).join('   ')
    q('pre').textContent =
      'ψ  (00, 01, 10, 11)\n' +
      v.map(z).join('   ') +
      '\nρA = TrB ρ\n' +
      matrix(a) +
      '\nρB = TrA ρ\n' +
      matrix(b)
    q('.undo').disabled = !past.length
  }
  snapshot(insert, () => pairSource(v))
  draw()
  return (state: Ket) => {
    push()
    v = state
    draw()
    const menu = document.getElementById('labMenu') as HTMLSelectElement
    menu.value = 'pairLab'
    menu.dispatchEvent(new Event('change'))
  }
}
