import { tidalHistory } from '../tensorscript/fields/tides.ts'
import type { MetricField } from '../tensorscript/fields/manifold.ts'
import { determinant } from '../algebra/spaces.ts'
import { drawSphere } from './sphere-draw.ts'
import type { Insert } from './lab-kit.ts'

const colors = ['#66ebd3', '#c099ff', '#ffbc69']
const names = ['Full Riemann', 'Weyl only', 'Ricci incl. scalar']
const fmt = (n: number) => String(+n.toPrecision(5))
const matrix = (m: number[][]) =>
  m.map((row) => row.map((x) => fmt(x).padStart(12)).join(' ')).join('\n')
export function tidalView(root: HTMLElement, insert: Insert) {
  root.innerHTML = `<div class="controls">${names.map((s, i) => '<button data-layer="' + i + '">' + s + '</button>').join('')}<button data-home>Reset camera</button></div>
 <canvas width="800" height="600" tabindex="0" aria-label="256 infinitesimal separations in the observer frame. Drag or use arrows to rotate."></canvas>
 <output data-summary></output><div class="controls"><button data-j>Insert separation J</button><button data-t>Insert tide T</button></div>
 <small data-info role="status"></small>
 <details><summary>Jacobi equation · J″ = −TJ</summary><pre data-read></pre>
 <p>Initially J = I and J′ = 0. The dots sample unit directions in a parallel spatial frame. The dashed circle is the initial radius. All layers share a fixed scale for this trace. Only the full map follows the actual metric. The other layers isolate one contribution along the same reference path. Ricci includes scalar curvature. The matrices T add, the shapes generally do not.</p>
 <p>Time s is affine. The displayed proper time uses the initial speed. The numerical frame drift checks orthogonality, not the error of the entire solution.</p></details>`
  const q = (s: string) => root.querySelector<HTMLElement>(s)!
  const canvas = root.querySelector('canvas')!
  const buttons = Array.from(root.querySelectorAll<HTMLButtonElement>('[data-layer]'))
  let frames: ReturnType<typeof tidalHistory> = [],
    layer = 0,
    index = 0,
    scale = 1,
    yaw = 0.46,
    pitch = 0.36
  function paint(i = index) {
    index = i
    const f = frames[i]
    if (!f) return
    const j = f.maps[layer],
      t = f.tides[layer]
    drawSphere(canvas, j, yaw, pitch, scale, colors[layer], true)
    buttons.forEach((b, k) => b.setAttribute('aria-pressed', String(k === layer)))
    const lengths = j.map((_, k) => Math.hypot(...j.map((row) => row[k])))
    q('[data-summary]').textContent =
      'τ ' +
      fmt(f.properTime) +
      '   ·   volume × ' +
      fmt(Math.abs(determinant(j))) +
      '   ·   axis lengths ' +
      lengths.map(fmt).join(' / ')
    q('[data-read]').textContent =
      'T(s)\n' +
      matrix(t) +
      '\nJ(s)\n' +
      matrix(j) +
      '\ntr T = ' +
      fmt(t[0][0] + t[1][1] + t[2][2]) +
      '   Ric(v,v) = ' +
      fmt(f.ricciVV) +
      '\nFrame drift ' +
      fmt(f.drift)
  }
  buttons.forEach(
    (b, k) =>
      (b.onclick = () => {
        layer = k
        paint()
      }),
  )
  function send(j: boolean) {
    if (!frames.length) return
    const m = (j ? frames[index].maps : frames[index].tides)[layer]
    q('[data-info]').textContent = insert(
      (j ? 'Separation' : 'Tide') +
        ' = matrix(' +
        m
          .flat()
          .map((x) => +x.toPrecision(12))
          .join(',') +
        ')',
    )
  }
  q('[data-j]').onclick = () => send(true)
  q('[data-t]').onclick = () => send(false)
  q('[data-home]').onclick = () => {
    yaw = 0.46
    pitch = 0.36
    paint()
  }
  let x = 0,
    y = 0
  canvas.onpointerdown = (e) => {
    canvas.setPointerCapture(e.pointerId)
    x = e.clientX
    y = e.clientY
  }
  canvas.onpointermove = (e) => {
    if (!canvas.hasPointerCapture(e.pointerId)) return
    yaw += (e.clientX - x) * 0.01
    pitch += (e.clientY - y) * 0.01
    x = e.clientX
    y = e.clientY
    paint()
  }
  canvas.onkeydown = (e) => {
    if (!['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) return
    e.preventDefault()
    if (e.key === 'ArrowUp' || e.key === 'ArrowDown') pitch += e.key === 'ArrowUp' ? -0.1 : 0.1
    else yaw += e.key === 'ArrowLeft' ? -0.1 : 0.1
    paint()
  }
  return {
    clear() {
      frames = []
      root.hidden = true
      q('[data-info]').textContent = ''
    },
    start(field: MetricField, v: number[], duration: number) {
      frames = tidalHistory(field, v, duration, 96)
      // Bound the spectral norm by sqrt(||J||_1 ||J||_infinity).
      const bound = (m: number[][]) =>
        Math.max(...m.map((row) => row.reduce((s, x) => s + Math.abs(x), 0)))
      scale =
        116 /
        Math.max(
          1,
          ...frames.flatMap((f) =>
            f.maps.map((m) => Math.sqrt(bound(m) * bound(m.map((_, i) => m.map((r) => r[i]))))),
          ),
        )
      layer = 0
      root.hidden = false
    },
    paint,
    report: () =>
      frames.length ? { layer: names[layer], frame: frames[index], order: names } : undefined,
  }
}
