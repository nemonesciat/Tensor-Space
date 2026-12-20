import { entry, combine, type Matrix } from './curvature.ts'
import { principal, apply, transpose, determinant } from '../algebra/spaces.ts'

// e4 timelike. For light use k=e4+e1 with screen (e2,e3).
export function tidal(m: Matrix, light: boolean) {
  const screen = light ? [1, 2] : [0, 1, 2],
    tangent = light ? [0, 3] : [3]
  return [0, 1, 2].map((i) =>
    [0, 1, 2].map((j) => {
      if (i >= screen.length || j >= screen.length) return 0
      let x = 0
      for (const a of tangent) for (const b of tangent) x += entry(m, screen[i], a, screen[j], b)
      return x
    }),
  )
}
export function propagator(T: Matrix) {
  const { frame, values } = principal(T)
  const back = transpose(frame)
  return (time: number) => {
    const factors = values.map((x) =>
      x < 0 ? Math.cosh(time * Math.sqrt(-x)) : Math.cos(time * Math.sqrt(x)),
    )
    return transpose(
      back.map((_, j) =>
        apply(
          frame,
          factors.map((v, i) => v * back[i][j]),
        ),
      ),
    )
  }
}
export function bundleView(
  host: HTMLElement,
  sum: Matrix,
  parts: Matrix[],
  prefs: { light: boolean; progress: number },
) {
  const $ = (id: string) => host.querySelector<HTMLElement>('#' + id)!
  const fmt = (x: number) => String(Math.abs(x) < 1e-10 ? 0 : +x.toPrecision(4))
  host.innerHTML = `<div class="curveflex"><h3 class="grow">Geodesic deviation</h3><select id="observer" aria-label="Geodesic tangent"><option>Light beam · e₄ + e₁</option><option>Free fall · e₄</option></select><button id="runBeam">Play</button><button id="zeroBeam">Reset</button></div>
 <p id="interpret"></p>
 <div class="mini">${['Selected sum', 'Weyl alone', 'Ricci part including scalar'].map((t, i) => '<div class="beam"><b>' + t + '</b><svg id="rays' + i + '" viewBox="0 0 320 278" role="img" aria-label="' + t + '"></svg><small id="stats' + i + '"></small></div>').join('')}</div>
 <div class="curveflex"><span id="timeLabel"></span><input id="proper" class="grow" type="range" min="0" max="1000" aria-label="Geodesic parameter"><span id="timeOut"></span></div>
 <p>J″ = −TJ, with Tᵢⱼ = R(eᵢ, u, eⱼ, u). Initially J = I and J′ = 0. Grey shows the initial size. The lower trails show one projected separation coordinate against time. Each panel solves its own equation. Only the tidal matrices add.</p>
 <p>Local Jacobi model with a fixed tidal matrix in a parallel frame. The time range adapts to curvature. After a focal point, crossing rays describe continued separation fields.</p>`
  const obs = $('observer') as HTMLSelectElement,
    slide = $('proper') as HTMLInputElement
  obs.selectedIndex = prefs.light ? 0 : 1
  slide.value = String(prefs.progress)
  let raf = 0
  function stop() {
    cancelAnimationFrame(raf)
    raf = 0
    $('runBeam').textContent = 'Play'
  }
  function setup() {
    stop()
    const light = prefs.light
    $('interpret').textContent = light
      ? 'A circular beam in the e₂–e₃ screen. Weyl supplies trace-free tidal distortion. The Ricci part acts isotropically and scalar curvature alone drops out.'
      : 'Three rings in the rest space of a freely falling observer. Ricci fixes the tidal trace. Its contribution can also distort shape. The Weyl trace is zero.'
    $('timeLabel').textContent = light ? 'Affine parameter' : 'Proper time'
    const ts = [sum, parts[0], combine((i, j) => parts[1][i][j] + parts[2][i][j])].map((m) =>
      tidal(m, light),
    )
    const max = Math.max(...ts.flatMap((t) => principal(t).values.map(Math.abs)))
    const end = max > 1e-12 ? 1.9 / Math.sqrt(max) : 2
    const panels = ts.map((t, n) => {
      const matrix = propagator(t),
        trace = t[0][0] + t[1][1] + t[2][2]
      const color = ['#61e5cd', '#c3a4ff', '#ffc174'][n]
      const project = ([x, y, z]: number[]) =>
        light ? [x, y] : [0.8 * x - 0.6 * z, 0.48 * x + 0.6 * y + 0.64 * z]
      const circles = light ? [0] : [0, 1, 2]
      const seed = (a: number, k: number) =>
        [0, 1, 2].map((i) => (i === k ? Math.cos(a) : i === (k + 1) % 3 ? Math.sin(a) : 0))
      const init = Array.from({ length: 16 }, (_, i) => seed((i * Math.PI) / 8, light ? 0 : i % 3))
      const trails = init.map((v) =>
        Array.from({ length: 61 }, (_, i) => {
          const q = project(apply(matrix((end * i) / 60), v))
          return 14 + (i * 292) / 60 + ',' + (228 - 12 * q[0])
        }).join(' '),
      )
      return (fraction: number) => {
        const a = matrix(end * fraction)
        const path = (points: string, c: string, width = 1) =>
          '<polyline fill="none" stroke="' +
          c +
          '" stroke-width="' +
          width +
          '" points="' +
          points +
          '"/>'
        const screen = (v: number[]) => {
          const [x, y] = project(apply(a, v))
          return [160 + 27 * x, 99 - 27 * y]
        }
        const nodes = init
          .map((v) => {
            const [x, y] = screen(v)
            return '<circle cx="' + x + '" cy="' + y + '" r="2.6" fill="' + color + '"/>'
          })
          .join('')
        const rings = circles
          .map((k) =>
            path(
              Array.from({ length: 81 }, (_, j) =>
                screen(seed((j * Math.PI) / 40, k)).join(','),
              ).join(' '),
              color,
              1.6,
            ),
          )
          .join('')
        const x = 14 + 292 * fraction
        $('rays' + n).innerHTML =
          '<circle cx="160" cy="99" r="27" fill="none" stroke="#8b9fb6" stroke-dasharray="3 4"/><path d="M48 99H272M160 6V192M14 228H306" stroke="#405168"/>' +
          rings +
          nodes +
          trails.map((pts) => path(pts, color + '88')).join('') +
          path(x + ',182 ' + x + ',273', '#fff', 1.4)
        $('stats' + n).textContent =
          'tr T ' +
          fmt(trace) +
          ' · ' +
          (light ? 'Area ' : 'Volume ') +
          fmt(Math.abs(determinant(a))) +
          '×'
      }
    })
    function paint() {
      const x = prefs.progress / 1000
      slide.value = String(prefs.progress)
      $('timeOut').textContent = fmt(x * end) + ' / ' + fmt(end)
      panels.forEach((p) => p(x))
    }
    slide.oninput = () => {
      stop()
      prefs.progress = +slide.value
      paint()
    }
    $('zeroBeam').onclick = () => {
      stop()
      prefs.progress = 0
      paint()
    }
    $('runBeam').onclick = () => {
      if (raf) {
        stop()
        return
      }
      if (prefs.progress >= 1000) prefs.progress = 0
      const start = performance.now() - prefs.progress * 8
      $('runBeam').textContent = 'Pause'
      function tick(t: number) {
        if (!host.isConnected || !host.offsetWidth) {
          stop()
          return
        }
        prefs.progress = Math.min(1000, Math.max(0, (t - start) / 8))
        paint()
        if (prefs.progress < 1000) raf = requestAnimationFrame(tick)
        else stop()
      }
      raf = requestAnimationFrame(tick)
    }
    paint()
  }
  obs.onchange = () => {
    prefs.light = obs.selectedIndex === 0
    setup()
  }
  setup()
}
