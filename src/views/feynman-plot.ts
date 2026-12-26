import type { Graph, Point } from '../tensorscript/feynman.ts'
export const ink = { fermion: '#74ede2', photon: '#ffd17a', gluon: '#c7a1ff', scalar: '#ff94ad' }
export function camera(space = false) {
  return { space, yaw: space ? -0.46 : 0, pitch: space ? 0.48 : 0, zoom: 1 }
}
type Camera = ReturnType<typeof camera>
export function displacement(c: Camera, u: number, v: number) {
  const dx = u / c.zoom,
    dy = v / c.zoom,
    h = dy * Math.sin(c.pitch)
  return [
    dx * Math.cos(c.yaw) + h * Math.sin(c.yaw),
    dy * Math.cos(c.pitch),
    dx * Math.sin(c.yaw) - h * Math.cos(c.yaw),
  ]
}
function project(c: Camera, { x, y, z }: Point) {
  const t = (x - 400) * Math.sin(c.yaw) - z * Math.cos(c.yaw)
  return [
    400 + c.zoom * ((x - 400) * Math.cos(c.yaw) + z * Math.sin(c.yaw)),
    230 + c.zoom * ((y - 230) * Math.cos(c.pitch) + t * Math.sin(c.pitch)),
  ]
}
const pair = (x: number, y: number) => x.toFixed(1) + ',' + y.toFixed(1)
export function drawing(
  g: Graph,
  c = camera(),
  point = -1,
  edge = -1,
  chords: number[] = [],
  mini = false,
) {
  const out = ['<rect width="800" height="460" fill="#081523"/>']
  const path = (d: string, color: string, width: number, attrs = '') =>
    '<path fill="none" stroke="' +
    color +
    '" stroke-width="' +
    width +
    '" d="' +
    d +
    '" ' +
    attrs +
    '/>'
  const positions = g.points.map((p) => project(c, p))
  if (!mini)
    for (let x = 0; x <= 800; x += 40)
      out.push(path('M' + x + ' 0v460 M0 ' + x + 'h800', '#132739', 1))
  g.edges.forEach(({ a, b, bend, type }, j) => {
    const p = g.points[a],
      q = g.points[b],
      dx = q.x - p.x,
      dy = q.y - p.y,
      len = Math.hypot(dx, dy) || 1
    function base(t: number) {
      const k = bend * Math.sin(Math.PI * t)
      return project(c, {
        x: p.x + t * dx - (dy * k) / len,
        y: p.y + t * dy + (dx * k) / len,
        z: p.z + t * (q.z - p.z) + k * 0.35,
        leg: false,
      })
    }
    function angle(t: number) {
      const [x, y] = base(t - 0.001),
        [u, v] = base(t + 0.001)
      return Math.atan2(v - y, u - x)
    }
    const curly = type === 'gluon',
      wave = curly || type === 'photon',
      n = Math.min(42, Math.max(3, Math.round((len + Math.abs(bend)) / (curly ? 13 : 23))))
    const pts = Array.from({ length: wave ? n * 10 + 1 : 49 }, (_, i) => {
      const t = i / (wave ? n * 10 : 48),
        [x, y] = base(t),
        th = angle(t),
        f = t * n * 2 * Math.PI
      const h = curly ? 6 * (1 - Math.cos(f)) : wave ? 5 * Math.sin(f) : 0,
        l = curly ? 7 * Math.sin(f) : 0
      return pair(x - h * Math.sin(th) + l * Math.cos(th), y + h * Math.cos(th) + l * Math.sin(th))
    })
    const d = 'M' + pts.join(' '),
      color = ink[type]
    out.push(
      '<g data-edge="' +
        j +
        '"><title>Line ' +
        (j + 1) +
        ' · ' +
        type +
        ' · ' +
        (a + 1) +
        ' → ' +
        (b + 1) +
        '</title>',
    )
    out.push(path(d, '#081523', mini ? 14 : 8))
    if (edge === j || chords.includes(j))
      out.push(path(d, edge === j ? '#ffffff55' : '#ab79ff70', 11))
    out.push(path(d, color, mini ? 9 : 3, type === 'scalar' ? 'stroke-dasharray="10 7"' : ''))
    const [x, y] = base(0.5)
    if (type === 'fermion')
      out.push(
        '<path transform="translate(' +
          pair(x, y) +
          ') rotate(' +
          (angle(0.5) * 180) / Math.PI +
          ') scale(' +
          (mini ? 2.6 : 1) +
          ')" d="M11 0L-9 -7L-6 0L-9 7Z" fill="' +
          color +
          '"/>',
      )
    if (!mini) out.push(path(d, 'transparent', 19, 'style="cursor:pointer"'))
    out.push('</g>')
  })
  let leg = 0
  positions.forEach(([x, y], i) => {
    const ext = g.points[i].leg
    out.push(
      '<g data-point="' +
        i +
        '" transform="translate(' +
        pair(x, y) +
        ')" style="cursor:grab"><circle r="15" fill="transparent" stroke="' +
        (point === i ? 'white' : 'none') +
        '"/><circle r="' +
        (mini ? 16 : 7) +
        '" stroke="#a0e8f2" stroke-width="2" fill="' +
        (ext ? '#081523' : '#efffff') +
        '"/>',
    )
    if (!mini)
      out.push(
        '<text x="10" y="-12" style="font: bold 16px monospace;paint-order:stroke;stroke:#081523;stroke-width:4px;fill:#ccdfef">' +
          (ext ? 'p' + ++leg : 'V' + (i + 1)) +
          '</text>',
      )
    out.push('</g>')
  })
  return out.join('')
}
