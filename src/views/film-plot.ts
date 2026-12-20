import type { Film, Study } from '../geometry/film.ts'
type XY = number[]
export function drawFilm(
  canvas: HTMLCanvasElement,
  s: Film,
  study: Study,
  mode: 'density' | 'area' | 'flux',
) {
  const c = canvas.getContext('2d')!
  c.setTransform(2, 0, 0, 2, 0, 0)
  c.clearRect(0, 0, 720, 510)
  const scale = 116 * s.zoom,
    ca = Math.cos(s.yaw),
    sa = Math.sin(s.yaw),
    ct = Math.cos(s.tilt),
    st = Math.sin(s.tilt)
  function project([x, y, z]: XY) {
    const t = sa * x + ca * y
    return [360 + scale * (ca * x - sa * y), 260 - scale * (st * t + ct * z), ct * t - st * z]
  }
  function path(points: XY[], close = false) {
    c.beginPath()
    points.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)))
    if (close) c.closePath()
  }
  function dot(p: XY, r: number, color: string) {
    c.beginPath()
    c.arc(p[0], p[1], r, 0, 7)
    c.fillStyle = color
    c.fill()
  }
  const base = project([0, 0, 0])
  c.lineWidth = 1
  c.strokeStyle = '#53799542'
  for (let i = -6; i <= 6; i++)
    for (const sign of [true, false]) {
      path([-1.5, 1.5].map((t) => project(sign ? [t, i / 4, 0] : [i / 4, t, 0])))
      c.stroke()
    }
  c.font = '13px monospace'
  for (let i = 0; i < 3; i++) {
    const a = [0, 0, 0]
    a[i] = 1.48
    const p = project(a)
    path([base, p])
    c.strokeStyle = '#86bce080'
    c.stroke()
    c.fillStyle = '#abbfd8'
    c.fillText('xyz'[i], p[0] + 4, p[1])
  }
  const peak = Math.max(1e-12, ...study.cells.map((x) => Math.abs(x.sample[mode])))
  const cells = study.cells
    .map(({ pts, sample }) => ({
      sample,
      poly: pts.map((p) => project(p.point)),
      depth: project(sample.point)[2],
    }))
    .sort((a, b) => b.depth - a.depth)
  for (const { poly, sample } of cells) {
    const v = sample[mode] / peak
    path(poly, true)
    c.fillStyle =
      'hsl(' + (v < 0 ? 19 : 184 - Math.abs(v) * 16) + ' 66% ' + (15 + Math.abs(v) * 32) + '%)'
    c.fill()
    c.strokeStyle = '#a4eaff52'
    c.lineWidth = 0.8
    c.stroke()
  }
  const rim = study.rim.map((p) => project(p.point))
  path(rim, true)
  c.strokeStyle = '#ffc668'
  c.lineWidth = 2.6
  c.stroke()
  for (let i = 0; i < rim.length; i += Math.floor(rim.length / 4)) {
    const [x, y] = rim[i],
      b = rim[i + 1],
      a = Math.atan2(b[1] - y, b[0] - x)
    c.save()
    c.translate(x, y)
    c.rotate(a)
    path(
      [
        [9, 0],
        [-6, -5],
        [-4, 0],
        [-6, 5],
      ],
      true,
    )
    c.fillStyle = '#ffdd8d'
    c.fill()
    c.restore()
  }
  const handle = project(study.center.point)
  dot(handle, 10, '#10223c')
  dot(handle, 7, '#ffe1a1')
  const p = project(study.probe(s.u, s.v).point)
  dot(p, 7, '#301a50')
  dot(p, 4.5, '#ecc3ff')
  c.fillStyle = '#d6ebff'
  c.fillText('PEAK |' + mode + '|  ' + peak.toPrecision(4), 18, 26)
  c.fillStyle = '#ffce76'
  c.fillText('∂S  ' + (s.sign > 0 ? '↺' : '↻'), 620, 26)
  c.fillStyle = '#0a1828ec'
  c.fillRect(8, 366, 136, 136)
  for (const { pts, sample } of study.cells) {
    path(
      pts.map((p) => [76 + 59 * p.u, 434 - 59 * p.v]),
      true,
    )
    c.fillStyle = sample[mode] < 0 ? '#ef884f' : '#47d9c9'
    c.globalAlpha = 0.25 + (0.7 * Math.abs(sample[mode])) / peak
    c.fill()
    c.globalAlpha = 1
  }
  dot([76 + 59 * s.u, 434 - 59 * s.v], 5, '#facaff')
  c.fillStyle = '#cbdaea'
  c.fillText('u', 136, 438)
  c.fillText('v', 72, 376)
  return handle
}
