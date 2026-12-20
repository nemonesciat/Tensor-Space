import { gram } from '../tensorscript/fields/measure.ts'
import { tensor, type Frame } from '../tensorscript/fields/slots.ts'
import { fmt } from './lab-kit.ts'

type Point = { E: number; F: number; G: number; x: number; y: number }
const frame: Frame = { name: 'Plane', coordinates: ['x', 'y'], orientation: 1 }
const lo = { frame, dual: true }
export function measure({ E, F, G }: Pick<Point, 'E' | 'F' | 'G'>, u: number[], v: number[]) {
  const g = tensor([lo, lo], [E, F, F, G])
  const { entries, duals, det } = gram(
    g,
    [u, v].map((p) => tensor([{ frame, dual: false }], p)),
  )
  const density = Math.sqrt(E * G - F * F)
  // Positive square root of a symmetric positive definite 2x2 matrix.
  const d = Math.sqrt(E + G + 2 * density)
  const root = ([x, y]: number[]) => [
    ((E + density) * x + F * y) / d,
    (F * x + (G + density) * y) / d,
  ]
  const oriented = u[0] * v[1] - u[1] * v[0]
  const source = [
    'frame Plane(x,y) +',
    'frame Pair(a,b) +',
    'g = metric(Plane; ' + g.data.join(',') + ')',
    'u = tensor(Plane; 1; ' + u.join(',') + ')',
    'v = tensor(Plane; 1; ' + v.join(',') + ')',
    'uFlat = lower(u,g,1)',
    'vFlat = lower(v,g,1)',
    'uu = norm2(g,u)',
    'uv = inner(g,u,v)',
    'vv = norm2(g,v)',
    'Gram = gram(Pair,g,u,v)',
    'area2 = gramdet(g,u,v)',
    'density2 = det(g)',
  ].join('\n')
  return {
    entries,
    duals,
    det,
    density,
    oriented,
    area: Math.abs(oriented) * density,
    root,
    source,
  }
}

export function gramView(box: HTMLElement) {
  box.innerHTML = `<div class="controls"><strong>Area & duals</strong>
 <select aria-label="Measurement point"><option>Active pin</option><option>Gold ray</option></select>
 <button data-basis>Unit square</button><button data-parallel>Make parallel</button><button data-swap>Swap u and v</button>
 <label><input type="checkbox" checked>Dual levels</label>
 <button data-gram-save>Save Gram .tsr</button></div>
 <canvas width="1600" height="770" aria-label="Drag the cyan u or gold v endpoint on the left. Right shows metric lengths."></canvas>
 <output></output><small>Drag u or v on the left. Dotted lines are constant values of u♭ or v♭, one unit apart. The right panel applies √g at the same point. Both panels share one drawing scale.</small>`
  const canvas = box.querySelector('canvas')!,
    c = canvas.getContext('2d')!,
    mode = box.querySelector('select')!,
    levels = box.querySelector('input')!
  const vec = (p: number[]) => '(' + p.map(fmt).join(', ') + ')'
  const colors = ['#65efe2', '#ffc374']
  let vectors = [
      [1, 0],
      [0, 1],
    ],
    anchor: Point,
    ray: Point,
    unit = 90,
    drag = -1,
    source = ''
  function draw() {
    if (!ray || box.hidden) return
    const p = mode.selectedIndex ? ray : anchor
    const [u, v] = vectors,
      m = measure(p, u, v),
      mapped = vectors.map(m.root)
    source = '# Local metric at x,y = ' + p.x + ',' + p.y + '\n' + m.source
    const lengths = [Math.sqrt(m.entries[0]), Math.sqrt(m.entries[3])]
    if (drag < 0)
      unit =
        135 /
        Math.max(
          1.15,
          ...[vectors, mapped].flatMap(([a, b]) => [
            Math.abs(a[0]) + Math.abs(b[0]),
            Math.abs(a[1]) + Math.abs(b[1]),
          ]),
        )
    c.setTransform(2, 0, 0, 2, 0, 0)
    c.fillStyle = '#091728'
    c.fillRect(0, 0, 800, 385)
    for (const [i, vs] of [vectors, mapped].entries()) {
      c.save()
      c.translate(200 + 400 * i, 188)
      c.font = '15px system-ui'
      c.textAlign = 'center'
      c.fillStyle = '#d5eaf8'
      c.fillText(
        i ? 'Metric lengths · orthonormal frame' : 'Chart coordinates · drag endpoints',
        0,
        -160,
      )
      c.fillText(
        i
          ? 'Area ' + fmt(m.area) + '   ·   det Gram ' + fmt(m.det)
          : 'Signed coordinate area ' + fmt(m.oriented),
        0,
        179,
      )
      c.beginPath()
      c.rect(-193, -146, 386, 292)
      c.clip()
      c.scale(unit, -unit)
      const line = (x: number, y: number, a: number, b: number, color: string, w = 1) => {
        c.beginPath()
        c.moveTo(x, y)
        c.lineTo(a, b)
        c.strokeStyle = color
        c.lineWidth = w / unit
        c.stroke()
      }
      const span = 250 / unit
      for (let k = -Math.ceil(span); k <= span; k++) {
        line(k, -span, k, span, k ? '#25384c' : '#647c98')
        line(-span, k, span, k, k ? '#25384c' : '#647c98')
      }
      if (levels.checked) {
        c.setLineDash([4 / unit, 5 / unit])
        ;(i ? mapped : m.duals).forEach(([x, y], j) => {
          const n = Math.hypot(x, y)
          if (n < 1e-10) return
          c.save()
          c.rotate(Math.atan2(y, x))
          const count = Math.ceil(span * n)
          for (let k = -count; k <= count; k++) line(k / n, -span, k / n, span, colors[j] + '77')
          c.restore()
        })
        c.setLineDash([])
      }
      const [a, b] = vs
      c.beginPath()
      c.moveTo(0, 0)
      c.lineTo(a[0], a[1])
      c.lineTo(a[0] + b[0], a[1] + b[1])
      c.lineTo(b[0], b[1])
      c.closePath()
      c.fillStyle = '#4fdbce33'
      c.fill()
      c.strokeStyle = '#88accb'
      c.lineWidth = 1.5 / unit
      c.stroke()
      vs.forEach(([x, y], j) => {
        line(0, 0, x, y, colors[j], 3)
        c.fillStyle = colors[j]
        c.beginPath()
        c.arc(x, y, 6 / unit, 0, 2 * Math.PI)
        c.fill()
        c.save()
        c.scale(1 / unit, -1 / unit)
        c.fillText(j ? 'v' : 'u', x * unit + 11, -y * unit - 7)
        c.restore()
      })
      c.restore()
    }
    box.querySelector('output')!.textContent =
      'At ' +
      vec([p.x, p.y]) +
      '   ·   √det g = ' +
      fmt(m.density) +
      '   ·   ‖u‖ = ' +
      fmt(lengths[0]) +
      '   ·   ‖v‖ = ' +
      fmt(lengths[1]) +
      '   ·   g(u,v) = ' +
      fmt(m.entries[1]) +
      '   ·   u♭ = ' +
      vec(m.duals[0]) +
      '   ·   v♭ = ' +
      vec(m.duals[1])
  }
  const local = (e: PointerEvent) => {
    const r = canvas.getBoundingClientRect()
    return [
      (((e.clientX - r.left) * 800) / r.width - 200) / unit,
      (188 - ((e.clientY - r.top) * 385) / r.height) / unit,
    ]
  }
  canvas.onpointerdown = (e) => {
    const [x, y] = local(e)
    drag = vectors.findIndex(([a, b]) => Math.hypot(x - a, y - b) * unit < 21)
    if (drag >= 0) canvas.setPointerCapture(e.pointerId)
  }
  canvas.onpointermove = (e) => {
    if (drag < 0 || !canvas.hasPointerCapture(e.pointerId)) return
    vectors[drag] = local(e).map((x) => Math.max(-2, Math.min(2, Math.round(x * 100) / 100)))
    draw()
  }
  canvas.onlostpointercapture = () => {
    drag = -1
    draw()
  }
  mode.onchange = levels.onchange = draw
  const action = (name: string, fn: () => void) => {
    box.querySelector<HTMLButtonElement>('[data-' + name + ']')!.onclick = () => {
      fn()
      draw()
    }
  }
  action(
    'basis',
    () =>
      (vectors = [
        [1, 0],
        [0, 1],
      ]),
  )
  action('parallel', () => (vectors[1] = vectors[0].map((x) => x * 0.6)))
  action('swap', () => vectors.reverse())
  action('gram-save', () => {
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([source], { type: 'text/plain' }))
    a.download = 'gram.tsr'
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 4000)
  })
  return (pin: Point | undefined, p: Point) => {
    anchor = pin ?? p
    ray = p
    mode.options[0].disabled = !pin
    if (!pin) mode.selectedIndex = 1
    draw()
  }
}
