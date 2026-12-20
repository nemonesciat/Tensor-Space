import { derive, normalText, type Derivation } from '../tensorscript/symbolic.ts'
import { callLabel, type Program } from '../tensorscript/core.ts'
import { jumpToLine } from './tsr-calls.ts'

export function frame(d: Derivation, step: number) {
  const removed = new Set(d.pairs.slice(0, step).flat())
  const next = d.pairs[step] ?? []
  return { removed, next, remaining: d.terms.length - removed.size }
}

export function renderDerivation(
  root: HTMLElement,
  source: HTMLTextAreaElement,
  p: Program,
  score: HTMLElement,
) {
  const requests = derive(p)
  const goals = requests.filter((d) => d.action === 'prove')
  const closed = goals.filter((d) => !d.normal.length).length
  score.textContent = goals.length
    ? closed +
      ' / ' +
      goals.length +
      ' derived by ordered expansion · ' +
      (goals.length - closed) +
      ' open'
    : 'Formal expansion · no equality requested'
  root.innerHTML = `<div class="controls">
 <select aria-label="Symbolic request"></select>
 <button class="restart">Reset</button><button class="back">Back</button>
 <button class="advance on">Cancel pair</button><button class="play">Play</button>
 </div><div class="wordProgress"><progress></progress><span></span></div>
 <div class="words"></div><div class="wordPath"></div>
 <div class="wordResult" role="status"></div>
 <small>Composition acts from right to left. Only identical words with opposite signs cancel. Symbolic results use associativity and distributivity. No Lean check runs here.</small>`
  const find = <T extends HTMLElement>(selector: string) => root.querySelector<T>(selector)!
  const menu = find<HTMLSelectElement>('select')
  const play = find<HTMLButtonElement>('.play'),
    advance = find<HTMLButtonElement>('.advance'),
    back = find<HTMLButtonElement>('.back')
  const words = find('.words'),
    path = find('.wordPath'),
    out = find('.wordResult'),
    progress = find<HTMLProgressElement>('progress')
  const nodes = new Map(p.nodes.map((n) => [n.name, n]))
  for (const d of requests)
    menu.add(new Option(d.action + ' ' + d.left + (d.action === 'prove' ? ' = ' + d.right : '')))
  menu.selectedIndex = requests.length - 1
  let d = requests[menu.selectedIndex],
    step = 0,
    timer: number | undefined
  const buttons: HTMLButtonElement[] = []
  function stop() {
    window.clearInterval(timer)
    timer = undefined
    play.textContent = 'Play'
  }
  function trace(i: number) {
    path.replaceChildren()
    const t = d.terms[i]
    path.append('Term ' + (i + 1) + ' · source ')
    const lines = new Map<number, string>()
    for (const name of t.path) {
      const node = nodes.get(name)!
      for (const f of node.stack ?? []) lines.set(f.line, callLabel(f))
      lines.set(node.line, node.origin?.id ?? node.op)
    }
    for (const [line, name] of lines) {
      const b = document.createElement('button')
      b.textContent = name + ' · L' + line
      b.onclick = () => {
        stop()
        jumpToLine(source, line)
      }
      path.append(b)
    }
    buttons.forEach((b, j) => b.setAttribute('aria-pressed', String(i === j)))
  }
  function draw() {
    const { removed, next, remaining } = frame(d, step)
    buttons.forEach((b, i) => {
      b.classList.toggle('gone', removed.has(i))
      b.classList.toggle('match', next.includes(i))
    })
    progress.max = Math.max(1, d.pairs.length)
    progress.value = step
    find('.wordProgress span').textContent =
      step + ' / ' + d.pairs.length + ' pairs · ' + remaining + ' terms left'
    back.disabled = !step
    advance.disabled = play.disabled = !next.length
    if (next.length) {
      out.textContent =
        'Next · terms ' +
        (next[0] + 1) +
        ' and ' +
        (next[1] + 1) +
        ' cancel. Select a word to follow its source.'
      trace(next[0])
    } else {
      stop()
      out.textContent =
        (d.action === 'prove'
          ? d.normal.length
            ? 'Open · residual '
            : 'Derived · residual '
          : 'Normal form · ') + normalText(d)
    }
  }
  function start() {
    stop()
    d = requests[menu.selectedIndex]
    step = 0
    buttons.length = 0
    words.replaceChildren()
    path.replaceChildren()
    d.terms.forEach((term, i) => {
      const b = document.createElement('button')
      const index = document.createElement('small')
      index.textContent = String(i + 1)
      b.dataset.sign = term.sign > 0 ? 'positive' : 'negative'
      b.append(index, (term.sign > 0 ? '+ ' : '− ') + (term.word.join(' ∘ ') || '𝟙'))
      b.title = 'View term ' + (i + 1) + ' in the source'
      b.onclick = () => {
        stop()
        trace(i)
      }
      words.append(b)
      buttons.push(b)
    })
    draw()
    if (!d.pairs.length && buttons.length) trace(0)
  }
  menu.onchange = start
  find('.restart').onclick = start
  back.onclick = () => {
    stop()
    step--
    draw()
  }
  advance.onclick = () => {
    stop()
    step++
    draw()
  }
  play.onclick = () => {
    if (timer !== undefined) return stop()
    play.textContent = 'Pause'
    timer = window.setInterval(() => {
      if (!root.isConnected || root.closest('[hidden]')) return stop()
      step++
      draw()
    }, 1000)
  }
  start()
  return stop
}
