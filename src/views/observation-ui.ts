import { toolbox } from './toolboxes.ts'
import {
  observe,
  script,
  points,
  lines,
  integer,
  coefficients,
  witness,
  type Mode,
} from '../proofs/observation.ts'
export function observationUI() {
  const panel = document.createElement('div')
  panel.id = 'observation'
  panel.hidden = true
  panel.innerHTML = `<div class="kit">
 <select aria-label="Observation path"><option value="hard">17 calls · hidden parity</option><option value="known">14 calls · parity supplied</option><option value="short">9 calls · all odd</option></select>
 <div class="actions"><button id="restartObs">Reset</button><button id="backObs">← Back</button><button id="nextObs">Next call →</button><button id="skipObs">Initial samples</button></div>
 <input type="range" min="0" step="1" value="0" aria-label="Paid observations">
 <strong aria-live="polite"></strong>
 <div id="obsGrid"></div>
 <small>Rows x · columns y &nbsp; M measured · I inferred · ? undecided</small>
 <div class="actions"><button id="askObs">Ask here</button><button id="findObs">Find a separating question</button><label><input type="checkbox"> Reveal components</label></div>
 <div id="obsNet"><span></span><b>→</b><span>F<br>3 × 3</span><b>→</b><span>ν₂<br>cap 3</span><b>→</b><span></span></div><div>F(x,y) = q(x)ᵀ C q(y) &nbsp; · &nbsp; q(u,v) = (u², v², uv)ᵀ</div><output></output><div id="obsHelp"></div>
 <details><summary>Paid transcript</summary><pre></pre></details>
 <small>ATG · Exact finite replay at cap 3. This example does not establish optimality.</small></div>`
  document.getElementById('bench')!.append(panel)
  const get = (id: string) => panel.querySelector<HTMLButtonElement>('#' + id)!
  const slider = panel.querySelector<HTMLInputElement>('[type=range]')!,
    reveal = panel.querySelector<HTMLInputElement>('[type=checkbox]')!,
    select = panel.querySelector('select')!
  const grid = get('obsGrid')
  const cells: HTMLButtonElement[] = []
  const tag = (text: string) => {
    const node = document.createElement('span')
    node.textContent = text
    grid.append(node)
  }
  tag('x ∖ y')
  lines.forEach((x) => tag('(' + x + ')'))
  let mode: Mode = 'hard',
    history = script(mode),
    cursor = 0,
    selected = history[0]
  for (const [i, { x, y }] of points.entries()) {
    if (!(i % 6)) tag('(' + x + ')')
    const b = document.createElement('button')
    b.onclick = () => {
      selected = i
      draw()
    }
    b.title = 'x = (' + x + '), y = (' + y + ')'
    grid.append(b)
    cells.push(b)
  }
  toolbox(panel, 'Adaptive observation', document.getElementById('observeOpen')!, 570, 810, true)
  function draw() {
    const paid = history.slice(0, cursor),
      r = observe(mode, paid),
      cell = r.cells[selected],
      { x, y } = points[selected]
    slider.max = String(history.length)
    slider.value = String(cursor)
    get('backObs').disabled = !cursor
    get('skipObs').disabled = cursor >= r.first
    get('nextObs').disabled = r.next === undefined
    get('findObs').disabled = !r.ready || r.best === undefined
    get('askObs').disabled = cell.state !== 'open' || (!r.ready && selected !== r.next)
    panel.querySelector('strong')!.textContent =
      cursor +
      ' paid · ' +
      r.cells.filter((c) => c.state === 'inferred').length +
      ' inferred · ' +
      (r.ready
        ? r.keys.length + ' compatible profile' + (r.keys.length === 1 ? '' : 's')
        : r.arrays.toLocaleString() + ' sample arrays mod 8')
    cells.forEach((b, i) => {
      const c = r.cells[i]
      b.className = c.state
      b.textContent =
        c.state === 'open' ? '?' : (c.state === 'measured' ? 'M ' : 'I ') + c.options[0]
      b.setAttribute('aria-pressed', String(i === selected))
      b.setAttribute('aria-label', b.title + ' · ' + c.state + ' ' + c.options.join(' or '))
    })
    const answer = cell.options.length === 1 ? cell.options[0] : undefined
    const congruence = ['odd', '2 mod 4', '4 mod 8', '0 mod 8']
    const net = get('obsNet').querySelectorAll('span')
    net[0].textContent = 'x = (' + x + ')\ny = (' + y + ')'
    net[3].textContent = String(answer ?? '?')
    const split = cell.options
      .map((a) => a + (r.ready ? ' (' + cell.counts[a] + ')' : ''))
      .join(' or ')
    panel.querySelector('output')!.textContent =
      (answer === undefined
        ? 'Possible valuations' + (r.ready ? ' (profiles)' : '') + ' · ' + split
        : cell.state + ' · F ' + (answer ? '≡ ' : 'is ') + congruence[answer]) +
      (reveal.checked
        ? ' · F = ' + integer(mode, selected) + ' · C = [' + coefficients(mode) + ']'
        : '')
    let help =
      cell.state === 'measured'
        ? 'Already measured. Repeating this call gives no new information.'
        : cell.state === 'inferred'
          ? 'Every compatible array gives this answer. No call needed.'
          : ''
    if (!r.ready)
      help +=
        ' Start with the ' +
        r.first +
        ' independent sample positions' +
        (mode === 'known' ? ' with even values. The three odd values are given.' : '.') +
        ' Use Next call or jump to Initial samples.'
    else if (r.keys.length === 1)
      help +=
        mode === 'short'
          ? ' All nine samples are odd. Every primitive pair reduces to a sampled pair modulo 2, so every valuation is zero.'
          : ' The entire grid is determined. Several coefficient arrays can still have this profile.'
    else if (cell.state === 'open') {
      help = 'Ask here to branch from this step. Next call follows the replay.'
      if (reveal.checked)
        help +=
          ' Compatible coefficient witnesses · ' +
          cell.options
            .slice(0, 2)
            .map((a) => a + ' ← [' + witness(r.keys.find((k) => +k[selected] === a)!) + ']')
            .join('   ')
    }
    get('obsHelp').textContent =
      help +
      (history[cursor] === undefined
        ? ''
        : ' Next · (' + points[history[cursor]].x + ') × (' + points[history[cursor]].y + ')')
    panel.querySelector('pre')!.textContent =
      paid
        .map(
          (i, j) =>
            String(j + 1) +
            '. (' +
            points[i].x +
            ') × (' +
            points[i].y +
            ') → ' +
            r.answers[j] +
            ' · ' +
            congruence[r.answers[j]],
        )
        .join('\n') || 'No measurements'
  }
  function seek(n: number) {
    cursor = n
    selected = history[n - 1] ?? history[0]
    draw()
  }
  select.onchange = get('restartObs').onclick = () => {
    mode = select.value as Mode
    history = script(mode)
    reveal.checked = false
    seek(0)
  }
  slider.oninput = () => seek(+slider.value)
  get('backObs').onclick = () => seek(cursor - 1)
  get('nextObs').onclick = () => seek(cursor + 1)
  get('skipObs').onclick = () => seek(observe(mode, []).first)
  get('findObs').onclick = () => {
    selected = observe(mode, history.slice(0, cursor)).best!
    draw()
  }
  get('askObs').onclick = () => {
    if (history[cursor] !== selected) {
      history = history.slice(0, cursor).concat(selected)
      for (
        let next = observe(mode, history).next;
        next !== undefined;
        next = observe(mode, history).next
      )
        history.push(next)
    }
    seek(cursor + 1)
  }
  reveal.onchange = draw
  draw()
}
