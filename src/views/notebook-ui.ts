import { lab } from './lab-kit.ts'
import { studioFile } from '../project/archive.ts'
import {
  newNotebook,
  readNotebook,
  compareMetrics,
  metricCsv,
  type Notebook,
  type Trial,
} from '../tensorscript/notebook.ts'
import { ball, traces, inks, numberLabel, type Measure } from './notebook-plot.ts'

const html = `<div class="controls">
<input data-title aria-label="Research question" maxlength="120">
<button data-save>Save notebook</button><button data-open>Open JSON</button><input type="file" hidden accept=".json" data-file><button data-csv>Export CSV</button></div>
<div class="controls">
<label>Gains λ <input data-gains size="13"></label>
<label>Seed <input data-seed size="16"></label>
<label>Base <select data-base><option>0</option><option>4</option><option>8</option><option>16</option><option>32</option></select></label>
<label><input type="checkbox" data-lag>Delay metric</label>
<button data-apply class="prep">Compare</button>
</div>
<output data-message role="status"></output>
<div class="controls"><strong>01　Metric unit spheres　 xᵀGx = 1</strong>
<label>Orbit all <input data-yaw type="range" min="-180" max="180" value="34"></label>
<small>Dashed circle · Euclidean unit radius</small></div>
<div data-balls></div>
<div class="controls">
<button data-play>▶ Play</button><button data-rewind>↺</button><button data-prev aria-label="Previous tick">‹</button>
<input data-clock type="range" min="0" max="24" aria-label="Comparison tick">
<button data-next aria-label="Next tick">›</button><output data-tick></output>
</div>
<div class="controls"><strong>02　Compare traces</strong>
<select data-measure aria-label="Chart quantity"><option value="det">Determinant</option><option value="density">Volume density</option><option value="norm">Response norm</option><option value="residual">Solve residual</option></select>
<small data-explain></small></div>
<div data-chart></div>
<div class="controls"><strong>03　Observations</strong><small>Each entry keeps this tick and its experiment settings.</small></div>
<div class="controls"><textarea rows="2" maxlength="500" data-draft aria-label="Observation" placeholder="What changed? Record a prediction or a question…"></textarea><button data-pin>Record observation</button></div>
<div data-notes></div>
<details><summary>TensorScript · send a run to Workbench</summary>
<div class="controls"><label>Run <select data-run></select></label><button data-code>Save .live</button><button data-discover>Sweep gain</button><small>Use To schematic above to insert the selected network. Workbench uses its own clock.</small></div>
<pre data-source></pre></details>
<details><summary>Model and conventions</summary>
<p>Each run starts from the same seed. The state v induces G = I + λ vvᵀ/(1 + ‖v‖²). A Paper XIV update supplies covector coefficients α. Solve Gw = α for the next state. With delay enabled the solve uses the preceding metric, starting at identity. The wire surface always shows the current G.</p>
<p>The unit sphere contracts along v by 1/√det G. Density is √det G. The residual checks the linear solve. This discrete example uses an illustrative coupling in a chosen Euclidean frame. It makes no stability claim.</p></details>`
function download(file: string, data: string, type: string) {
  const a = document.createElement('a'),
    url = URL.createObjectURL(new Blob([data], { type }))
  a.download = file
  a.href = url
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
function numbers(s: string) {
  return s.split(',').map((v) => (v.trim() ? Number(v) : NaN))
}
export function notebookUI() {
  const { panel, q, open, play, stop, transfer } = lab(
    'metricNotebook',
    'Research notebook · Metric comparison',
    html,
    1220,
  )
  const field = (k: string) => q<HTMLInputElement>('[data-' + k + ']')
  const pick = q<HTMLSelectElement>('[data-run]')
  let book = newNotebook(),
    runs: ReturnType<typeof compareMetrics>,
    playing = false,
    dirty = false
  const message = (s = '') => {
    field('message').textContent = s
  }
  function pause() {
    stop()
    playing = false
    field('play').textContent = '▶ Play'
  }
  function source() {
    return runs[Math.max(0, pick.selectedIndex)].source
  }
  function render() {
    const t = book.trial.tick
    field('clock').value = String(t)
    field('tick').textContent = 'Tick ' + t + ' / 24'
    field('prev').disabled = t === 0
    field('next').disabled = t === 24
    const key = field('measure').value as Measure
    field('explain').textContent = {
      det: 'det G · gain zero stays at one',
      density: '√det G · coordinate volume multiplier',
      norm: 'Euclidean length of the response',
      residual: 'Euclidean solve error ‖G used · w − α‖',
    }[key]
    field('balls').innerHTML = runs
      .map((run, i) => {
        const f = run.frames[t],
          delta = f[key] - runs[0].frames[t][key]
        return (
          '<section style="--ink:' +
          inks[i] +
          '"><b>' +
          String.fromCharCode(65 + i) +
          '　λ = ' +
          run.gain +
          '</b>' +
          ball(f, inks[i], (+field('yaw').value * Math.PI) / 180) +
          '<output>' +
          numberLabel(f[key]) +
          '</output><small>Δ from A　' +
          (delta > 0 ? '+' : '') +
          numberLabel(delta) +
          '</small></section>'
        )
      })
      .join('')
    field('chart').innerHTML = traces(runs, key, t)
  }
  function seek(k: number) {
    book.trial.tick = Math.max(0, Math.min(24, k))
    render()
  }
  function drawNotes() {
    const list = field('notes')
    list.replaceChildren()
    book.notes.forEach((note, i) => {
      const row = document.createElement('div'),
        jump = document.createElement('button'),
        text = document.createElement('span'),
        remove = document.createElement('button')
      jump.textContent = 'Recall · ' + note.trial.tick
      jump.title = 'λ = ' + note.trial.gains.join(', ') + ' · base ' + note.trial.base
      jump.onclick = () => {
        if (ready()) load({ ...book, trial: note.trial })
      }
      text.textContent = note.text
      remove.textContent = 'Remove'
      remove.onclick = () => {
        if (window.confirm('Remove this observation?')) {
          book.notes.splice(i, 1)
          drawNotes()
        }
      }
      row.append(jump, text, remove)
      list.append(row)
    })
  }
  function load(input: Notebook) {
    const next = readNotebook(input),
      result = compareMetrics(next.trial)
    pause()
    book = next
    runs = result
    dirty = false
    field('title').value = book.title
    field('gains').value = book.trial.gains.join(', ')
    field('seed').value = book.trial.seed.join(', ')
    field('base').value = String(book.trial.base)
    field('lag').checked = book.trial.lag
    pick.replaceChildren(
      ...runs.map(
        (r, i) => new Option(String.fromCharCode(65 + i) + ' · λ = ' + r.gain, String(i)),
      ),
    )
    field('source').textContent = source()
    message()
    render()
    drawNotes()
  }
  function ready() {
    if (dirty) message('Press Compare to apply your changes first.')
    return !dirty
  }
  function attempt(fn: () => void) {
    try {
      fn()
    } catch (e) {
      message((e as Error).message)
    }
  }
  field('draft').onfocus = pause
  field('title').oninput = () => {
    book.title = field('title').value
  }
  for (const id of ['gains', 'seed', 'base', 'lag'])
    field(id).oninput = () => {
      pause()
      dirty = true
      message('Settings edited. The plots still show the last comparison.')
    }
  field('apply').onclick = () =>
    attempt(() => {
      const trial: Trial = {
        gains: numbers(field('gains').value),
        seed: numbers(field('seed').value),
        base: +field('base').value,
        lag: field('lag').checked,
        tick: book.trial.tick,
      }
      load({ ...book, trial })
    })
  field('pin').onclick = () =>
    attempt(() => {
      if (!ready()) return
      const note = { trial: book.trial, text: field('draft').value.trim() }
      book = readNotebook({ ...book, notes: [...book.notes, note] })
      field('draft').value = ''
      message('Recorded at tick ' + book.trial.tick + '. Save notebook to keep a copy.')
      drawNotes()
    })
  field('clock').oninput = () => {
    pause()
    seek(+field('clock').value)
  }
  field('chart').onclick = (e) => {
    const rect = field('chart').querySelector('svg')!.getBoundingClientRect()
    if (rect.width) {
      pause()
      seek(Math.round((((e.clientX - rect.left) * 980) / rect.width - 85) / 36))
    }
  }
  field('yaw').oninput = field('measure').onchange = render
  for (const [id, by] of [
    ['prev', -1],
    ['next', 1],
    ['rewind', -24],
  ] as const)
    field(id).onclick = () => {
      pause()
      seek(book.trial.tick + by)
    }
  field('play').onclick = () => {
    if (playing) return pause()
    if (!ready()) return
    if (book.trial.tick === 24) seek(0)
    playing = true
    field('play').textContent = 'Ⅱ Pause'
    let elapsed = 0
    play((dt) => {
      elapsed += dt
      if (elapsed >= 0.42) {
        elapsed -= 0.42
        seek(book.trial.tick + 1)
      }
      if (book.trial.tick === 24) {
        pause()
        return false
      }
      return true
    })
  }
  new MutationObserver(() => {
    if (panel.hidden) pause()
  }).observe(panel, { attributes: true, attributeFilter: ['hidden'] })
  field('save').onclick = () => {
    if (!ready()) return
    if (field('draft').value.trim()) return message('Record your observation before saving.')
    download('metric-notebook.json', JSON.stringify(book, null, 2), 'application/json')
  }
  field('csv').onclick = () => {
    if (ready()) download('metric-runs.csv', metricCsv(runs), 'text/csv')
  }
  field('discover').onclick = () => {
    if (!ready()) return
    pause()
    document
      .getElementById('bench')!
      .dispatchEvent(
        new CustomEvent('discovery-metric', {
          detail: { source: source(), clock: book.trial.tick / 6 - 2 },
        }),
      )
  }
  field('code').onclick = () => {
    if (ready()) download('metric-run.live', source() + '\n', 'text/plain')
  }
  pick.onchange = () => {
    field('source').textContent = source()
  }
  field('open').onclick = () => field('file').click()
  field('file').onchange = async () => {
    const file = field('file').files?.[0]
    if (!file) return
    field('file').value = ''
    if (file.size > 131072) return message('Notebook exceeds 128 KiB.')
    try {
      const next = readNotebook(JSON.parse(await file.text()))
      if (!window.confirm('Replace the current notebook and any unsaved observations?')) return
      load(next)
      field('draft').value = ''
    } catch (e) {
      message((e as Error).message)
    }
  }
  transfer('Selected metric network · independent live copy', () => {
    pause()
    if (!ready()) throw Error('Apply settings first.')
    return source()
  })
  studioFile.register(
    'metricNotebook',
    () => book,
    (raw) => {
      const next = readNotebook(raw)
      return () => {
        load(next)
        field('draft').value = ''
      }
    },
    newNotebook,
  )
  load(book)
  document.getElementById('bench')!.addEventListener('notebook-workshop', open)
  document.getElementById('openNotebook')!.onclick = () => open()
}
