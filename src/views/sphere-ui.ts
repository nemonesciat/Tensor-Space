import { sphereFrame, sphereModels, sphereShape } from '../geometry/curvature-sphere.ts'
import type { Matrix } from '../geometry/curvature.ts'
import { drawSphere } from './sphere-draw.ts'

export const sphereSettings = () => ({
  yaw: 0.56,
  pitch: 0.36,
  axis: 0,
  rotation: 0,
  boost: 0,
  fraction: 0.61,
  order: 0 as 0 | 2 | 4,
})
const fmt = (x: number) => String(+x.toPrecision(4))
const colors = ['#66ebd3', '#c099ff', '#ffbc69']
export function spheres(
  host: HTMLElement,
  sum: Matrix,
  parts: Matrix[],
  lorentz: boolean,
  p: ReturnType<typeof sphereSettings>,
  layers: boolean[],
  select: (mask: boolean[]) => void,
) {
  const parameter = lorentz ? 'boost' : 'rotation'
  const formatAngle = () =>
    lorentz
      ? 'η = ' + fmt(p.boost) + ' · v/c = ' + fmt(Math.tanh(p.boost))
      : Math.round((p.rotation * 180) / Math.PI) + '°'
  const titles = ['Selected layers', 'Weyl only', 'Ricci including scalar']
  host.innerHTML = `<div class="sphereRow"><h3 class="grow">A sphere of neighboring geodesics</h3>
 <button data-mask="111">Full Riemann</button><button data-mask="100">Weyl</button><button data-mask="011">Ricci part</button><button data-mask="001">Scalar</button>
 <select aria-label="Separation model"><option value="0">Fixed tides · exact solution</option><option value="2">Taylor · order 2</option><option value="4">Taylor · order 4</option></select></div>
 <div class="mini">${titles.map((title, i) => '<div class="beam"><b style="color:' + colors[i] + '">' + title + '</b><canvas width="800" height="600" tabindex="0" aria-label="' + title + '. Drag or use arrow keys to orbit."></canvas><output></output><small></small><details><summary>Tidal matrix</summary><pre></pre></details></div>').join('')}</div>
 <div class="sphereRow"><button data-play>Play</button><button data-start>Start sphere</button>
 ${lorentz ? 'Proper time' : 'Distance'} <input type="range" aria-label="Geodesic parameter" min="0" max="1000" class="grow" data-time><span data-s></span>
 <button data-camera>Reset view</button></div>
 <div class="sphereRow">${lorentz ? 'Boost along' : 'Turn e₄ toward'} <select aria-label="Observer axis"><option>e₁</option><option>e₂</option><option>e₃</option></select>
 <input type="range" aria-label="Observer direction" min="-1000" max="1000" class="grow" data-angle><span data-frame></span><button data-home>Return to e₄</button></div>
 <p>Drag any sphere to orbit all three. The dashed circle marks the original radius. Dots track the tips of the three moving frame vectors. Each panel uses the same scale and parameter. Changing the frame recalculates the time range.</p>
 <details><summary>What does this sphere measure?</summary>
 <p>Start with unit separations perpendicular to u and zero relative velocity. Freeze Tᵢⱼ = R(Eᵢ,u,Eⱼ,u) in a parallel frame. The separation map solves J″ = −TJ. Its tidal trace is Ric(u,u). Weyl can stretch one direction and squeeze another even when that trace vanishes. Finite volume can still change.</p>
 <p>The left panel follows the component switches below. The other two always use the full tensor’s decomposition. Tidal matrices add, evolved shapes generally do not. The three factors are signed principal separations. A negative value means passage through a focus in the chosen model.</p>
 <p>J(s) ≈ I − s²T/2 + s⁴T²/24. The error is the Frobenius distance to the fixed-tide solution. Higher powers here assume constant tides. Curvature derivatives along a path would require a field beyond this point.</p></details>`
  const get = <T extends HTMLElement = HTMLButtonElement>(q: string) => host.querySelector<T>(q)!
  const [order, axis] = Array.from(host.querySelectorAll('select'))
  const panels = Array.from(host.querySelectorAll<HTMLElement>('.beam'))
  const time = get<HTMLInputElement>('[data-time]'),
    angle = get<HTMLInputElement>('[data-angle]'),
    play = get('[data-play]')
  const maxAngle = lorentz ? 1.5 : Math.PI
  order.value = String(p.order)
  axis.selectedIndex = p.axis
  angle.value = String((1000 * p[parameter]) / maxAngle)
  host.querySelectorAll<HTMLButtonElement>('[data-mask]').forEach((b) => {
    const mask = Array.from(b.dataset.mask!, (x) => x === '1')
    const active = mask.every((v, i) => v === layers[i])
    b.classList.toggle('on', active)
    b.setAttribute('aria-pressed', String(active))
    b.onclick = () => select(mask)
  })
  let models: ReturnType<typeof sphereModels>,
    end: number,
    raf = 0
  function paint() {
    const s = end * p.fraction
    const shapes = models.map((m) => sphereShape(m, s, p.order))
    const scale = 125 / Math.max(1.64, ...shapes.flatMap((r) => r.lengths.map(Math.abs)))
    time.value = String(p.fraction * 1000)
    get('[data-s]').textContent = fmt(s) + ' / ' + fmt(end)
    panels.forEach((panel, i) => {
      const r = shapes[i]
      drawSphere(panel.querySelector('canvas')!, r.map, p.yaw, p.pitch, scale, colors[i])
      panel.querySelector('output')!.textContent =
        'Volume × ' +
        fmt(r.volume) +
        '   ·   tr T = ' +
        fmt(models[i].values.reduce((a, b) => a + b, 0))
      panel.querySelector('small')!.textContent =
        'Factors  ' +
        r.lengths.map(fmt).join('  ·  ') +
        (p.order ? '   ‖ΔJ‖ = ' + fmt(r.error) : '')
    })
  }
  function stop() {
    cancelAnimationFrame(raf)
    raf = 0
    play.textContent = 'Play'
  }
  function update() {
    stop()
    models = sphereModels(sum, parts, sphereFrame(lorentz, p.axis, p[parameter]))
    const peak = Math.max(...models.flatMap((m) => m.values.map(Math.abs)))
    end = peak > 1e-12 ? 1.75 / Math.sqrt(peak) : 1
    get('[data-frame]').textContent = formatAngle()
    panels.forEach(
      (panel, i) =>
        (panel.querySelector('pre')!.textContent = models[i].tide
          .map((row) => row.map((x) => fmt(x).padStart(10)).join(' '))
          .join('\n')),
    )
    paint()
  }
  time.oninput = () => {
    stop()
    p.fraction = +time.value / 1000
    paint()
  }
  get('[data-start]').onclick = () => {
    stop()
    p.fraction = 0
    paint()
  }
  axis.onchange = () => {
    p.axis = axis.selectedIndex
    update()
  }
  angle.oninput = () => {
    p[parameter] = (+angle.value * maxAngle) / 1000
    update()
  }
  get('[data-home]').onclick = () => {
    angle.value = '0'
    p[parameter] = 0
    update()
  }
  order.onchange = () => {
    p.order = Number(order.value) as 0 | 2 | 4
    paint()
  }
  get('[data-camera]').onclick = () => {
    p.yaw = 0.56
    p.pitch = 0.36
    paint()
  }
  play.onclick = () => {
    if (raf) return stop()
    if (p.fraction >= 1) p.fraction = 0
    const start = performance.now() - p.fraction * 7500
    play.textContent = 'Pause'
    function tick(now: number) {
      if (!host.isConnected || !host.offsetWidth) return stop()
      p.fraction = Math.max(0, Math.min(1, (now - start) / 7500))
      paint()
      if (p.fraction === 1) stop()
      else raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
  }
  for (const canvas of host.querySelectorAll('canvas')) {
    let x = 0,
      y = 0
    canvas.onpointerdown = (e) => {
      canvas.setPointerCapture(e.pointerId)
      x = e.clientX
      y = e.clientY
    }
    canvas.onpointermove = (e) => {
      if (!canvas.hasPointerCapture(e.pointerId)) return
      p.yaw += (e.clientX - x) / 100
      p.pitch += (e.clientY - y) / 100
      x = e.clientX
      y = e.clientY
      paint()
    }
    canvas.onkeydown = (e) => {
      if (!['ArrowRight', 'ArrowLeft', 'ArrowDown', 'ArrowUp'].includes(e.key)) return
      e.preventDefault()
      e.stopPropagation()
      p.yaw += e.key === 'ArrowRight' ? 0.1 : e.key === 'ArrowLeft' ? -0.1 : 0
      p.pitch += e.key === 'ArrowDown' ? 0.1 : e.key === 'ArrowUp' ? -0.1 : 0
      paint()
    }
  }
  update()
}
