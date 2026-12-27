import { studioElement } from './lab-window.ts'
import { advance } from '../tensorscript/recurrent.ts'
import { literal, type Program, type Result } from '../tensorscript/core.ts'
import { button, el } from '../workshops/ui.ts'

export function recurrence(
  root: HTMLElement,
  source: HTMLTextAreaElement,
  p: Program,
  result: Result,
) {
  const inputs = p.nodes.filter(
    (n) => literal(n.op) && !n.stack?.length && !n.generator && !n.origin,
  )
  if (!inputs.length) return
  const box = document.createElement('details')
  box.append(el('summary', 'Recurrent system · simultaneous updates'))
  const links = document.createElement('input')
  links.setAttribute('aria-label', 'State and next value pairs')
  links.placeholder = 'X=nextX, Y=nextY'
  links.style.width = 'min(100%,340px)'
  links.value = inputs
    .filter((n) => Object.hasOwn(result.values, 'next' + n.name))
    .map((n) => n.name + '=next' + n.name)
    .join(', ')
  box.open = !!links.value
  const initial = source.value,
    frames = [initial],
    out = el('pre'),
    status = el('small')
  out.style.cssText = 'white-space:pre-wrap;overflow-wrap:anywhere'
  let index = 0
  function pairs() {
    const pairs = links.value.split(',').map((x) => x.split('=').map((s) => s.trim()))
    if (
      pairs.some((a) => a.length !== 2 || !a[0] || !a[1]) ||
      new Set(pairs.map((a) => a[0])).size !== pairs.length
    )
      throw Error('Use each state once, e.g. X=nextX, Y=nextY.')
    return Object.fromEntries(pairs)
  }
  const prev = button('Previous', () => {
    index--
    draw()
  })
  const next = button('Next', () => {
    try {
      if (index === frames.length - 1) frames.push(advance(frames[index], pairs()))
      index++
      draw()
    } catch (e) {
      status.textContent = (e as Error).message
    }
  })
  const load = button('Inspect this tick', () => {
    source.value = frames[index]
    source.dispatchEvent(new Event('input'))
    studioElement('tsrLab').querySelector<HTMLButtonElement>('.prep')!.click()
  })
  function draw() {
    prev.disabled = !index
    next.disabled = index >= 32
    load.disabled = !index
    status.textContent =
      'Tick ' + index + ' / 32 · Inspect replaces the editor source and starts a new trace.'
    const names = links.value.split(',').map((s) => s.split('=')[0].trim())
    out.textContent = frames[index]
      .split('\n')
      .filter((l) => names.includes(l.trim().split(/[ :=]/)[0]))
      .join('\n')
  }
  links.oninput = () => {
    frames.length = 1
    index = 0
    draw()
  }
  box.append(
    el('p', 'State input = output for the next tick. All links read the same frame.'),
    links,
    prev,
    next,
    load,
    out,
    status,
  )
  root.append(box)
  draw()
}
