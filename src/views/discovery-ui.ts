import { lab } from './lab-kit.ts'
import { dockPanel } from './toolboxes.ts'
import { runProgram } from '../schematic/schematic.ts'
import {
  discover,
  rankExample,
  checkScan,
  parameterSource,
  refineScan,
  scanCsv,
  type Sample,
  type Scan,
} from '../tensorscript/discovery.ts'
import { fmtScan, measures, readingText, scanPlot, type Measure } from './discovery-plot.ts'

const html = `<div class="controls"><button data-use>Use Workbench</button><button data-example>Rank & symmetry example</button><strong data-origin></strong><button data-open>Open scan</button><input data-file hidden type="file" accept=".json"><button data-save>Save scan</button><button data-csv>Export CSV</button></div>
<div class="controls"><label>Sweep <select data-parameter></select></label><label>Observe <select data-target></select></label><label>From <input type="number" step="any" data-start></label><label>To <input type="number" step="any" data-end></label><label>Samples <input type="number" min="3" max="501" data-count></label><label>Tolerance <input type="number" step="any" data-tolerance></label><button class="prep" data-scan>Run sweep</button><button hidden data-cancel>Stop</button></div>
<output data-status aria-live="polite"></output>
<div data-result hidden>
<div class="controls"><select data-measure aria-label="Displayed measurement"></select><small>Gold · transition　 Red · invalid　 White · selected sample</small></div>
<div data-plot></div>
<div class="controls"><button data-prev aria-label="Previous sample">‹</button><input data-index aria-label="Selected sample" type="range" min="0" step="1"><button data-next aria-label="Next sample">›</button><strong data-number></strong></div>
<div class="discoveryGrid"><section><strong>Selected sample</strong><div class="sampleParts"><pre data-reading></pre><div data-cells></div></div><button data-apply>Apply sample</button></section>
<section><strong>Transitions and gaps</strong><div data-events></div></section></div>
<div class="controls"><button data-focus>Refine around sample</button><button data-bracket>Refine previous interval</button><button data-back>Previous range</button></div>
<details><summary>Source at this sample</summary><pre data-source></pre></details>
</div>
<details><summary>How to interpret a sweep</summary><p>Run sweeps over t or a literal input. Other inputs stay fixed. Recurrent graphs use 25 discrete ticks. Matrix rank uses complete pivoting after scaling by the larger of one and the largest absolute entry. Symmetry defect is the largest scaled entry of A − Aᵀ. Orthogonality tests AᵀA against I. These tests use the displayed coordinates.</p><p>Transitions compare neighboring valid samples. Narrow the range to investigate missed roots or symmetry. A sign change needs continuity to imply a zero. Sampling alone cannot prove an identity. Maps and two-axis sheets up to 32 × 32 support rank. Higher orders report component norm.</p></details>`
type Snapshot = { source: string; t: number; selected: string }
function evaluate(source: string, t: number, target: string) {
  const n = runProgram(source, t).find((v) => v.name === target)
  if (!n) throw Error('No such output.')
  return {
    value: n.value,
    shape: n.axes?.sizes.length === 2 ? n.axes.sizes : n.kind === 'map' ? [3, 3] : undefined,
  }
}
function save(file: string, data: string, type: string) {
  const a = document.createElement('a'),
    url = URL.createObjectURL(new Blob([data], { type }))
  a.href = url
  a.download = file
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
export function discoveryUI(
  snapshot: () => Snapshot,
  apply: (source: string, t: number, target: string, original?: string) => string,
) {
  const { panel, q, open } = lab('discoveryLab', 'Discovery · Parameter sweep', html, 1170)
  const f = (id: string) => q<HTMLInputElement>('[data-' + id + ']')
  const menu = (id: string) => q<HTMLSelectElement>('[data-' + id + ']')
  const status = (s: string) => {
    f('status').textContent = s
  }
  let config = rankExample,
    rows: Sample[] = [],
    index = 0,
    epoch = 0,
    linked = false
  const history: Scan[] = []
  const message = (e: unknown) => status((e as Error).message)
  function reset() {
    epoch++
    rows = []
    f('result').hidden = true
    f('cancel').hidden = true
    f('csv').disabled = f('save').disabled = true
  }
  function settings(s: Scan) {
    for (const k of ['start', 'end', 'count', 'tolerance'] as const) f(k).value = String(s[k])
  }
  function choose(i: number) {
    if (!rows.length) return
    index = Math.max(0, Math.min(rows.length - 1, i))
    const row = rows[index]
    f('index').value = String(index)
    f('prev').disabled = f('bracket').disabled = index === 0
    f('next').disabled = index === rows.length - 1
    f('number').textContent =
      config.parameter + ' = ' + fmtScan(row.x) + '　·　' + (index + 1) + ' / ' + rows.length
    f('reading').textContent = row.reading ? readingText(row.reading) : row.error!
    f('source').textContent = parameterSource(config, row.x)
    f('apply').disabled = !row.reading
    const cells = f('cells')
    cells.replaceChildren()
    if (row.reading?.rank !== undefined) {
      const { value, shape } = evaluate(
        f('source').textContent!,
        config.parameter === 't' ? row.x : config.clock,
        config.target,
      )
      if (shape && Math.max(...shape) <= 5) {
        cells.style.gridTemplateColumns = 'repeat(' + shape[1] + ',minmax(0,1fr))'
        const peak = Math.max(...value.map(Math.abs)) || 1
        value.forEach((x, j) => {
          const cell = document.createElement('span')
          cell.title =
            '[' + (Math.floor(j / shape[1]) + 1) + ', ' + ((j % shape[1]) + 1) + '] = ' + x
          cell.style.background =
            'rgba(' +
            (x < 0 ? '250,125,70' : '44,211,177') +
            ',' +
            (0.05 + (0.55 * Math.abs(x)) / peak) +
            ')'
          cell.textContent = fmtScan(x)
          cells.append(cell)
        })
      }
    }
    f('plot').innerHTML = rows.some((r) => r.reading)
      ? scanPlot(rows, menu('measure').value as Measure, index)
      : 'No valid samples in this range.'
    for (const b of f('events').querySelectorAll('button'))
      b.classList.toggle('on', b.dataset.row === String(index))
  }
  function finish(result: Sample[]) {
    rows = result
    f('cancel').hidden = true
    f('result').hidden = false
    f('back').disabled = !history.length
    f('csv').disabled = f('save').disabled = false
    f('index').max = String(rows.length - 1)
    const metrics = menu('measure'),
      old = metrics.value
    metrics.replaceChildren()
    for (const [key, label] of Object.entries(measures))
      if (rows.some((r) => r.reading?.[key as Measure] !== undefined))
        metrics.add(new Option(label, key))
    if (Array.from(metrics.options).some((o) => o.value === old)) metrics.value = old
    const events = f('events')
    events.replaceChildren()
    let gaps = 0,
      changes = 0
    rows.forEach((row, i) => {
      if (!row.error && !row.events.length) return
      if (row.error) gaps++
      else changes++
      const b = document.createElement('button')
      b.dataset.row = String(i)
      b.textContent =
        fmtScan(row.x) + '　 ' + (row.error ? 'Invalid · ' + row.error : row.events.join(' · '))
      b.onclick = () => choose(i)
      events.append(b)
    })
    if (!events.children.length)
      events.textContent =
        'No transitions on this grid. Increase the resolution or vary another input.'
    status(
      config.target +
        '　·　' +
        changes +
        ' transitions　·　' +
        gaps +
        ' invalid samples　·　numerical evidence',
    )
    const first = rows.findIndex((r) => r.events.length)
    choose(
      first >= 0
        ? first
        : Math.max(
            0,
            rows.findIndex((r) => r.reading),
          ),
    )
  }
  function run(s: Scan) {
    reset()
    try {
      config = checkScan(s)
      const id = epoch,
        result: Sample[] = [],
        stream = discover(config, evaluate)
      f('cancel').hidden = false
      function chunk() {
        if (id !== epoch) return
        try {
          const start = performance.now()
          do {
            const item = stream.next()
            if (item.done) {
              finish(result)
              return
            }
            result.push(item.value as Sample)
          } while (performance.now() - start < 14)
          status('Scanning ' + result.length + ' / ' + config.count)
          setTimeout(chunk, 0)
        } catch (e) {
          reset()
          message(e)
        }
      }
      chunk()
    } catch (e) {
      message(e)
    }
  }
  function load(s: Scan, origin: string, isLinked = false) {
    checkScan(s)
    const nodes = runProgram(s.source, s.clock)
    const inputs = [new Option('Clock · t', 't')]
    for (const n of nodes)
      if (!n.indices && !n.axes)
        n.args.forEach((v, i) => {
          if (n.inputs[i] !== 'scalar' || !v.trim() || !Number.isFinite(+v)) return
          const key = n.name + '.' + (i + 1)
          try {
            parameterSource({ ...s, parameter: key }, 0)
          } catch {
            return
          }
          inputs.push(new Option(key + ' · ' + n.op + ' (' + v + ')', key))
        })
    const outputs = nodes.filter((n) => n.kind !== 'function' && n.value.length)
    if (!outputs.length) throw Error('Choose a nonempty schematic.')
    if (!inputs.some((o) => o.value === s.parameter) || !outputs.some((n) => n.name === s.target))
      throw Error('Choose an available input and output.')
    linked = isLinked
    history.length = 0
    f('origin').textContent = origin + ' · t = ' + fmtScan(s.clock)
    menu('parameter').replaceChildren(...inputs)
    menu('parameter').value = s.parameter
    menu('target').replaceChildren(
      ...outputs.map((n) => new Option(n.name + ' · ' + n.kind, n.name)),
    )
    menu('target').value = s.target
    settings(s)
    run(s)
  }
  function use() {
    try {
      const { source, t, selected } = snapshot()
      const nodes = runProgram(source, t)
      const target =
        nodes.find((n) => n.name === selected && n.value.length && n.kind !== 'function') ??
        nodes.at(-1)!
      load(
        { ...rankExample, source, clock: t, parameter: 't', target: target.name },
        'Workbench',
        true,
      )
    } catch (e) {
      message(e)
    }
  }
  f('example').onclick = () => load(rankExample, 'Example')
  f('use').onclick = use
  f('scan').onclick = () => {
    history.length = 0
    run({
      ...config,
      parameter: f('parameter').value,
      target: f('target').value,
      start: f('start').valueAsNumber,
      end: f('end').valueAsNumber,
      count: f('count').valueAsNumber,
      tolerance: f('tolerance').valueAsNumber,
    })
  }
  for (const k of ['parameter', 'target', 'start', 'end', 'count', 'tolerance'])
    f(k).oninput = () => {
      reset()
      status('Settings changed. Run the sweep to update results.')
    }
  f('cancel').onclick = () => {
    reset()
    status('Stopped.')
  }
  f('index').oninput = () => choose(+f('index').value)
  f('prev').onclick = () => choose(index - 1)
  f('next').onclick = () => choose(index + 1)
  f('measure').onchange = () => choose(index)
  f('plot').onclick = (e) => {
    const rect = f('plot').querySelector('svg')?.getBoundingClientRect()
    if (rect?.width)
      choose(
        Math.round(
          ((((e.clientX - rect.left) * 1030) / rect.width - 110) / 850) * (rows.length - 1),
        ),
      )
  }
  for (const k of ['focus', 'bracket'])
    f(k).onclick = () => {
      try {
        const next = refineScan(config, index, k === 'bracket')
        history.push(config)
        settings(next)
        run(next)
      } catch (e) {
        message(e)
      }
    }
  f('back').onclick = () => {
    const s = history.pop()
    if (s) {
      settings(s)
      run(s)
    }
  }
  f('apply').onclick = () => {
    const x = rows[index].x
    const error = apply(
      parameterSource(config, x),
      config.parameter === 't' ? x : config.clock,
      config.target,
      linked ? config.source : undefined,
    )
    if (error) status(error)
    else dockPanel(panel)
  }
  f('save').onclick = () =>
    save('discovery.json', JSON.stringify(config, null, 2), 'application/json')
  f('csv').onclick = () => save('samples.csv', scanCsv(rows), 'text/csv')
  f('open').onclick = () => f('file').click()
  f('file').onchange = async () => {
    const file = f('file').files?.[0]
    if (!file) return
    f('file').value = ''
    try {
      if (file.size > 131072) throw Error('Scan exceeds 128 KiB.')
      load(checkScan(JSON.parse(await file.text())), 'Saved scan')
    } catch (e) {
      message(e)
    }
  }
  reset()
  document.getElementById('openDiscovery')!.onclick = () => {
    open()
    use()
  }
  document.getElementById('bench')!.addEventListener('discovery-metric', (event) => {
    const { source, clock } = (event as CustomEvent<{ source: string; clock: number }>).detail
    open()
    try {
      load(
        {
          ...rankExample,
          source,
          clock,
          target: 'Metric',
          parameter: 'Metric.2',
          start: 0,
          end: 4,
        },
        'Notebook',
      )
    } catch (e) {
      message(e)
    }
  })
  document.getElementById('bench')!.addEventListener('discovery-workshop', () => {
    open()
    load(rankExample, 'Example')
  })
  document.getElementById('labMenu')!.addEventListener('change', () => {
    if (!panel.hidden && !rows.length && f('cancel').hidden) use()
  })
}
