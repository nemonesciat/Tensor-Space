import { metricAt, radialCone, type spacetime } from '../tensorscript/fields/spacetime.ts'
type Result = ReturnType<typeof spacetime>
export const num = (n: number) => String(+n.toPrecision(5))
const mint = '#65edcf',
  gold = '#ffc16d',
  ice = '#88dfff'
function ring(x: number, y: number, r: number, color: string, fill = 'none', dash = 'none') {
  return (
    '<circle cx="' +
    x +
    '" cy="' +
    y +
    '" r="' +
    r +
    '" stroke="' +
    color +
    '" fill="' +
    fill +
    '" stroke-dasharray="' +
    dash +
    '"/>'
  )
}
function label(x: number, y: number, text: string, color = '#b6cce0') {
  return '<text x="' + x + '" y="' + y + '" fill="' + color + '">' + text + '</text>'
}
function svg(height: number, body: string) {
  return (
    '<svg style="width:100%;display:block;background:#07111f;border-radius:10px;font:13px monospace" viewBox="0 0 640 ' +
    height +
    '">' +
    body +
    '</svg>'
  )
}
export function drawOrbit(el: HTMLElement, data: Result, zoom: number) {
  const a = data.launch,
    o = data.orbit
  if (!a || !o) return
  const points = o.samples.map((s) => [s.r * Math.cos(s.phi), s.r * Math.sin(s.phi)])
  const radius = Math.max(...o.samples.map((s) => s.r)),
    scale = (187 * zoom) / radius
  const xy = ([x, y]: number[]) => [320 + x * scale, 216 - y * scale]
  const path = points
    .map((p) =>
      xy(p)
        .map((n) => n.toFixed(2))
        .join(','),
    )
    .join(' ')
  const schwarz = data.formula.replace(/\s/g, '') === '1-2*M/r' && a.mass > 0
  let bg = '<path d="M0 216H640 M320 0V432" stroke="#23394e"/>'
  const step = 2 ** Math.ceil(Math.log2(42 / scale))
  for (let i = 1; i <= 10; i++) {
    const px = i * step * scale
    bg += ring(320, 216, px, '#1c3349')
    if (px < 280) bg += label(324 + px, 232, num(i * step), '#839fb9')
  }
  if (schwarz) {
    const b = scale * a.mass
    bg += ring(320, 216, 3 * b, gold, 'none', '4 5') + ring(320, 216, 2 * b, '#fa9664', '#010409')
    bg += label(15, 411, '● 2M horizon    ╌ 3M photon sphere', gold)
  }
  const angle = (a.angle * Math.PI) / 180
  const [x, y] = xy([a.radius, 0])
  bg +=
    '<path stroke="#a6a4dd" stroke-dasharray="4 6" d="M' +
    x +
    ' ' +
    y +
    ' l' +
    900 * Math.cos(angle) +
    ' ' +
    -900 * Math.sin(angle) +
    '"/>'
  bg +=
    '<polyline points="' +
    path +
    '" fill="none" stroke="#337386" stroke-width="2"/><polyline data-trail fill="none" stroke="' +
    mint +
    '" stroke-width="3"/>' +
    ring(x, y, 4, ice, ice) +
    '<g data-marker>' +
    ring(0, 0, 11, mint, '#63ebca33') +
    ring(0, 0, 4, mint, 'white') +
    '</g>'
  el.innerHTML = svg(
    432,
    bg + label(15, 24, 'EQUATOR   /   r, φ', ice) + label(468, 24, '╌ launch direction', '#bcb7f9'),
  )
  const trail = el.querySelector('[data-trail]')!,
    marker = el.querySelector('[data-marker]')!,
    vertices = path.split(' ')
  return (i: number) => {
    trail.setAttribute('points', vertices.slice(0, i + 1).join(' '))
    marker.setAttribute('transform', 'translate(' + vertices[i] + ')')
  }
}
export function drawCones(el: HTMLElement, data: Result, index: number, ingoing: boolean) {
  const a = data.launch,
    o = data.orbit
  if (!a || !o) return
  const current = o.samples[index],
    base = a.mass || a.radius / 6
  let body = label(
    14,
    22,
    '↑ ' + (ingoing ? 'T (ingoing)' : 't (static)') + '    → r     /     future null directions',
    ice,
  )
  ;[1.5 * base, 2 * base, 3 * base, 6 * base, current.r].forEach((r, i) => {
    const x = 65 + i * 126,
      y = 99,
      color = i === 4 ? mint : gold
    body += '<path stroke="#31485d" d="M' + (x - 51) + ' ' + y + 'h102 M' + x + ' 39v117"/>'
    try {
      const f = metricAt(data.formula, a.mass, r).f
      const rays = radialCone(f, ingoing).map(([dx, dy]) => {
        const k = 51 / Math.hypot(dx, dy)
        return x + dx * k + ',' + (y - dy * k)
      })
      if (rays.length)
        body +=
          '<polygon points="' +
          rays[0] +
          ' ' +
          x +
          ',' +
          y +
          ' ' +
          rays[1] +
          '" fill="' +
          color +
          '22"/><path d="M' +
          rays[0] +
          ' L' +
          x +
          ',' +
          y +
          ' ' +
          rays[1] +
          '" fill="none" stroke="' +
          color +
          '" stroke-width="2.5"/>'
      else body += label(x - 38, 80, 'no static', gold)
      body += label(x - 50, 189, 'F ' + num(f), color)
    } catch {
      body += label(x - 40, 80, 'undefined', gold)
    }
    body +=
      ring(x, y, 2, color, color) + label(x - 50, 170, (i === 4 ? '● ' : '') + 'r ' + num(r), color)
  })
  el.innerHTML = svg(201, body)
}
