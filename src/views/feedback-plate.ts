import { tau, slice, compare } from '../tensorscript/fields/feedback.ts'
const palette = ['#59ebd0', '#ffbf71', '#b09bff'],
  ice = '#e9f3ff',
  muted = '#a8bdd4'
type Point = [number, number]
const num = (x: number) => x.toFixed(2)
const text = (x: number, y: number, s: string, size = 13, color = ice, anchor = 'start') =>
  `<text x="${x}" y="${y}" font-size="${size}" fill="${color}" text-anchor="${anchor}">${s}</text>`
const dot = ([x, y]: Point, r: number, c: string, extra = '') =>
  `<circle cx="${num(x)}" cy="${num(y)}" r="${r}" fill="${c}" ${extra}/>`
const line = (points: Point[], c: string, width = 1, opacity = 1) =>
  `<polyline fill="none" stroke="${c}" stroke-width="${width}" opacity="${opacity}" points="${points.map((p) => p.map(num).join(',')).join(' ')}"/>`
const ring = (fn: (t: number) => Point, n = 100) =>
  Array.from({ length: n + 1 }, (_, i) => fn((tau * i) / n))
const polar = (x: number, y: number, r: number, t: number): Point => [
  x + r * Math.cos(t),
  y - r * Math.sin(t),
]
const labels = (x: number, y: number, title: string, sub: string) =>
  text(x, y, title, 18) + text(x, y + 22, sub, 12, muted)
const deg = (t: number) => num((t * 360) / tau) + '°'
const curves = new Map<number, ReturnType<typeof slice>[]>()
function strands(b: number) {
  if (!curves.has(b)) {
    const rows = Array.from({ length: 97 }, (_, k) => slice((tau * k) / 96, b, 3))
    curves.set(
      b,
      rows[0].map((_, i) => rows.map((row) => row[i])),
    )
  }
  return curves.get(b)!
}
let key = '',
  cached: ReturnType<typeof slice>
function samples(t: number, b: number, k: number) {
  const id = [t, b, k].join()
  if (key !== id) {
    cached = slice(t, b, k)
    key = id
  }
  return cached
}
export function plate({
  angle = 20,
  b = 16,
  depth = 5,
  first = '00000',
  second = '11111',
  step = 1,
  yaw = 0,
  zoom = 0,
} = {}) {
  const t = (tau * angle) / 360,
    points = samples(t, b, depth),
    a = points[parseInt(first.slice(0, depth), 3)],
    c = points[parseInt(second.slice(0, depth), 3)]
  const future = compare(a, c, step, b)
  const project = ({ t, x, y }: { t: number; x: number; y: number }): Point => [
    247 + (147 + x * 39) * Math.cos(t + yaw),
    274 - (147 + x * 39) * 0.56 * Math.sin(t + yaw) - 39 * y,
  ]
  const prefix = a.word.slice(0, Math.min(depth - 1, zoom))
  const visible = points.filter((p) => p.word.startsWith(prefix))
  function extent(axis: 'x' | 'y') {
    const values = visible.map((p) => p[axis])
    const min = Math.min(...values),
      max = Math.max(...values)
    return [(max + min) / 2, max - min]
  }
  const [cx, w] = extent('x'),
    [cy, h] = extent('y')
  const scale = prefix ? 230 / Math.max(w, h) : 97
  const pos = (p: { x: number; y: number }): Point => [
    666 + scale * (p.x - (prefix ? cx : 0)),
    280 - scale * (p.y - (prefix ? cy : 0)),
  ]
  const both = c.word.startsWith(prefix)
  const title = b ? 'When memory steers the angle' : 'When memory only records'
  let svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 566" role="img" aria-label="${title}" font-family="Segoe UI, sans-serif"><rect width="1200" height="566" rx="14" fill="#091322"/>`
  svg += text(
    26,
    30,
    'ATG    /    PAPER ' +
      (b ? 'XIV' : 'XIII') +
      '      +      ' +
      (b ? 'TWO-WAY FEEDBACK' : 'ONE-WAY CONTROL'),
    12,
    palette[0],
  )
  svg +=
    text(25, 66, title, 29) +
    text(
      1171,
      51,
      'θ₀ = ' +
        angle +
        '°     ·     ' +
        points.length +
        ' histories     ·     ' +
        (b ? 'b = ' + b : 'δ = 0'),
      16,
      muted,
      'end',
    )
  svg += line(
    [
      [26, 84],
      [1174, 84],
    ],
    '#2d4355',
  )
  for (const x of [485, 850])
    svg += line(
      [
        [x, 103],
        [x, 463],
      ],
      '#273a50',
    )
  svg += labels(
    26,
    115,
    '01    The solenoid',
    'Angle runs around the ring. Memory sits in the slice.',
  )
  for (const y of [-1.45, 0, 1.45])
    svg += line(
      ring((t) => project({ t, x: 0, y })),
      '#5e7d98',
      0.7,
      0.3,
    )
  for (const strand of strands(b))
    svg += line(strand.map(project), palette[+strand[0].word[0]], 1.15, 0.68)
  svg += line(
    ring((s) => project({ t, x: 1.47 * Math.cos(s), y: 1.47 * Math.sin(s) })),
    ice,
    1.5,
  )
  for (const p of points) svg += dot(project(p), 1.35, palette[+p.word[0]])
  svg += text(26, 452, 'White slice  ·  fixed physical angle', 13, muted)
  svg += labels(
    508,
    115,
    '02    One angle, many pasts',
    prefix
      ? 'Prefix ' + prefix + '    /    ' + visible.length + ' samples    /    ×' + num(scale / 97)
      : 'Memory plane   /   color shows the newest root choice',
  )
  if (!prefix) {
    const center = pos({ x: 0, y: 0 })
    for (const r of [1 / 3, 2 / 3, 1, 4 / 3])
      svg += line(
        ring((z) => polar(...center, 97 * r, z)),
        '#304259',
        0.7,
      )
    svg +=
      line(
        [
          [511, 280],
          [821, 280],
        ],
        '#405572',
      ) +
      line(
        [
          [666, 148],
          [666, 411],
        ],
        '#405572',
      )
    svg += text(819, 295, 'Re', 11, muted) + text(678, 162, 'Im', 11, muted)
  }
  if (both) svg += line([pos(a), pos(c)], '#a5bdd5', 1, 0.7)
  for (const p of visible)
    svg += dot(
      pos(p),
      visible.length > 100 ? 1.6 : 3,
      palette[+p.word[prefix.length]],
      'data-word="' + p.word + '"',
    )
  for (const [p, s] of [
    [a, 'A'],
    [c, 'B'],
  ] as const) {
    if (s === 'B' && !both) continue
    const [x, y] = pos(p)
    svg +=
      dot([x, y], 6, '#0e1d30', 'stroke="white" stroke-width="1.6"') + text(x + 8, y - 7, s, 14)
  }
  svg +=
    text(512, 432, 'A   ' + a.word, 15, palette[0]) +
    text(675, 432, 'B   ' + c.word + (both ? '' : ' (outside)'), 15, palette[1])
  svg += text(
    512,
    453,
    'Memory distance   ' + Math.hypot(a.x - c.x, a.y - c.y).toPrecision(5),
    13,
    muted,
  )
  svg += labels(
    875,
    115,
    '03    Two futures',
    'Angular separation after ' + step + ' step' + (step === 1 ? '' : 's'),
  )
  const clock = (r: number, t: number) => polar(1019, 269, r, t)
  svg += line(
    ring((t) => clock(102, t)),
    '#6a849b',
    1.5,
  )
  for (let i = 0; i < 60; i++)
    svg += line([clock(96, (i * tau) / 60), clock(i % 5 ? 99 : 105, (i * tau) / 60)], '#87aec2', 1)
  for (const [p, r, col] of [
    [future.a, 92, palette[0]],
    [future.b, 75, palette[1]],
  ] as const) {
    svg += line([[1019, 269], clock(r, p.t)], col, 2.5) + dot(clock(r, p.t), 4, col)
  }
  svg += dot([1019, 269], 4, ice) + text(1019, 402, deg(future.gap), 27, ice, 'middle')
  svg += text(
    1019,
    430,
    'A  ' + deg((future.a.t + tau) % tau) + '     B  ' + deg((future.b.t + tau) % tau),
    14,
    muted,
    'middle',
  )
  svg += `<rect x="23" y="478" width="1154" height="68" rx="9" fill="#102538"/>`
  svg +=
    text(42, 506, 'WRITE    w′ = u + w/4', 16, palette[0]) +
    text(
      314,
      506,
      b ? 'READ    δ = 2 atan(Re(w ū) / ' + b + ')' : 'READ    δ = 0',
      16,
      palette[1],
    ) +
    text(781, 506, 'ADVANCE    θ′ = 3θ + δ   (mod 2π)', 16, palette[2])
  svg += text(
    42,
    531,
    'Finite samples of the history construction   ·   ' +
      depth +
      ' root choices, newest first   ·   22 past steps   ·   the curves use 27 representative histories',
    13,
    muted,
  )
  return { svg: svg + '</svg>', points, a, c, future, visible, pos }
}
