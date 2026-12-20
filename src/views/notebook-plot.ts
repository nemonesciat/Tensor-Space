import type { MetricRun } from '../tensorscript/notebook.ts'

export const inks = ['#62ecd0', '#87b9ff', '#ffbb69', '#e1a4ff']
type Frame = MetricRun['frames'][number]
export type Measure = 'det' | 'density' | 'norm' | 'residual'
export const numberLabel = (v: number) =>
  v !== 0 && Math.abs(v) < 0.0001 ? v.toExponential(2) : String(+v.toFixed(5))

// Apply G^(-1/2) along the single nontrivial eigendirection before projecting.
export function metricPoint(f: Frame, v: number[]) {
  const length = Math.hypot(...f.state)
  if (!length) return v
  const u = f.state.map((x) => x / length)
  const d = u.reduce((s, x, i) => s + x * v[i], 0) * (1 / f.density - 1)
  return v.map((x, i) => x + d * u[i])
}
export function ball(f: Frame, ink: string, yaw: number) {
  const project = ([x, y, z]: number[]) => {
    const h = x * Math.sin(yaw) + z * Math.cos(yaw)
    return [120 + 75 * (x * Math.cos(yaw) - z * Math.sin(yaw)), 94 - 75 * (0.8 * y - 0.6 * h)]
  }
  let paths = ''
  const tau = 2 * Math.PI
  for (let row = 0; row < 17; row++) {
    let path = ''
    for (let j = 0; j <= 48; j++) {
      const angle = (tau * j) / 48
      const a = row < 8 ? angle : ((row - 12) * Math.PI) / 10,
        b = row < 8 ? (row * Math.PI) / 8 : angle
      const p = project(
        metricPoint(f, [Math.cos(a) * Math.cos(b), Math.sin(a), Math.cos(a) * Math.sin(b)]),
      )
      path += (j ? 'L' : 'M') + p.map((x) => x.toFixed(1)).join(' ')
    }
    paths += '<path d="' + path + '" opacity="' + (row === 12 || row === 0 ? 1 : 0.48) + '"/>'
  }
  const axes = ['x', 'y', 'z']
    .map((name, i) => {
      const [x, y] = project([0, 1, 2].map((k) => (i === k ? 1.11 : 0)))
      return (
        '<path stroke="#617e99" d="M120 94L' +
        x +
        ' ' +
        y +
        '"/><text fill="#a7c2d6" x="' +
        x +
        '" y="' +
        y +
        '">' +
        name +
        '</text>'
      )
    })
    .join('')
  return (
    '<svg viewBox="0 0 240 188" role="img" aria-label="Metric unit sphere at tick ' +
    f.tick +
    '"><circle cx="120" cy="94" r="75" fill="#10263a" stroke="#7f96a8" stroke-dasharray="3 4"/>' +
    axes +
    '<g fill="none" stroke="' +
    ink +
    '">' +
    paths +
    '</g></svg>'
  )
}
export function traces(runs: MetricRun[], key: Measure, tick: number) {
  const values = runs.flatMap((r) => r.frames.map((f) => f[key]))
  const lo = key === 'residual' ? 0 : Math.min(...values),
    hi = Math.max(...values)
  const range = hi - lo || 1
  const X = (i: number) => 85 + 36 * i,
    Y = (x: number) => 145 - (125 * (x - lo)) / range
  let body = ''
  runs.forEach((r, j) => {
    body +=
      '<text x="' +
      (90 + 202 * j) +
      '" y="-5" fill="' +
      inks[j] +
      '">' +
      String.fromCharCode(65 + j) +
      ' · λ ' +
      r.gain +
      '</text>'
  })
  for (let i = 0; i <= 4; i++) {
    const y = 145 - (i * 125) / 4
    body +=
      '<path stroke="#253952" d="M85 ' +
      y +
      'H949"/><text x="76" y="' +
      (y + 4) +
      '" text-anchor="end">' +
      numberLabel(lo + (range * i) / 4) +
      '</text>'
  }
  for (let i = 0; i <= 24; i += 3)
    body += '<text x="' + X(i) + '" y="167" text-anchor="middle">' + i + '</text>'
  body += '<path stroke="#eee" stroke-dasharray="3 3" d="M' + X(tick) + ' 12V148"/>'
  runs.forEach((r, j) => {
    const path = r.frames.map((f) => X(f.tick) + ',' + Y(f[key])).join(' ')
    body +=
      '<polyline fill="none" stroke="' +
      inks[j] +
      '" stroke-width="2.4" stroke-dasharray="' +
      ['none', '10 3', '3 3', '12 3 3 3'][j] +
      '" points="' +
      path +
      '"/><circle cx="' +
      X(tick) +
      '" cy="' +
      Y(r.frames[tick][key]) +
      '" r="5" fill="' +
      inks[j] +
      '" stroke="#081520"/>'
  })
  return (
    '<svg viewBox="0 -27 980 204" role="img" aria-label="Comparison across ticks 0 to 24" fill="#acc8dd" font-size="13">' +
    body +
    '</svg>'
  )
}
