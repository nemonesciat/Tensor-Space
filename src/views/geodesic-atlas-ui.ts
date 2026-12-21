import { bindGeometry, registry, linkBar } from './geometry-link.ts'
import { gluingPlan, gluingSource } from '../tensorscript/fields/gluing.ts'
import { gluingExamples } from '../tensorscript/gluing-examples.ts'
import { lab } from './lab-kit.ts'
import { atlasExamples } from '../tensorscript/atlas-examples.ts'
import { atlasSource, geodesicAtlas, wrapAngle } from '../tensorscript/fields/geodesic-atlas.ts'
import { atlasPlot, tensorPlot, type Study } from './geodesic-atlas-plot.ts'

const html =
  linkBar +
  `
<div class="controls">
<select data-example aria-label="Atlas example"><option>Sphere</option><option>Flat torus</option><option>Conflict · torus</option></select>
<button data-grow>▶ Grow charts</button><button data-cut>Cut locus of A</button><button data-corner>Four paths</button>
<button data-home>Common probe</button><button data-region title="Reuse the disks with example fields on all overlaps. The probe tensor stays here.">Copy example</button><button data-undo>Undo</button>
</div>
<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,435px),1fr));gap:16px">
<section style="min-width:0">
<canvas aria-label="Chart coverage, shortest paths and interactive seam diagram"></canvas>
<label>Radius <input type="range" min="0.001" max="3.141592653589793" step="any" data-radius><span data-r></span></label>
<div class="controls"><button data-ab></button><button data-bc></button><button data-ac></button><button data-all>Glue all</button></div>
<pre data-paths></pre>
<small>Each disk is open. Amber seams need both charts at the white probe. Pink shows the cut locus of A. The map stretches coordinates to fit the panel.</small>
</section>
<section style="min-width:0">
<h3>Resolve a tensor at the probe</h3>
<div class="score" data-verdict aria-live="polite"></div>
<canvas data-columns aria-label="Drag tensor columns in A and compare their images in C"></canvas><small>Curve = image of the coordinate unit circle. Shift-drag to separate overlapping tips. Both plots share a scale.</small>
<pre data-result style="white-space:pre-wrap"></pre>
<details><summary>Transition matrices and checks</summary><pre data-checks></pre>
<p>J maps vector components from A to C at one physical point. A mixed tensor transforms by J T J⁻¹. On triple overlap the two routes should agree. Checks use absolute tolerance 10⁻⁸ at this probe.</p>
<p>Cut and glue change the available identifications. They leave the surface topology fixed. The schematic embeds the 2 × 2 maps with a fixed third axis for each transition and zero on that axis for T.</p></details>
<h3>TensorScript · radians</h3>
<textarea data-code aria-label="Atlas program" spellcheck="false" style="height:14em;width:100%;box-sizing:border-box;resize:vertical"></textarea>
<div class="controls"><button data-run class="prep">Run</button><button data-revert>Revert</button><button data-save>Save .tsr</button><button data-report>Export report</button></div>
<small data-status role="alert"></small>
</section></div>`
const fmt = (x: number) => String(+x.toPrecision(6))
const matrix = (m: number[]) =>
  '[' + m.slice(0, 2).map(fmt).join('  ') + ']  [' + m.slice(2).map(fmt).join('  ') + ']'

export function atlasSchematic(run: Study) {
  if (!run.result?.compatible) throw Error('Resolve the tensor conflict or restore a route first.')
  function block(name: string, [a, b, c, d]: number[], axis = 1) {
    return name + ' = matrix(' + [a, b, 0, c, d, 0, 0, 0, axis].join(',') + ')'
  }
  const { AB, BC, AC } = run.transitions
  return [
    block('LocalA', run.plan.tensor, 0),
    ...(AB && BC
      ? [block('SeamAB', AB), block('SeamBC', BC), 'JoinAC = compose(SeamBC,SeamAB)']
      : [block('JoinAC', AC)]),
    'ReturnCA = inverse(JoinAC)',
    'LeftAction = compose(JoinAC,LocalA)',
    ...(AB && BC && AC ? [block('DirectAC', AC), 'ClosureGap = minus(JoinAC,DirectAC)'] : []),
    'ResolvedC = compose(LeftAction,ReturnCA)',
  ].join('\n')
}
export function geodesicAtlasUI() {
  const { panel, q, open, play, stop, transfer } = lab(
    'geodesicAtlasLab',
    'Geodesic Atlas and Cut Locus Laboratory',
    html,
    1290,
  )
  const choice = q<HTMLSelectElement>('[data-example]'),
    code = q<HTMLTextAreaElement>('[data-code]'),
    slider = q<HTMLInputElement>('[data-radius]')
  let run: Study,
    dirty = false,
    playing = false
  function pause() {
    stop()
    if (playing) registry.gesture('atlas', false)
    playing = false
    q('[data-grow]').textContent = '▶ Grow charts'
  }
  function ready() {
    if (dirty)
      q('[data-status]').textContent = 'Run or revert your draft before changing the atlas.'
    return !dirty
  }
  function change(action: () => void) {
    pause()
    if (!ready()) {
      slider.value = String(run.plan.radius)
      return
    }
    action()
    try {
      registry.edit('atlas', atlasSource(run.plan), 'Atlas edit')
    } catch (e) {
      show(registry.current.atlas)
      q('[data-status]').textContent = String(e)
    }
  }
  function toggle(edge: string) {
    change(() => {
      const s = run.plan.seams
      run.plan.seams = s.includes(edge) ? s.filter((x) => x !== edge) : [...s, edge]
    })
  }
  const draw = atlasPlot(
    q<HTMLCanvasElement>('canvas'),
    (id, p) =>
      change(() => {
        if (id === 3) run.plan.probe = p
        else run.plan.centers[id] = p
      }),
    toggle,
  )
  const columns = tensorPlot(q<HTMLCanvasElement>('[data-columns]'), (i, x, y) =>
    change(() => {
      run.plan.tensor[i] = x
      run.plan.tensor[i + 2] = y
    }),
  )
  function show(source: string) {
    run = geodesicAtlas(source)
    const { plan, charts, transitions, result, closure } = run
    dirty = false
    code.value = atlasSource(plan)
    choice.selectedIndex = plan.surface === 'sphere' ? 0 : plan.target ? 2 : 1
    slider.value = String(plan.radius)
    q('[data-r]').textContent = fmt(plan.radius)
    q('[data-corner]').hidden = plan.surface === 'sphere'
    registry.draft('atlas', false)
    q('[data-status]').textContent =
      'Edit tensor in row order. Use target = auto or supply four components in C.'
    for (const key of ['AB', 'BC', 'AC']) {
      const b = q('[data-' + key.toLowerCase() + ']')
      b.textContent = (plan.seams.includes(key) ? 'Cut ' : 'Glue ') + key
      b.onclick = () => toggle(key)
    }
    q('[data-paths]').textContent = charts
      .map(
        (a, i) =>
          'ABC'[i] +
          '   r = ' +
          fmt(a.distance) +
          '   · ' +
          a.multiplicity +
          ' shortest ' +
          (a.multiplicity === '1' ? 'path' : 'paths') +
          ' · ' +
          (a.active ? 'inside' : 'outside'),
      )
      .join('\n')
    const verdict = q('[data-verdict]')
    verdict.textContent = result
      ? (result.compatible ? 'Compatible at probe' : 'Conflict at probe') + ' · ' + run.route
      : 'Disconnected · bring A and C over the probe and enable a route.'
    verdict.style.color = result?.compatible ? '#69edd1' : '#ffb775'
    q('[data-result]').textContent =
      'T in A    ' +
      matrix(plan.tensor) +
      (result
        ? '\nJ         ' +
          matrix(result.composite) +
          '\nJ T J⁻¹   ' +
          matrix(result.tensor) +
          '\nTrace     ' +
          result.trace.map(fmt).join(' → ') +
          '    det  ' +
          result.determinant.map(fmt).join(' → ')
        : '') +
      (plan.target ? '\nTarget C  ' + matrix(plan.target) : '') +
      (result && result.mismatch !== null ? '\nTarget gap  ' + fmt(result.mismatch) : '') +
      '\nRoute gap   ' +
      (closure === null ? 'needs all three seams' : fmt(closure))
    q('[data-checks]').textContent =
      Object.entries(transitions)
        .map(([key, m]) => key + '   ' + matrix(m))
        .join('\n') || 'No active transitions.'
    draw(run)
    columns(run)
  }
  q('[data-all]').onclick = () =>
    change(() => {
      run.plan.seams = ['AB', 'BC', 'AC']
    })
  function cut(corner: boolean) {
    change(() => {
      const [x, y] = run.plan.centers[0]
      run.plan.probe = [
        wrapAngle(x + Math.PI),
        run.plan.surface === 'sphere' ? -y : corner ? wrapAngle(y + Math.PI) : y,
      ]
    })
  }
  q('[data-region]').onclick = () => {
    pause()
    if (!ready()) return
    const { centers, radius, surface } = run.plan
    const source = gluingSource({
      ...gluingPlan(gluingExamples[1]),
      name: 'FromAtlas',
      centers,
      radius,
      surface,
    })
    document
      .getElementById('bench')!
      .dispatchEvent(new CustomEvent('gluing-copy', { detail: source }))
  }
  q('[data-cut]').onclick = () => cut(false)
  q('[data-corner]').onclick = () => cut(true)
  q('[data-home]').onclick = () =>
    change(() => {
      run.plan.probe = [0, 0]
    })
  slider.oninput = () =>
    change(() => {
      run.plan.radius = Number(slider.value)
    })
  q('[data-grow]').onclick = () => {
    if (playing) {
      pause()
      return
    }
    if (!ready()) return
    registry.gesture('atlas', true)
    playing = true
    q('[data-grow]').textContent = 'Pause'
    let r = 0.05
    play((dt) => {
      r = Math.min(Math.PI, r + dt * 0.45)
      run.plan.radius = r
      try {
        registry.edit('atlas', atlasSource(run.plan), 'Grow charts')
      } catch (e) {
        pause()
        show(registry.current.atlas)
        q('[data-status]').textContent = String(e)
      }
      if (r >= Math.PI) pause()
      return playing
    })
  }
  choice.onchange = () => {
    pause()
    if (ready()) {
      load(atlasExamples[choice.selectedIndex])
    } else choice.selectedIndex = -1
  }
  code.oninput = () => {
    pause()
    dirty = true
    registry.draft('atlas', true)
    q('[data-status]').textContent = 'Draft · plot and report show the last run.'
  }
  code.onkeydown = (e) => {
    if (e.ctrlKey && e.key === 'Enter') {
      e.preventDefault()
      q('[data-run]').click()
    }
  }
  function load(source: string, draft = false) {
    pause()
    try {
      registry.edit('atlas', source, 'Atlas source')
      if (dirty) show(registry.current.atlas)
    } catch (e) {
      if (draft) {
        dirty = true
        registry.draft('atlas', true)
        code.value = source
      }
      q('[data-status]').textContent = 'Last valid atlas retained. ' + String(e)
    }
  }
  q('[data-run]').onclick = () => load(code.value, true)
  q('[data-revert]').onclick = () => show(atlasSource(run.plan))
  function save(report: boolean) {
    pause()
    const a = document.createElement('a')
    a.download = run.plan.name + (report ? '.json' : '.tsr')
    a.href = URL.createObjectURL(
      new Blob(
        [
          report
            ? JSON.stringify(
                {
                  source: atlasSource(run.plan),
                  scope: 'numerical comparison at one probe',
                  ...run,
                },
                null,
                2,
              )
            : code.value,
        ],
        { type: report ? 'application/json' : 'text/plain' },
      ),
    )
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 1000)
  }
  q('[data-save]').onclick = () => save(false)
  q('[data-report]').onclick = () => save(true)
  transfer('Mixed tensor · 2D block in 3D', () => {
    pause()
    if (ready()) return atlasSchematic(run)
  })
  document.getElementById('bench')!.addEventListener('geodesic-atlas-workshop', (e) => {
    open()
    if (ready() && e instanceof CustomEvent && typeof e.detail === 'string') load(e.detail, true)
  })
  registry.subscribe((s, prev, restore) => {
    if (playing && (restore || s.action !== 'Grow charts' || s.atlasRev <= prev.atlasRev)) pause()
  })
  bindGeometry(
    'atlas',
    panel,
    (source, restore) => {
      if (restore) pause()
      show(source)
    },
    () => {
      pause()
      return ready()
    },
  )
}
