import { historyMap } from './history-map.ts'
import { compareRoutes } from '../tensorscript/dissection.ts'
import {
  appendRoute,
  example,
  fork,
  newHistory,
  replay,
  type Cut,
  type History,
} from '../schematic/history.ts'
import type { NodeResult } from '../schematic/schematic.ts'
import { coords } from '../schematic/sheets.ts'
import { dissect } from './dissect-ui.ts'

const fmt = (x: number) => String(+x.toPrecision(5))
const enabled = (c: Cut) => c.enabled

function fraction(num: string, den: string) {
  let a = BigInt(num),
    b = BigInt(den)
  let x = a < 0n ? -a : a,
    y = b
  while (y) [x, y] = [y, x % y]
  return b === x ? String(a / x) : String(a / x) + '/' + String(b / x)
}
export function historyPanel(
  node: NodeResult,
  source: string,
  t: number,
  front: number[],
  saved: History | undefined,
  save: (h: History | undefined, source: string, target: string) => string,
) {
  const axes = node.axes!,
    v = node.value,
    h = structuredClone(saved ?? newHistory(node))
  const panel = document.createElement('dialog')
  panel.id = 'cutHistory'
  panel.setAttribute('aria-label', 'Dissection history')
  panel.innerHTML = `
 <div class="controls"><strong></strong><span class="grow"></span><button data-close>Cancel</button><button data-save class="on">Apply history</button></div>
 <div class="controls">Try <button data-different>Different slots</button><button data-same>Same slot</button><small>Each preset adds two branches in opposite orders.</small></div>
 <div class="controls">Edit <select aria-label="Active branch"></select><input aria-label="Branch name" maxlength="40"><button data-fork>Fork here</button><button data-drop>Delete branch</button></div>
 <div class="controls"><button data-add>+ Projection</button><button data-back>←</button><button data-play>Replay</button><button data-next>→</button><input type="range" min="0" step="1" aria-label="Replay step"><output></output></div>
 <div class="steps"></div>
 <div class="controls">Compare current step with end of <select aria-label="Reference branch"></select></div>
 <div class="bars"></div>
 <small>Each bar is ‖step − reference‖F. Select a bar to inspect that step.</small>
 <p class="result"></p><div class="entries"></div>
 <div class="controls"><button data-exact>Check exact</button><button data-export>Save comparison .tsr</button><button data-insert>Apply + insert current steps</button></div>
 <p role="status"></p>
 <small>Apply keeps all branches on this sheet. Save project writes them to disk. Inserting creates separate live graph nodes up to the cursor. Cancel discards panel edits.</small>`
  document.getElementById('bench')!.append(panel)
  const q = (s: string) => panel.querySelector<HTMLElement>(s)!
  const btn = (key: string) => q('[data-' + key + ']') as HTMLButtonElement
  const [branch, reference] = panel.querySelectorAll('select')
  const [name, slider] = panel.querySelectorAll('input')
  const status = q('[role=status]')
  q('strong').textContent = node.name + ' · Dissection history · t = ' + fmt(t)
  const current = () => h.routes[h.active].steps
  const prefix = () => current().slice(0, h.cursor)
  const other = () => h.routes[h.reference].steps
  let timer: number | undefined
  function stop() {
    window.clearInterval(timer)
    timer = undefined
    btn('play').textContent = 'Replay'
  }
  panel.onclose = () => {
    stop()
    panel.remove()
  }
  panel.oncancel = stop
  function act(fn: () => void) {
    stop()
    status.textContent = ''
    try {
      fn()
      if (panel.open) paint()
    } catch (e) {
      status.textContent = (e as Error).message
    }
  }
  function control(text: string, fn: () => void, disabled = false) {
    const b = document.createElement('button')
    b.textContent = text
    b.disabled = disabled
    b.onclick = () => act(fn)
    return b
  }
  function paint() {
    const steps = current()
    for (const menu of [branch, reference]) {
      menu.replaceChildren()
      h.routes.forEach((r, i) => {
        const opt = new Option(i + 1 + ' · ' + r.name, String(i))
        opt.disabled = menu === reference && i === h.active
        menu.add(opt)
      })
      menu.selectedIndex = menu === branch ? h.active : h.reference
    }
    name.value = h.routes[h.active].name
    slider.max = String(steps.length)
    slider.value = String(h.cursor)
    q('output').textContent = h.cursor + ' / ' + steps.length
    btn('back').disabled = !h.cursor
    btn('next').disabled = h.cursor === steps.length
    btn('play').disabled = !steps.length
    btn('add').disabled = steps.length >= 12
    btn('drop').disabled = h.routes.length <= 2
    btn('different').disabled = btn('same').disabled = h.routes.length > 6
    btn('fork').disabled = h.routes.length >= 8
    btn('insert').disabled = !prefix().some(enabled)
    const frames = replay(axes, v, steps)
    const target = replay(axes, v, other()).at(-1)!
    const list = q('.steps')
    list.replaceChildren()
    if (!steps.length) list.textContent = 'Start with a projection or try a preset above.'
    steps.forEach((step, i) => {
      const row = document.createElement('div')
      row.className = 'controls'
      const title = control(
        i + 1 + ' · ' + step.label + ' · ' + axes.labels[step.slot - 1] + ' · ' + step.part,
        () => {
          h.cursor = i + 1
        },
      )
      title.title = 'Direction (' + step.direction.join(', ') + ')'
      title.classList.toggle('on', i + 1 === h.cursor)
      const note = document.createElement('small')
      note.textContent = '(' + step.direction.map(fmt).join(', ') + ')'
      row.append(
        title,
        note,
        control(step.enabled ? 'Bypass' : 'Enable', () => {
          step.enabled = !step.enabled
        }),
        control('Edit', () => edit(i)),
        control('↑', () => move(i, -1), i === 0),
        control('↓', () => move(i, 1), i === steps.length - 1),
        control('Remove', () => {
          steps.splice(i, 1)
          if (h.cursor > i) h.cursor--
        }),
      )
      list.append(row)
    })
    function move(i: number, d: number) {
      const j = i + d
      ;[steps[i], steps[j]] = [steps[j], steps[i]]
      h.cursor = steps.length
    }
    const errors = frames.map((frame) => Math.hypot(...frame.map((x, k) => x - target[k])))
    const peak = Math.max(...errors) || 1
    const plot = q('.bars')
    plot.replaceChildren()
    errors.forEach((x, i) => {
      const b = control(String(i), () => {
        h.cursor = i
      })
      b.style.setProperty('--height', (100 * x) / peak + '%')
      b.title = 'Step ' + i + ' · ' + fmt(x)
      b.classList.toggle('selected', i === h.cursor)
      plot.append(b)
    })
    const now = frames[h.cursor]
    const delta = now.map((x, i) => x - target[i])
    const scale = Math.max(...delta.map(Math.abs))
    q('.result').textContent =
      'Numerical gap ' +
      fmt(errors[h.cursor]) +
      ' · step norm ' +
      fmt(Math.hypot(...now)) +
      ' · reference norm ' +
      fmt(Math.hypot(...target))
    historyMap(
      q('.entries'),
      axes,
      now,
      target,
      delta,
      delta.findIndex((x) => Math.abs(x) === scale),
    )
  }
  function edit(i: number) {
    const old = current()[i]
    const values = replay(axes, v, current().slice(0, i)).at(-1)!
    dissect({ ...node, value: values }, source, t, front, () => '', {
      initial: old,
      accept: (cut) =>
        act(() => {
          current().splice(i, old ? 1 : 0, cut)
          h.cursor = i + 1
        }),
    })
  }
  name.onfocus = stop
  name.onchange = () => {
    const r = h.routes[h.active]
    r.name = name.value.trim() || r.name
    name.value = r.name
    for (const menu of [branch, reference])
      menu.options[h.active].text = h.active + 1 + ' · ' + r.name
  }
  branch.onchange = () =>
    act(() => {
      if (branch.selectedIndex === h.reference) h.reference = h.active
      h.active = branch.selectedIndex
      h.cursor = current().length
    })
  reference.onchange = () =>
    act(() => {
      h.reference = reference.selectedIndex
    })
  slider.oninput = () =>
    act(() => {
      h.cursor = +slider.value
    })
  btn('close').onclick = () => panel.close()
  btn('add').onclick = () => {
    stop()
    edit(current().length)
  }
  btn('fork').onclick = () => act(() => fork(h))
  btn('drop').onclick = () =>
    act(() => {
      h.routes.splice(h.active, 1)
      h.active = 0
      h.reference = 1
      h.cursor = current().length
    })
  btn('same').onclick = () => act(() => example(h, axes, true))
  btn('different').onclick = () => act(() => example(h, axes, false))
  btn('back').onclick = () =>
    act(() => {
      h.cursor--
    })
  btn('next').onclick = () =>
    act(() => {
      h.cursor++
    })
  btn('play').onclick = () => {
    if (timer !== undefined) return stop()
    status.textContent = ''
    h.cursor = 0
    paint()
    btn('play').textContent = 'Pause'
    timer = window.setInterval(() => {
      h.cursor++
      paint()
      if (h.cursor === current().length) stop()
    }, 900)
  }
  function check(download: boolean) {
    act(() => {
      const r = compareRoutes(axes.sizes, v, prefix().filter(enabled), other().filter(enabled))
      status.textContent = r.equal
        ? 'Exact match on this tensor.'
        : 'Exact difference at [' +
          coords(axes, r.index).join(',') +
          '] = ' +
          fraction(r.numerator, r.denominator) +
          '. The two routes disagree here.'
      if (download) {
        const link = document.createElement('a')
        link.href = URL.createObjectURL(new Blob([r.source], { type: 'text/plain' }))
        link.download = node.name + '-comparison.tsr'
        link.click()
        setTimeout(() => URL.revokeObjectURL(link.href), 2000)
      }
    })
  }
  btn('exact').onclick = () => check(false)
  btn('export').onclick = () => check(true)
  function apply(insert: boolean) {
    act(() => {
      const out = appendRoute(source, node.name, insert ? prefix() : [])
      const error = save(h, out.source, out.name)
      if (error) throw Error(error)
      panel.close()
    })
  }
  btn('insert').onclick = () => apply(true)
  btn('save').onclick = () => apply(false)
  paint()
  panel.showModal()
}
