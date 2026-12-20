import { camera } from './sculptor-plot.ts'
import { surfaceSample } from '../tensorscript/fields/sculpt.ts'
import type { Sculpt } from '../geometry/sculptor.ts'
import { studioFile } from '../project/archive.ts'
import type { UV } from '../tensorscript/fields/paths.ts'
export const comparison = `<details data-compare><summary>Place a Workbench map in other geometries</summary>
<div class="controls"><button data-readmap>Use selected 3×3 map</button><label>Input radius <input data-distance type="range" min=".05" max="1.5" step=".05" value=".65"></label></div>
<small data-mapnote></small>
<canvas width="1040" height="282" data-maps aria-label="Input circle and transformed image under four geometric conventions"></canvas>
<small>Gold input · cyan image. Left uses the orthonormal tangent frame at the probe, projecting the ambient output back into that plane. Sphere and hyperbolic disk start at the pole and center with the xy block, then use exponential maps and conformal displays. At right, the selected map defines a flat metric on xy by g(v,v) = |v|² + |Av|². The input is a metric circle and the output uses the xy block. Each panel fits its own extent. The 3D overlay shows the tangent comparison at a common fitted scale. Close this section to hide it.</small></details>`
const dot = (x: number[], y: number[]) => x.reduce((a, v, i) => a + v * y[i], 0)
function valid(A: number[]) {
  if (
    !Array.isArray(A) ||
    A.length !== 9 ||
    A.some((x) => !Number.isFinite(x) || Math.abs(x) > 1e5)
  )
    throw Error('Select a finite 3×3 map with components within ±100000.')
}
export function curves(s: Sculpt, A: number[], radius: number) {
  valid(A)
  const { p, q, w } = surfaceSample(s.h, s.uv),
    e = Math.hypot(1, p)
  const frame = [
    [1 / e, 0, p / e],
    [(-p * q) / (e * w), e / w, q / (e * w)],
  ]
  function apply(x: number[]) {
    return [0, 3, 6].map((i) => dot(A.slice(i, i + 3), x))
  }
  const tangent = frame.map((x) => frame.map((y) => dot(x, apply(y))))
  const a = apply([1, 0, 0]),
    b = apply([0, 1, 0]),
    l = Math.sqrt(1 + dot(a, a)),
    r = dot(a, b) / l,
    t = Math.sqrt(1 + dot(b, b) - r * r)
  const xy = [
    [A[0], A[1]],
    [A[3], A[4]],
  ]
  const panels = [
    'Probe tangent',
    'Sphere · K = 1',
    'Hyperbolic · K = −1',
    'Map metric · K = 0',
  ].map((label, index) => {
    function image([x, y]: UV): UV | null {
      const d = Math.hypot(x, y)
      if (!d || index === 0 || index === 3) return [x, y]
      if (index === 1 && d >= Math.PI) return null
      const scale = (2 * (index === 1 ? Math.tan(d / 2) : Math.tanh(d / 2))) / d
      return [x * scale, y * scale]
    }
    const input: (UV | null)[] = [],
      output: (UV | null)[] = []
    for (let i = 0; i <= 192; i++) {
      const angle = (i * Math.PI) / 96,
        x = radius * Math.cos(angle),
        y = radius * Math.sin(angle)
      const v: UV = index === 3 ? [(x - (r * y) / t) / l, y / t] : [x, y]
      input.push(image(v))
      output.push(image((index === 0 ? tangent : xy).map((row) => dot(row, v)) as UV))
    }
    return { label, input, output }
  })
  return { panels, tangent, frame }
}
export function drawComparison(
  root: HTMLElement,
  selected: () => number[] | undefined,
  state: () => Sculpt,
) {
  const panel = root.querySelector<HTMLDetailsElement>('[data-compare]')!,
    canvas = panel.querySelector('canvas')!,
    note = panel.querySelector('small')!,
    slider = panel.querySelector('input')!
  let A = [1, 0.55, 0, 0, 1, 0, 0.5, 0, 1]
  function refresh() {
    if (!panel.open) return
    const { panels, tangent } = curves(state(), A, +slider.value)
    const c = canvas.getContext('2d')!
    c.clearRect(0, 0, 1040, 282)
    c.font = '15px monospace'
    c.textAlign = 'center'
    note.textContent =
      'Snapshot [' +
      A.map((x) => +x.toPrecision(4)).join(', ') +
      '] · radius ' +
      slider.value +
      ' · tangent block [' +
      tangent
        .flat()
        .map((x) => +x.toPrecision(4))
        .join(', ') +
      ']'
    panels.forEach(({ label, input, output }, i) => {
      const x = 130 + i * 260,
        y = 146
      const max = Math.max(...input.concat(output).map((v) => (v ? Math.hypot(...v) : 0)))
      const k = 103 / max
      c.fillStyle = '#d0e7ff'
      c.fillText(label, x, 22)
      c.strokeStyle = '#365068'
      c.beginPath()
      c.moveTo(x - 115, y)
      c.lineTo(x + 115, y)
      c.moveTo(x, y - 108)
      c.lineTo(x, y + 108)
      c.stroke()
      for (const points of [input, output]) {
        c.strokeStyle = points === input ? '#ffcd78' : '#63f7eb'
        c.lineWidth = points === input ? 4 : 2
        c.beginPath()
        let start = true
        for (const v of points) {
          if (!v) {
            start = true
            continue
          }
          if (start) c.moveTo(x + k * v[0], y - k * v[1])
          else c.lineTo(x + k * v[0], y - k * v[1])
          start = false
        }
        c.stroke()
      }
      c.fillText(
        output.includes(null) ? 'Omitted radii ≥ π' : 'extent ' + max.toPrecision(3),
        x,
        273,
      )
    })
  }

  function overlay(canvas: HTMLCanvasElement) {
    if (!panel.open) return
    const s = state(),
      { frame, panels } = curves(s, A, +slider.value),
      m = surfaceSample(s.h, s.uv),
      project = camera(s),
      c = canvas.getContext('2d')!
    const { input, output } = panels[0]
    const scale = 0.28 / Math.max(...input.concat(output).map((v) => (v ? Math.hypot(...v) : 0)))
    for (const points of [input, output]) {
      c.beginPath()
      points.forEach((v, i) => {
        if (!v) return
        const d = frame[0].map((x, k) => scale * (x * v[0] + frame[1][k] * v[1]))
        const p = project(s.uv[0] + d[0], s.uv[1] + d[1], m.z + d[2])
        if (i) c.lineTo(p.x, p.y)
        else c.moveTo(p.x, p.y)
      })
      c.strokeStyle = points === input ? '#ffcd78' : '#63f7eb'
      c.lineWidth = points === input ? 4 : 2
      c.stroke()
    }
  }
  function show(value: number[]) {
    valid(value)
    A = value.slice()
    panel.open = true
    refresh()
  }
  panel.querySelector('button')!.onclick = () => {
    try {
      show(selected() ?? [])
    } catch (e) {
      note.textContent = (e as Error).message
    }
  }
  slider.oninput = refresh
  panel.ontoggle = refresh
  const fallback = () => ({ map: [1, 0.55, 0, 0, 1, 0, 0.5, 0, 1], radius: 0.65 })
  studioFile.register(
    'surfaceMap',
    () => ({ map: A.slice(), radius: +slider.value }),
    (v) => {
      valid(v.map)
      if (!Number.isFinite(v.radius) || v.radius < 0.05 || v.radius > 1.5)
        throw Error('Invalid radius.')
      return () => {
        A = v.map.slice()
        slider.value = String(v.radius)
        refresh()
      }
    },
    fallback,
  )
  return { refresh, show, overlay, panel }
}
