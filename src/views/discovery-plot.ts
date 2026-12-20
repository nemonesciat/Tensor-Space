import type { Sample, Observation } from '../tensorscript/discovery.ts'
export const fmtScan = (x: number) => String(+x.toPrecision(6))
export const measures = {
  det: 'Determinant',
  rank: 'Numerical rank',
  asymmetry: 'Symmetry defect',
  norm: 'Norm',
  scalar: 'Value',
}
export type Measure = keyof typeof measures
const markers = [
  ['symmetric', 'Symmetric', '#68e8d1'],
  ['skew', 'Skew', '#d8a2ff'],
  ['orthogonal', 'Orthogonal', '#90befa'],
] as const
export function scanPlot(rows: Sample[], key: Measure, current: number) {
  const values = rows.map((r) => r.reading?.[key])
  const nums = values.filter((v): v is number => v !== undefined)
  const lo = Math.min(0, ...nums),
    hi = Math.max(0, ...nums)
  const scale = Math.max(Math.abs(lo), Math.abs(hi)) || 1
  const X = (i: number) => 110 + (850 * i) / (rows.length - 1)
  const Y = (v: number) => 180 - (154 * (v / scale - lo / scale)) / (hi / scale - lo / scale || 1)
  let html = '',
    line = '',
    pen = false
  for (let i = 0; i <= 4; i++) {
    const y = 26 + (154 * i) / 4
    html +=
      '<path stroke="#29415a" d="M110 ' +
      y +
      'H960"/><text x="101" y="' +
      (y + 4) +
      '" text-anchor="end">' +
      fmtScan(hi * (1 - i / 4) + (lo * i) / 4) +
      '</text>'
  }
  if (hi === lo) html = ''
  html += '<path d="M110 ' + Y(0) + 'H960" stroke="#648099"/>'
  const width = 850 / (rows.length - 1)
  markers.forEach(([, label], j) => {
    html +=
      '<text text-anchor="end" x="100" y="' +
      (207 + 20 * j) +
      '">' +
      label +
      '</text><path stroke="#192c40" stroke-width="10" d="M110 ' +
      (203 + j * 20) +
      'H960"/>'
  })
  rows.forEach((r, i) => {
    const x = X(i),
      v = values[i]
    if (r.error)
      html +=
        '<rect x="' +
        (x - width / 2) +
        '" width="' +
        width +
        '" y="22" height="228" fill="#ee7d69" opacity=".3"/>'
    if (r.events.length)
      html += '<path stroke="#ffbb65" opacity=".65" stroke-dasharray="3 4" d="M' + x + ' 15V250"/>'
    if (v !== undefined) {
      line +=
        (!pen ? 'M' : key === 'rank' ? 'H' : 'L') + x + (pen && key === 'rank' ? 'V' : ' ') + Y(v)
      if (r.events.length || i === current || !pen)
        html += '<circle cx="' + x + '" cy="' + Y(v) + '" r="4" fill="#ffc36e"/>'
    }
    pen = v !== undefined
    markers.forEach(([flag, , ink], j) => {
      if (r.reading?.[flag])
        html +=
          '<rect y="' +
          (198 + 20 * j) +
          '" height="10" x="' +
          Math.max(110, x - Math.max(3, width) / 2) +
          '" width="' +
          Math.min(Math.max(3, width), 960 - x + Math.max(3, width) / 2) +
          '" fill="' +
          ink +
          '"/>'
    })
  })
  for (let i = 0; i <= 4; i++) {
    const j = Math.round(((rows.length - 1) * i) / 4)
    if (i && j === Math.round(((rows.length - 1) * (i - 1)) / 4)) continue
    html += '<text x="' + X(j) + '" y="274" text-anchor="middle">' + fmtScan(rows[j].x) + '</text>'
  }
  return (
    '<svg role="img" aria-label="' +
    measures[key] +
    ' by parameter, with symmetry bands" viewBox="0 0 1030 286" fill="#becfe0" font-size="13">' +
    html +
    '<path d="' +
    line +
    '" fill="none" stroke="#68e7d3" stroke-width="2.3"/><path d="M' +
    X(current) +
    ' 10V255" stroke="white" stroke-width="1.7"/></svg>'
  )
}
export function readingText(r: Observation) {
  const entries = Object.entries(measures).flatMap(([k, label]) => {
    const v = r[k as Measure]
    return v === undefined ? [] : [label + '   ' + fmtScan(v)]
  })
  for (const [k, label] of markers)
    if (r[k] !== undefined) entries.push(label + '   ' + (r[k] ? 'yes' : 'no'))
  return entries.join('\n')
}
