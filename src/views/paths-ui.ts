import { measurementCSV } from '../geometry/paths.ts'
import { lab, type Insert } from './lab-kit.ts'
import { inlineEditor, literalEdits } from './inline-code.ts'
import { studioFile } from '../project/archive.ts'
import {
  at,
  closed,
  initialPath,
  polyline,
  studyPath,
  surfaces,
  type PathState,
  type UV,
} from '../geometry/paths.ts'
import { pick, project, drawPath } from './paths-plot.ts'

const html = `<div class="controls">
<select data-model aria-label="Surface">${surfaces.map((m) => '<option>' + m + '</option>').join('')}</select>
<button data-arc>Arch</button><button data-square>Square loop</button><button data-flat>Flatten</button>
<button data-inline>Edit here</button><button data-open>Open TensorScript</button><button data-insert>Insert schematic</button><button data-download>Save .tsr</button></div>
<div class="seamGrid"><div>
<div class="controls"><select data-tool aria-label="Path tool"><option>Edit handles</option><option>Draw freehand</option><option>Extend</option></select>
<button data-undo>Undo</button><button data-close>Close loop</button><button data-reverse>Reverse</button><button data-pin>Pin route</button><button data-mirror>Mirror v</button></div>
<canvas width="1520" height="1080" aria-label="Path and transported tensor on a surface"></canvas>
<div class="controls"><button data-go>▶ Travel</button><button data-start>Start</button><input type="range" min="0" max="1000" aria-label="Position" data-time><button data-end>End</button></div>
<small>Drag gold anchors or blue handles. Draw replaces the route. Extend adds a straight segment. White arrows carry the coordinate basis. Arrow lengths are capped for display.</small>
<pre data-now></pre><div role="alert" data-warning></div></div>
<div class="seamSide"><b>01　Carry along the path</b>
<label>Steps per segment <select data-steps><option>8</option><option>16</option><option>32</option><option>64</option></select></label>
<label>Vector x <input data-x></label><label>Covector α <input data-a></label><label>Mixed T <input data-tensor></label>
<button data-apply>Apply components</button>
<b>02　Compare arrivals</b><pre data-return></pre>
<b>03　Measure curvature</b><pre data-result></pre><div class="controls" data-scales></div><button data-csv>Save measurements · CSV</button>
<small>Choose a scale to load that loop. K ≈ signed turn / signed area in the starting tangent plane. Use small simple loops. Large turns wrap at π and opposite lobes can cancel.</small></div></div>
<details open><summary>Workshop · Does the route matter?</summary>
<p>On the sphere choose Arch, Pin route, then Mirror v and End. Compare the purple arrival with cyan. Switch to Plane and try again. Both paths use the same starting components.</p>
<p>Choose Square loop. The green copies shrink toward the starting point. Compare K with the metric, reverse the path, then try Saddle. Double the step count to check numerical drift. Each study stays within one coordinate patch.</p></details>`
const fmt = (x: number) => String(+x.toPrecision(6))
const list = (v: number[]) => v.map(fmt).join('  ')
export function pathsUI(insert: Insert, openGeometry: (raw: string) => void) {
  const { q, root, open, play, stop } = lab(
    'pathsLab',
    'Path Laboratory · Transport and curvature',
    html,
    1180,
  )
  const canvas = q<HTMLCanvasElement>('canvas'),
    model = q<HTMLSelectElement>('[data-model]'),
    tool = q<HTMLSelectElement>('[data-tool]')
  const el = (key: string) => q<HTMLInputElement>('[data-' + key + ']')
  let s = initialPath(),
    study = studyPath(s),
    running = false
  const history: PathState[] = []
  function pause() {
    running = false
    stop()
    el('go').textContent = '▶ Travel'
  }
  function paint() {
    drawPath(canvas, s, study)
    el('time').value = String(Math.round(s.phase * 1000))
    const { point, x, a, T } = at(study, s.phase)
    el('now').textContent =
      '(u,v)  ' +
      list(point) +
      '   x  ' +
      list(x) +
      '   α  ' +
      list(a) +
      '\nT  [' +
      list(T.slice(0, 2)) +
      ']  [' +
      list(T.slice(2)) +
      ']   α(x) ' +
      fmt(x[0] * a[0] + x[1] * a[1]) +
      '   tr T ' +
      fmt(T[0] + T[3])
  }
  function update(next: PathState, remember = true) {
    pause()
    const result = studyPath(next)
    if (remember) {
      history.push(structuredClone(s))
      if (history.length > 40) history.shift()
    }
    s = next
    study = result
    model.selectedIndex = s.model
    el('steps').value = String(s.steps)
    el('flat').textContent = s.flat ? 'Surface' : 'Flatten'
    el('pin').textContent = s.pin.length ? 'Clear pin' : 'Pin route'
    el('x').value = s.x.join(', ')
    el('a').value = s.a.join(', ')
    el('tensor').value = s.T.join(', ')
    el('undo').disabled = !history.length
    el('close').disabled = closed(s.points)
    el('warning').textContent = study.warning
    el('return').textContent =
      'x₁   ' +
      list(study.get('y').data) +
      '\n' +
      (study.compare
        ? 'Pin  ' + list(study.get('other').data)
        : s.pin.length
          ? 'Match both endpoints to compare.'
          : 'Pin the arch and mirror it.') +
      '\nMetric drift  ' +
      fmt(study.run.drift)
    el('csv').disabled = !study.rows.length
    el('result').textContent =
      'Metric K  ' +
      fmt(study.direct) +
      '\n' +
      (study.rows.length
        ? 'Scale   θ (rad)    Area       K\n' +
          study.rows
            .map(
              (r, i) =>
                '1/' +
                2 ** i +
                '   ' +
                [r.angle, r.tangentArea, r.estimate]
                  .map((n) =>
                    (n !== 0 && Math.abs(n) < 0.00001 ? n.toExponential(2) : n.toFixed(5)).padStart(
                      10,
                    ),
                  )
                  .join(' '),
            )
            .join('\n')
        : 'Close a loop to measure K.')
    el('scales').replaceChildren(
      ...study.rows.slice(1).map((r) => {
        const b = document.createElement('button')
        b.textContent = '× ' + r.factor
        b.onclick = () => change({ points: r.points, phase: 0 })
        return b
      }),
    )
    paint()
  }
  function change(patch: Partial<PathState>) {
    try {
      update({ ...s, ...patch })
    } catch (e) {
      paint()
      el('warning').textContent = (e as Error).message
    }
  }
  function seek(t: number) {
    s.phase = t
    paint()
  }
  el('go').onclick = () => {
    if (running) return pause()
    if (s.phase === 1) s.phase = 0
    running = true
    el('go').textContent = 'Pause'
    play((dt) => {
      seek(Math.min(1, s.phase + dt / 6))
      if (s.phase === 1) pause()
      return running
    })
  }
  el('time').oninput = () => {
    pause()
    seek(+el('time').value / 1000)
  }
  el('start').onclick = () => {
    pause()
    seek(0)
  }
  el('end').onclick = () => {
    pause()
    seek(1)
  }
  el('undo').onclick = () => {
    if (history.length) update(history.pop()!, false)
  }
  model.onchange = () => change({ model: model.selectedIndex })
  el('steps').onchange = () => change({ steps: +el('steps').value })
  el('arc').onclick = () => change({ points: initialPath().points, phase: 0, pin: [] })
  el('square').onclick = () => change({ points: initialPath(true).points, phase: 0, pin: [] })
  el('flat').onclick = () => change({ flat: !s.flat })
  el('pin').onclick = () => change({ pin: s.pin.length ? [] : structuredClone(s.points) })
  el('mirror').onclick = () => change({ points: s.points.map(([u, v]) => [u, -v]), phase: 0 })
  el('reverse').onclick = () => change({ points: [...s.points].reverse(), phase: 0 })
  el('close').onclick = () =>
    change({
      points: s.points.concat(polyline([s.points.at(-1)!, s.points[0]]).slice(1)),
      phase: 0,
    })
  const read = (key: string) =>
    el(key)
      .value.split(',')
      .map((v) => (v.trim() ? Number(v) : NaN))
  el('apply').onclick = () => change({ x: read('x'), a: read('a'), T: read('tensor') })
  function mouse(e: PointerEvent): UV {
    const r = canvas.getBoundingClientRect()
    return [((e.clientX - r.left) * 760) / r.width, ((e.clientY - r.top) * 540) / r.height]
  }
  let drag = -1,
    stroke: UV[] = [],
    draft: UV[] | undefined
  canvas.onpointerdown = (e) => {
    if (!e.isPrimary || e.button !== 0) return
    pause()
    const pos = mouse(e),
      p = pick(s, pos)
    if (tool.selectedIndex === 2) {
      change({ points: s.points.concat(polyline([s.points.at(-1)!, p]).slice(1)), phase: 0 })
      return
    }
    if (tool.selectedIndex === 1) {
      stroke = [p]
      drag = -1
    } else {
      let best = 20
      drag = -1
      s.points.forEach((v, i) => {
        const [x, y] = project(s, v),
          d = Math.hypot(pos[0] - x, pos[1] - y)
        if (d < best) {
          best = d
          drag = i
        }
      })
      if (drag < 0) return
    }
    canvas.setPointerCapture(e.pointerId)
  }
  canvas.onpointermove = (e) => {
    if (!canvas.hasPointerCapture(e.pointerId)) return
    const p = pick(s, mouse(e))
    if (drag >= 0) {
      draft = s.points.slice()
      draft[drag] = p
      if (closed(s.points) && (drag === 0 || drag === draft.length - 1))
        draft[0] = draft[draft.length - 1] = p
    } else {
      const last = stroke.at(-1)!
      if (Math.hypot(last[0] - p[0], last[1] - p[1]) < 0.015) return
      stroke.push(p)
      const n = Math.min(15, stroke.length - 1)
      draft = polyline(
        Array.from({ length: n + 1 }, (_, i) => stroke[Math.round((i * (stroke.length - 1)) / n)]),
      )
    }
    drawPath(canvas, s, study, draft)
  }
  canvas.onpointerup = (e) => {
    if (!canvas.hasPointerCapture(e.pointerId)) return
    canvas.releasePointerCapture(e.pointerId)
    if (draft) change({ points: draft, phase: 0 })
    draft = undefined
  }
  canvas.onlostpointercapture = () => {
    draft = undefined
    paint()
  }
  el('open').onclick = () => {
    pause()
    openGeometry(study.source)
  }
  el('insert').onclick = () => {
    pause()
    try {
      q('[role=status]').textContent = insert(study.schematic)
    } catch (e) {
      el('warning').textContent = (e as Error).message
    }
  }
  el('download').onclick = () => save('path.tsr', study.source)
  el('csv').onclick = () => save('curvature.csv', measurementCSV(s, study))
  function save(name: string, content: string) {
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([content], { type: 'text/plain' }))
    a.download = name
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 4000)
  }
  inlineEditor(
    root,
    'paths',
    () => study.source,
    pause,
    (code) => {
      const [x, a, T] = literalEdits(code, study.source, ['x', 'a', 'T'])
      update({ ...s, x, a, T })
    },
  )
  function restore(next: PathState) {
    history.length = 0
    tool.selectedIndex = 0
    update(structuredClone(next), false)
  }
  studioFile.register(
    'paths',
    () => structuredClone(s),
    (raw) => {
      studyPath(raw)
      return () => restore(raw)
    },
    () => initialPath(),
  )
  document.getElementById('bench')!.addEventListener('paths-workshop', (e) => {
    restore(initialPath((e as CustomEvent).detail === 1))
    open()
  })
  restore(s)
}
