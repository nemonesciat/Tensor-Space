import { studioFile, check } from '../project/archive.ts'
import { scalarDerivatives } from '../tensorscript/fields/differential.ts'
import type { Scene } from './relief-plot.ts'

export type Brush = { x: number; y: number; sign: number; width?: number }
type Plane = Scene['field']
export function painted(plane: Plane, brushes: Brush[]) {
  // Gaussian spots with adjustable width. The corresponding .tsr uses generic expression jets.
  function at(x: number, y: number) {
    let v = 0,
      dx = 0,
      dy = 0,
      xx = 0,
      xy = 0,
      yy = 0
    for (const b of brushes) {
      let u = x - b.x,
        w = y - b.y,
        q = 1 / (b.width ?? 1) ** 2,
        a = b.sign * Math.exp(-q * (u * u + w * w))
      v += a
      u *= q
      w *= q
      dx -= 2 * u * a
      dy -= 2 * w * a
      xx += (4 * u * u - 2 * q) * a
      xy += 4 * u * w * a
      yy += (4 * w * w - 2 * q) * a
    }
    const g = plane.sample(x, y)
    const inv = [g.G, -g.F, -g.F, g.E].map((z) => z / Math.exp(4 * g.phi))
    const gamma = [0, 1].flatMap((i) => [g.xx[i], g.xy[i], g.xy[i], g.yy[i]])
    const f = { v, d: [dx, dy], h: [xx, xy, xy, yy] }
    return { ...f, ...scalarDerivatives(f, inv, gamma) }
  }
  const formula =
    brushes
      .map(
        (b) =>
          b.sign +
          '*exp(-((x-(' +
          b.x +
          '))^2+(y-(' +
          b.y +
          '))^2)*' +
          1 / (b.width ?? 1) ** 2 +
          ')',
      )
      .join('+') || '0'
  const source = [
    plane.source,
    'f = scalarfield(g; ' + formula + ')',
    'df = d(f)',
    'V = grad(f)',
    'dual = lower(V,g,1)',
    'H = hessian(f)',
    'D = covariant(V)',
    'flux = div(V)',
    'L = laplaceBeltrami(f)',
    'check = sub(flux,L)',
  ].join('\n')
  function snapshot(x: number, y: number) {
    return source
      .slice(source.indexOf('frame Relief'))
      .replace(/metric\(Relief; [^;]+;/, 'metric(Relief; ' + [x, y, 0, 0].join(',') + ';')
  }
  return { at, source, snapshot }
}
type Field = ReturnType<typeof painted>
export function landscape(c: CanvasRenderingContext2D, field: Field, laplace: boolean) {
  const arrows = []
  for (let j = 0; j < 60; j++)
    for (let i = 0; i < 90; i++) {
      const x = i * 8 + 4,
        y = j * 8 + 4
      const f = field.at((x - 360) / 90, (240 - y) / 90)
      const z = laplace ? f.laplacian : f.v
      const t = Math.tanh(Math.abs(z) * (laplace ? 0.65 : 2))
      const rgb = z > 0 ? [19, 158, 148] : [211, 92, 36]
      c.fillStyle = 'rgb(' + rgb.map((v, k) => Math.round([10, 24, 44][k] + v * t)).join(',') + ')'
      c.fillRect(x - 4, y - 4, 8, 8)
      if (i % 5 === 2 && j % 5 === 2) arrows.push({ x, y, f })
    }
  c.strokeStyle = '#bee6fc66'
  c.lineWidth = 1
  c.beginPath()
  c.moveTo(0, 240)
  c.lineTo(720, 240)
  c.moveTo(360, 0)
  c.lineTo(360, 480)
  c.stroke()
  c.fillStyle = '#fff'
  c.font = '15px sans-serif'
  c.fillText('x', 702, 233)
  c.fillText('y', 368, 16)
  for (const { x, y, f } of arrows) arrow(c, x, y, f.grad, 16, '#ddfffb')
}
function arrow(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  [u, v]: number[],
  scale: number,
  color: string,
) {
  const len = scale * Math.tanh(Math.hypot(u, v) * 2)
  if (len < 2) return
  c.save()
  c.translate(x, y)
  c.rotate(Math.atan2(-v, u))
  c.strokeStyle = color
  c.lineWidth = scale > 20 ? (color === '#ffc45c' ? 6 : 3) : 1.4
  c.beginPath()
  const h = Math.min(len * 0.45, scale > 20 ? 9 : 4)
  c.moveTo(0, 0)
  c.lineTo(len, 0)
  c.lineTo(len - h, -h * 0.65)
  c.moveTo(len, 0)
  c.lineTo(len - h, h * 0.65)
  c.stroke()
  c.restore()
}
export function fieldPaint(box: HTMLElement, refresh: () => void) {
  box.innerHTML = `<div class="controls"><strong>Scalar field</strong>
 <select aria-label="Field tool" data-tool><option>Probe</option><option>Paint peak</option><option>Paint well</option></select>
 <select aria-label="Field colors" data-color><option>Color by f</option><option>Color by Δg f</option></select>
 <label>Strength <input type="number" min=".1" max="3" step=".1" value="1" data-strength></label><label>Width <input type="number" min=".25" max="2" step=".05" value="1" data-width></label>
 <button data-back>Undo spot</button><button data-erase>Clear field</button><button data-start>Reset field</button></div>
 <div class="reliefColumns"><div><canvas width="1440" height="960" data-map aria-label="Scalar field and metric gradient, x from −4 to 4 and y from −8/3 to 8/3"></canvas>
 <small>Drag to probe. Click to stamp up to eight spots. Teal is positive, amber negative. Arrows show gradient direction with compressed length.</small></div>
 <div><strong>At the white point</strong><output></output><button data-snapshot>Save probe .tsr</button><p>Gold shows the flat gradient. Violet shows the metric gradient. Lower its index to recover df. Turn Axis above and watch which quantities stay fixed.</p>
 <small>Save .tsr includes the field. The Manifold Laboratory follows it along the central ray from launch.</small></div></div>`
  const q = (s: string) => box.querySelector<HTMLButtonElement>(s)!
  const strength = box.querySelector<HTMLInputElement>('[data-strength]')!,
    width = box.querySelector<HTMLInputElement>('[data-width]')!
  const canvas = box.querySelector('canvas')!,
    c = canvas.getContext('2d')!
  const layer = document.createElement('canvas')
  layer.width = 1440
  layer.height = 960
  const bg = layer.getContext('2d')!
  bg.scale(2, 2)
  const tool = box.querySelector<HTMLSelectElement>('[data-tool]')!,
    color = box.querySelector<HTMLSelectElement>('[data-color]')!
  let spots: Brush[] = [],
    x = 0,
    y = 0.45,
    field: Field,
    previous: Plane | undefined
  const pair = (a: number[]) => '(' + a.map((v) => +v.toFixed(4)).join(', ') + ')'
  function probe() {
    c.drawImage(layer, 0, 0)
    c.save()
    c.scale(2, 2)
    const a = 360 + x * 90,
      b = 240 - y * 90,
      f = field.at(x, y)
    arrow(c, a, b, f.d, 64, '#ffc45c')
    arrow(c, a, b, f.grad, 64, '#dcaaff')
    c.fillStyle = 'white'
    c.beginPath()
    c.arc(a, b, 5, 0, 2 * Math.PI)
    c.fill()
    c.restore()
    box.querySelector('output')!.textContent = [
      'p = ' + pair([x, y]),
      'f = ' + +f.v.toFixed(4),
      'df = ' + pair(f.d),
      'grad = ' + pair(f.grad),
      'H₁ = ' + pair(f.hessian.slice(0, 2)),
      'H₂ = ' + pair(f.hessian.slice(2)),
      'Δ flat = ' + +(f.h[0] + f.h[3]).toFixed(4),
      'div grad = Δg = ' + +f.laplacian.toFixed(4),
      spots.length + ' / 8 spots',
    ].join('\n')
  }
  function invalidate() {
    previous = undefined
    refresh()
  }
  function reset() {
    strength.value = width.value = '1'
    spots = [
      { x: 0.8, y: 0.45, sign: 1 },
      { x: -1.25, y: -0.6, sign: -1 },
    ]
    x = 0
    y = 0.45
    tool.selectedIndex = color.selectedIndex = 0
    previous = undefined
  }
  studioFile.register(
    'paint',
    () => ({ spots, x, y, color: color.selectedIndex }),
    (raw) => {
      check(
        Array.isArray(raw.spots) &&
          raw.spots.length <= 8 &&
          [0, 1].includes(raw.color) &&
          [raw.x, raw.y].every(Number.isFinite) &&
          Math.abs(raw.x) <= 4 &&
          Math.abs(raw.y) <= 3,
      )
      for (const b of raw.spots)
        check(
          [b.x, b.y, b.sign, b.width ?? 1].every(Number.isFinite) &&
            Math.abs(b.x) <= 4 &&
            Math.abs(b.y) <= 3 &&
            Math.abs(b.sign) <= 3 &&
            (b.width ?? 1) >= 0.25 &&
            (b.width ?? 1) <= 2,
        )
      return () => {
        reset()
        spots = raw.spots
        x = raw.x
        y = raw.y
        color.selectedIndex = raw.color
      }
    },
  )
  reset()
  q('[data-start]').onclick = () => {
    reset()
    refresh()
  }
  q('[data-erase]').onclick = () => {
    spots = []
    invalidate()
  }
  q('[data-back]').onclick = () => {
    spots.pop()
    invalidate()
  }
  q('[data-snapshot]').onclick = () => {
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([field.snapshot(x, y)], { type: 'text/plain' }))
    a.download = 'field-probe.tsr'
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 4000)
  }
  color.onchange = invalidate
  function move(e: PointerEvent, stamp: boolean) {
    const r = canvas.getBoundingClientRect()
    x = +Math.max(-4, Math.min(4, 8 * ((e.clientX - r.left) / r.width - 0.5))).toFixed(3)
    y = +Math.max(-2.66, Math.min(2.66, ((0.5 - (e.clientY - r.top) / r.height) * 16) / 3)).toFixed(
      3,
    )
    if (stamp && tool.selectedIndex && spots.length < 8) {
      for (const input of [strength, width]) {
        input.required = true
        if (!input.reportValidity()) return
      }
      spots.push({
        x,
        y,
        width: +width.value,
        sign: (tool.selectedIndex === 1 ? 1 : -1) * Number(strength.value),
      })
      invalidate()
    } else probe()
  }
  canvas.onpointerdown = (e) => {
    if (e.isPrimary && e.button === 0) {
      canvas.setPointerCapture(e.pointerId)
      move(e, true)
    }
  }
  canvas.onpointermove = (e) => {
    if (canvas.hasPointerCapture(e.pointerId)) move(e, false)
  }
  return {
    reset,
    update(plane: Plane) {
      if (previous !== plane) {
        field = painted(plane, spots)
        previous = plane
        landscape(bg, field, color.selectedIndex === 1)
        q('[data-back]').disabled = q('[data-erase]').disabled = !spots.length
        probe()
      }
      return field.source
    },
  }
}
