import { proofPanel, proofRoute } from './surgery-trace.ts'
import { lab } from './lab-kit.ts'
import { drawFlow } from './flow-plot.ts'
import { flow, surgery } from '../tensorscript/fields/flow.ts'
import { leanInput } from '../tensorscript/proofs/lean-input.ts'
import { compile, evaluate } from '../tensorscript/core.ts'
import { emitLean } from '../tensorscript/lean.ts'
import { studioFile, check, text } from '../project/archive.ts'

const html = `<div class="controls"><label><input data-replay type="checkbox"> Transfer 12 frames · Workbench t from −2 to 2</label><button data-proof-open>Open gluing proof ↗</button><button data-neck>Neck pinch</button><button data-round>Round S³</button>
<button data-focus>Zoom to neck</button><button data-fit>Fit</button>
<label>Zoom <input type="range" min=".55" max="10" step=".05" data-zoom></label><button data-last>Go to cutoff</button></div>
<div class="dgGrid"><div><canvas width="2040" height="1080" data-view aria-label="Meridian profile of spherical slices and radius over flow time"></canvas>
<div class="controls"><button data-go>▶ Play</button><button data-prev>←</button><input data-time aria-label="Flow frame" type="range" min="0"><button data-next>→</button><button data-cut>Cut &amp; cap</button><button data-continue hidden>Continue both →</button></div>
<small>Wheel to magnify · drag across the profile to probe · click the chart to seek. Dashed lines track a cylinder of the central radius.</small>
<p data-note role="status"></p>
${proofPanel}
<details open><summary>TensorScript · flow program</summary>
<textarea rows="3" spellcheck="false" aria-label="Flow program" data-code></textarea>
<div class="controls"><button data-run>Run</button><button data-save>Save .tsr</button><button data-csv>Export history CSV</button></div>
<small>Use depth 0 for round or 0.76–0.85 for a neck. Grids use 64, 128 or 256 intervals.</small></details>
<div data-warning role="alert"></div></div>
<div class="dgPanel"><b>01　Metric evolution</b>
<label>Neck depth <select data-depth><option>0.76</option><option>0.8</option><option>0.85</option><option value="0">Round</option></select></label>
<label>Intervals <select data-grid><option>64</option><option>128</option><option>256</option></select></label>
<pre data-metrics></pre><b>02　Section probe</b>
<label>Slice <input type="range" data-slice min="0"></label><button data-mid>Center probe</button>
<pre data-curv></pre><b>03　Topology</b><pre data-history></pre>
<small>Numerical model · schematic meridian view. A cap joins at a regular minimum. Numerical continuation stops at Δt = 0.012. No certified singularity detection.</small></div></div>
<details><summary>Workshop · Why does a neck shrink?</summary>
<p>To schematic copies the current slice (pre-cut data on the split view). For a replay, check Transfer 12 frames first. Edit FlowData rows or scrub Workbench t. Columns are radial curvature, tangential curvature and time. The interpolation approximates a fixed grid index. EulerMetric is a first-order step in the current orthonormal frame, not a new flow solve.</p><p>Press Play. Compare the narrow center with the largest slice. The radial Ricci eigenvalue can be negative while the two spherical ones are positive. Watch how axial lengths expand locally as the sphere contracts. Zoom to the neck, then compare 128 and 256 intervals at cutoff.</p>
<p>Cut at the reflection plane and close each remaining boundary with a cap matching the estimated neck curvature. Choose Continue both and select a branch to play it. Reflection checks finite samples. Reconstruct shows which geometric hypotheses are still needed. Violet shows the new caps. Undo and try Round S³. There the whole radius shrinks together and the center is a maximum, so surgery stays disabled. A ring represents a two-sphere, and horizontal distance measures arclength before the pieces are separated for display.</p></details>
<details><summary>Lean bridge · compare cylinder components</summary>
<p>At the unit product cylinder’s equator compare twice Ricci with the negative metric rate. Load literal square integer lists and closed equality claims. No Lean commands run here.</p>
<input type="file" accept=".lean" data-file><textarea rows="4" aria-label="Lean matrix declarations" data-lean>def twiceRic : List (List Int) := [[2,0,0],[0,2,0],[0,0,0]]
def minusRate : List (List Int) := [[2,0,0],[0,2,0],[0,0,0]]
example : twiceRic = minusRate := by decide</textarea>
<div class="controls"><button data-read>Import &amp; compare</button><button data-export disabled>Export Lean goal</button></div>
<pre data-report></pre><textarea aria-label="Imported TensorScript" rows="5" data-imported readonly></textarea>
<small>Run Lean separately on the exported file. This checks only the component equality. The flow and surgery remain numerical and illustrative.</small></details>`

function download(name: string, body: string) {
  const a = document.createElement('a')
  a.download = name
  a.href = URL.createObjectURL(new Blob([body], { type: 'text/plain' }))
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 3000)
}
const initial = () => ({ code: 'flow = neckpinch(0.8, 128)', at: 0, probe: 64, zoom: 1, step: -1 })
export function flowUI(openProof: () => void) {
  const { q, open, play, stop, panel, transfer } = lab(
    'flowLab',
    'Ricci Flow Laboratory · Neck pinch',
    html,
    1310,
  )
  const el = (k: string) => q<HTMLInputElement>('[data-' + k + ']')
  const canvas = q<HTMLCanvasElement>('canvas'),
    c = canvas.getContext('2d')!
  c.scale(2, 2)
  let state = initial(),
    run: ReturnType<typeof flow>,
    parent: ReturnType<typeof flow>,
    cut = false,
    playing = false
  transfer(
    'Live Ricci · Workbench t sweeps the selected branch at 128 intervals',
    () => {
      pause()
      const op = child() ? (state.step === 4 ? 'rightLab' : 'leftLab') : 'flowLab'
      return 'LiveRicci = ' + op + '(' + parent.depth + ',t,' + state.probe / (2 * run.mid) + ')'
    },
    true,
  )
  const route = proofRoute(el('proof'), select, download)
  const child = () => state.step >= 3 && state.step <= 5
  el('proof-open').onclick = () => {
    pause()
    openProof()
  }
  transfer('Ricci at probe · frame or sampled replay · edit Kr, Kt and Delta', () => {
    pause()
    const f = run.frames[state.at],
      i = state.probe
    const kr = f.radial[i],
      kt = f.tangent[i]
    const history = Array.from({ length: 12 }, (_, j) => run.frames[Math.round((last() * j) / 11)])
    const cells = history.flatMap((q, j) =>
      [q.radial[i], q.tangent[i], q.time].map((v, k) => j + 1 + ',' + (k + 1) + '=' + v),
    )
    const replay = el('replay').checked
    const inputs = replay
      ? [
          'FlowData = sheet(i:12,j:3; 0; ' + cells.join('; ') + ')',
          'Row = scalar(1+11*(t+2)/4)',
          'FlowTime = curveSample(FlowData,Row,3)',
          'Kr = curveSample(FlowData,Row,1)',
          'Kt = curveSample(FlowData,Row,2)',
        ]
      : ['Kr = scalar(' + kr + ')', 'Kt = scalar(' + kt + ')']
    return [
      ...inputs,
      'Axial = scalarPlus(Kr,Kr)',
      'Angular = scalarPlus(Kr,Kt)',
      'Ricci = stretch(Axial,Angular,Angular)',
      'Curvature = trace(Ricci)',
      'Delta = scalar(' +
        0.01 /
          Math.max(
            1,
            ...(replay ? history : [f]).flatMap((q) => [
              Math.abs(q.radial[i]),
              Math.abs(q.tangent[i]),
            ]),
          ) +
        ')',
      'Rate = iterate(Ricci,-2,1)',
      'Step = iterate(Rate,Delta,1)',
      'FrameMetric = stretch(1,1,1)',
      'EulerMetric = plus(FrameMetric,Step)',
    ].join('\n')
  })
  const last = () => run.frames.length - 1
  const program = () =>
    'flow = neckpinch(' +
    run.depth +
    ', ' +
    run.mid * 2 +
    ')' +
    (cut ? '\ncaps = surgery(flow)' : '')
  function pause() {
    stop()
    playing = false
    el('go').textContent = '▶ Play'
  }
  function render() {
    const { at, probe: i, zoom } = state,
      { frames, mid, depth } = run,
      f = frames[at],
      r = f.r[mid]
    const k = f.radial[i],
      l = f.tangent[i],
      fmt = (n: number) => +n.toFixed(5)
    drawFlow(
      c,
      frames,
      at,
      i,
      zoom,
      cut ? surgery(f) : undefined,
      child() ? (state.step !== 4 ? 'LEFT' : 'RIGHT') : '',
      state.step === 5 ? parent.branches![1].at(-1) : undefined,
    )
    el('continue').hidden = !cut || state.step >= 0
    el('last').textContent = child() ? 'End of branch' : 'Go to cutoff'
    el('cut').hidden = state.step >= 0 && state.step !== 2
    el('go').disabled = state.step === 2 || state.step >= 5
    el('time').disabled = el('go').disabled
    el('prev').disabled = el('next').disabled = el('last').disabled = el('go').disabled
    el('time').value = String(at)
    el('slice').value = String(i)
    el('zoom').value = String(zoom)
    el('metrics').textContent = [
      (child() ? 'Δt     ' : 't      ') + fmt(f.time),
      'Center ' + fmt(r),
      'Peak   ' + fmt(Math.max(...f.r)),
      'Length ' + fmt(2 * f.s.at(-1)!),
      child()
        ? 'Branch grid  ' + mid * 2
        : depth
          ? 'Center / initial  ' + ((100 * r) / (1 - depth)).toFixed(1) + '%'
          : 'r² − (1−4t)  ' + fmt(r * r - 1 + 4 * f.time),
    ].join('\n')
    el('curv').textContent = [
      cut ? 'Before cut' : 'Slice ' + i,
      's = ' + fmt(f.s[i]) + '   r = ' + fmt(f.r[i]),
      'K radial    ' + fmt(k),
      'K tangent   ' + fmt(l),
      'Ric axial   ' + fmt(2 * k),
      'Ric sphere  ' + fmt(k + l) + ' × 2',
      'Scalar R    ' + fmt(4 * k + 2 * l),
    ].join('\n')
    el('history').textContent = child()
      ? state.step !== 4
        ? 'S³ → left S³'
        : 'S³ → right S³'
      : cut
        ? 'S³ ──┬── S³  left cap\n     └── S³  right cap'
        : 'S³   •   one component'
    el('focus').disabled = child() || cut || !depth
    el('cut').disabled = !depth || at !== last()
    el('cut').textContent = cut ? 'Undo surgery' : 'Cut & cap'
    el('note').textContent =
      state.step === 5
        ? 'Gold dots show the reflected right profile at the final time. The probe reads the left component.'
        : child()
          ? (state.step !== 4 ? 'Left' : 'Right') +
            ' component · Δt = ' +
            fmt(f.time) +
            ' · select either branch to replay from its cap.'
          : state.step === 6
            ? 'Original parent before splitting · reconstruction is conditional.'
            : cut
              ? 'Two capped components. Undo surgery or rewind to inspect the original metric.'
              : at === last()
                ? depth
                  ? 'Resolution cutoff reached at 24% or less of the initial neck radius. Inspect the neck or cut now.'
                  : 'Round control reached cutoff. There is no central neck.'
                : 'Frame ' +
                  (at + 1) +
                  ' / ' +
                  frames.length +
                  ' · Playback slows as the radius falls. Cut becomes available at the neck cutoff.'
  }
  function load(s: ReturnType<typeof initial>, data = flow(s.code)) {
    pause()
    state = s
    parent = run = data
    cut = !!data.caps
    if (cut && !data.branches) state.at = last()
    const depthMenu = q<HTMLSelectElement>('[data-depth]')
    if (!Array.from(depthMenu.options).some((o) => o.value === String(run.depth)))
      depthMenu.add(new Option(String(run.depth), String(run.depth)))
    depthMenu.value = String(run.depth)
    el('grid').value = String(run.mid * 2)
    el('slice').max = String(run.mid * 2)
    el('time').max = String(last())
    el('warning').textContent = ''
    el('code').value = state.code =
      program() + (data.branches ? '\nbranches = continueFlow(caps)' : '')
    if (data.branches) {
      select(s.step < 0 ? 3 : s.step, s.step >= 0)
      return
    }
    state.step = -1
    route(data, 0)
    render()
  }
  function select(step: number, restore = false) {
    pause()
    state.step = step
    cut = step === 2
    const frames = child() ? parent.branches![step === 4 ? 1 : 0] : parent.frames
    run = { ...parent, frames, mid: (frames[0].r.length - 1) / 2 }
    if (!restore) {
      state.at = step === 1 || step === 2 || step === 5 ? last() : 0
      state.probe = run.mid
      state.zoom = child() ? 1.5 : 1
    }
    el('slice').max = String(run.mid * 2)
    el('time').max = String(last())
    route(parent, step)
    render()
  }
  el('continue').onclick = () => start(program() + '\nbranches = continueFlow(caps)')
  function start(code: string) {
    try {
      const data = flow(code)
      load({ ...initial(), code, probe: data.mid, zoom: data.depth ? 1 : 0.55 }, data)
    } catch (e) {
      pause()
      el('warning').textContent = String(e)
    }
  }
  function seek(n: number) {
    if (state.step === 2 || state.step >= 5) return
    if (cut) {
      cut = false
      state.code = program()
      el('code').value = state.code
    }
    state.at = Math.max(0, Math.min(last(), n))
    render()
  }
  function zoom(n: number) {
    state.zoom = Math.max(0.55, Math.min(10, n))
    render()
  }
  el('zoom').oninput = () => zoom(+el('zoom').value)
  el('focus').onclick = () => {
    state.probe = run.mid
    zoom(0.43 / run.frames[state.at].r[run.mid])
  }
  el('fit').onclick = () => zoom(run.depth ? 1 : 0.55)
  canvas.onwheel = (e) => {
    e.preventDefault()
    zoom(state.zoom * Math.exp(-e.deltaY * 0.001))
  }
  function pick(e: PointerEvent) {
    const rect = canvas.getBoundingClientRect(),
      x = ((e.clientX - rect.left) * 1020) / rect.width
    if (((e.clientY - rect.top) * 540) / rect.height >= 392) {
      pause()
      const t = ((x - 42) / 936) * run.frames[last()].time
      const n = run.frames.findIndex((f) => f.time >= t)
      seek(n < 0 ? last() : n)
    } else if (!cut) {
      const f = run.frames[state.at]
      state.probe = Math.max(
        0,
        Math.min(
          2 * run.mid,
          Math.round(run.mid * (1 + (x - 510) / (265 * state.zoom * f.s.at(-1)!))),
        ),
      )
      render()
    }
  }
  canvas.onpointerdown = pick
  canvas.onpointermove = (e) => {
    if (e.buttons === 1) pick(e)
  }
  el('slice').oninput = () => {
    state.probe = +el('slice').value
    render()
  }
  el('mid').onclick = () => {
    state.probe = run.mid
    render()
  }
  el('time').oninput = () => {
    pause()
    seek(+el('time').value)
  }
  el('last').onclick = () => {
    pause()
    seek(last())
  }
  for (const [key, step] of [
    ['prev', -1],
    ['next', 1],
  ] as const)
    el(key).onclick = () => {
      pause()
      seek(state.at + step)
    }
  el('cut').onclick = () => {
    pause()
    if (state.step === 2) {
      load({ ...initial(), at: last(), probe: parent.mid, code: program().split('\n')[0] })
      return
    }
    cut = !cut
    state.code = program()
    el('code').value = state.code
    zoom(1)
  }
  el('go').onclick = () => {
    if (playing) {
      pause()
      return
    }
    if (state.at === last()) seek(0)
    let position = state.at
    playing = true
    el('go').textContent = 'Ⅱ Pause'
    play((dt) => {
      position += (dt * last()) / 12
      const at = Math.floor(position)
      if (at !== state.at) seek(at)
      if (at >= last()) {
        pause()
        return false
      }
      return true
    })
  }
  const preset = () =>
    start('flow = neckpinch(' + el('depth').value + ', ' + el('grid').value + ')')
  el('depth').onchange = el('grid').onchange = preset
  el('neck').onclick = () => start(initial().code)
  el('round').onclick = () => {
    el('depth').value = '0'
    preset()
  }
  el('run').onclick = () => start(el('code').value)
  el('save').onclick = () => download('neck.tsr', el('code').value)
  el('csv').onclick = () =>
    download(
      'flow.csv',
      [
        'time,center,peak,centralScalar',
        ...run.frames.map((f) =>
          [
            f.time,
            f.r[run.mid],
            Math.max(...f.r),
            4 * f.radial[run.mid] + 2 * f.tangent[run.mid],
          ].join(','),
        ),
      ].join('\n'),
    )
  function clear() {
    el('export').disabled = true
    el('report').textContent = ''
    el('imported').value = ''
  }
  el('lean').oninput = clear
  el('file').onchange = async () => {
    clear()
    const file = el('file').files?.[0]
    if (!file) return
    try {
      if (file.size > 131072) throw Error('Use files under 128 KiB.')
      el('lean').value = await file.text()
      el('read').click()
    } catch (e) {
      el('report').textContent = String(e)
    }
  }
  el('read').onclick = () => {
    clear()
    try {
      const src = leanInput(text(el('lean').value, 131072)),
        p = compile(src),
        a = evaluate(p)
      el('imported').value = src
      el('report').textContent = !a.checks.length
        ? 'Data only · no assertions'
        : a.checks.includes(false)
          ? 'Equality failed'
          : 'Components agree · Lean verification pending'
      el('export').disabled = !a.checks.length || a.checks.includes(false)
    } catch (e) {
      el('report').textContent = String(e)
    }
  }
  el('export').onclick = () => {
    try {
      download('Cylinder.lean', emitLean(compile(el('imported').value)))
    } catch (e) {
      el('report').textContent = String(e)
    }
  }
  studioFile.register(
    'ricciFlow',
    () => ({ ...state }),
    (s) => {
      const d = flow(text(s.code, 512))
      const step = s.step ?? -1
      check(
        Number.isInteger(step) && (d.branches ? step >= 0 && step <= 6 : step === -1),
        'Invalid trace node',
      )
      const frames = step >= 3 && step <= 5 ? d.branches![step === 4 ? 1 : 0] : d.frames
      check(
        Number.isInteger(s.at) &&
          s.at >= 0 &&
          s.at < frames.length &&
          ((step !== 2 && step !== 5) || s.at === frames.length - 1) &&
          Number.isInteger(s.probe) &&
          s.probe >= 0 &&
          s.probe < frames[0].r.length &&
          Number.isFinite(s.zoom) &&
          s.zoom >= 0.55 &&
          s.zoom <= 10,
        'Invalid flow view',
      )
      return () => load({ ...s, step }, d)
    },
    initial,
  )
  new MutationObserver(() => {
    if (panel.hidden) pause()
    else if (!run) load(initial())
  }).observe(panel, { attributes: true, attributeFilter: ['hidden'] })
  document.getElementById('bench')!.addEventListener('surgery-workshop', () => {
    open()
    start(initial().code + '\ncaps = surgery(flow)\nbranches = continueFlow(caps)')
  })
  document.getElementById('bench')!.addEventListener('flow-workshop', () => {
    open()
    load(initial())
  })
}
