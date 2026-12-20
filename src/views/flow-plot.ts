import type { Profile } from '../tensorscript/fields/flow.ts'
const mint = '#65efd7',
  gold = '#ffca71',
  ice = '#a9c3dd'
export function drawFlow(
  c: CanvasRenderingContext2D,
  frames: Profile[],
  at: number,
  probe: number,
  zoom: number,
  caps?: number[][][],
  branch = '',
  reflected?: Profile,
) {
  const f = frames[at],
    mid = (f.r.length - 1) / 2,
    z = zoom * 265
  const X = (x: number) => 510 + x * z,
    Y = 214
  const label = (s: string, x: number, y: number, color = ice) => {
    c.fillStyle = color
    c.font = '16px Consolas, monospace'
    c.fillText(s, x, y)
  }
  function line(points: number[][], color: string, w = 1) {
    c.beginPath()
    points.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)))
    c.strokeStyle = color
    c.lineWidth = w
    c.stroke()
  }
  c.fillStyle = '#081524'
  c.fillRect(0, 0, 1020, 540)
  c.save()
  c.beginPath()
  c.rect(0, 42, 1020, 342)
  c.clip()
  for (let j = -5; j <= 5; j++)
    line(
      [
        [510 + j * 90, 42],
        [510 + j * 90, 384],
      ],
      '#152c42',
    )
  line(
    [
      [0, Y],
      [1020, Y],
    ],
    '#39516e',
  )
  const distance = caps ? (f.r[mid] * Math.PI) / 2 + 0.085 : 0
  const parts = caps ?? [f.s.map((x, i) => [x, f.r[i]])]
  for (const [side, p] of parts.entries()) {
    const shift = distance * (side ? 1 : -1)
    const pts = p.map(([s, r]) => [X(s + shift), r * z])
    const top = pts.map(([x, r]) => [x, Y - r]),
      bottom = pts.map(([x, r]) => [x, Y + r])
    c.save()
    c.beginPath()
    ;[...top, ...bottom.slice().reverse()].forEach(([x, y], i) =>
      i ? c.lineTo(x, y) : c.moveTo(x, y),
    )
    c.closePath()
    const grad = c.createLinearGradient(0, 43, 0, 384)
    grad.addColorStop(0, '#163a60')
    grad.addColorStop(0.33, '#297b96')
    grad.addColorStop(0.58, '#155570')
    grad.addColorStop(1, '#0b1c39')
    c.fillStyle = grad
    c.fill()
    c.clip()
    for (let k = 0; k < pts.length - 1; k++) {
      const [x, r] = pts[k],
        cap = caps && (side ? k < 24 : k >= mid)
      const j = Math.min(f.r.length - 1, side ? mid + Math.max(0, k - 24) : k)
      const R = 4 * f.radial[j] + 2 * f.tangent[j]
      c.fillStyle = cap
        ? '#aa85ffbb'
        : R < 0
          ? '#3478f080'
          : 'rgba(255,132,54,' + Math.min(0.89, Math.max(0, R / 180)) + ')'
      c.fillRect(x, 42, pts[k + 1][0] - x + 0.6, 342)
      if (k % Math.max(1, Math.round(mid / (28 * zoom))) === 0) {
        c.beginPath()
        c.ellipse(x, Y, 0.14 * r, r, 0, 0, Math.PI * 2)
        c.strokeStyle = '#bdf8ff5a'
        c.stroke()
      }
    }
    for (let a = -5; a <= 5; a++)
      line(
        pts.map(([x, r]) => [x + 0.14 * r * Math.cos(a * 0.26), Y + r * Math.sin(a * 0.26)]),
        '#d1f6ff59',
      )
    c.restore()
    line(top, mint, 1.7)
    line(bottom, mint, 1.7)
  }
  if (!caps) {
    const px = X(f.s[probe]),
      pr = z * f.r[probe]
    c.beginPath()
    c.ellipse(px, Y, 0.14 * pr, pr, 0, 0, 2 * Math.PI)
    c.strokeStyle = gold
    c.lineWidth = 3
    c.stroke()
    c.setLineDash([5, 6])
    for (const dir of [-1, 1])
      line(
        [
          [0, Y + dir * z * f.r[mid]],
          [1020, Y + dir * z * f.r[mid]],
        ],
        '#fff6bd88',
      )
    c.setLineDash([])
  }
  if (reflected) {
    c.fillStyle = gold
    for (let j = 0; j <= 16; j++) {
      const i = (j * (reflected.r.length - 1)) / 16
      c.beginPath()
      c.arc(X(-reflected.s[i]), Y - z * reflected.r[i], 4, 0, Math.PI * 2)
      c.fill()
    }
  }
  c.restore()
  label(
    caps
      ? 'AFTER CUT    S³     +     S³     /     violet caps'
      : branch
        ? branch + ' COMPONENT   •   time since surgery'
        : 'MERIDIAN    •    each ring represents S²',
    18,
    27,
    mint,
  )
  label(
    caps ? 'Illustrative join' : 'Gold probe    /    orange = high scalar curvature',
    547,
    27,
    gold,
  )
  label('s = 0', 484, 378)
  const bar = zoom >= 4 ? 0.05 : zoom >= 2 ? 0.1 : 0.25
  line(
    [
      [26, 353],
      [26 + bar * z, 353],
    ],
    ice,
    3,
  )
  label(bar + ' length', 26, 375)
  c.fillStyle = '#0d2034'
  c.fillRect(0, 392, 1020, 148)
  const tmax = frames.at(-1)!.time,
    tx = (t: number) => 42 + (936 * t) / tmax
  label('Central radius', 38, 418, mint)
  label('Largest radius', 240, 418, '#ba9aff')
  label((branch ? 'Elapsed Δt  →   ' : 'Flow time   →   ') + tmax.toFixed(5), 731, 418)
  const max = Math.max(...frames[0].r)
  for (const largest of [true, false])
    line(
      frames.map((q) => [tx(q.time), 519 - (86 * (largest ? Math.max(...q.r) : q.r[mid])) / max]),
      largest ? '#ba9aff' : mint,
      2.5,
    )
  const x = tx(f.time)
  line(
    [
      [x, 426],
      [x, 524],
    ],
    gold,
    2,
  )
}
