import { studioFile, check } from '../project/archive.ts'
import katex from 'katex'
import {
  advance,
  seek,
  cancel,
  claim,
  fork,
  frameAt,
  fresh,
  type History,
  readProof,
} from '../proofs/timeline.ts'
import { formula } from '../schematic/probe.ts'
import type { NodeResult, project } from '../schematic/schematic.ts'

const $ = (id: string) => document.getElementById(id)!
const field = (id: string) => $(id) as HTMLInputElement
const button = (id: string) => $(id) as HTMLButtonElement
export function studio(current: () => ReturnType<typeof project>) {
  const dialog = $('expandDialog') as HTMLDialogElement,
    rhs = $('proofRight') as HTMLSelectElement,
    route = $('proofRoute') as HTMLSelectElement
  const clock = field('proofTime'),
    name = field('routeName'),
    board = $('pairBoard')
  const memory = new Map<string, History>()
  studioFile.register(
    'derivations',
    () => {
      const scene = current()
      return Array.from(memory, ([key, history]) => {
        const [source, path, left, right] = JSON.parse(key)
        return {
          format: 'tensor-space.proof/1',
          scene: { ...scene, source },
          path,
          left,
          right,
          history,
        }
      }).filter((record) => record.scene.source === scene.source)
    },
    (records) => {
      check(Array.isArray(records) && records.length <= 32)
      const saved = records.map(readProof)
      return () => {
        memory.clear()
        for (const { scene, path, c, history } of saved)
          memory.set(JSON.stringify([scene.source, path, c.left, c.right]), history)
      }
    },
  )
  let timer = 0
  function stop() {
    clearInterval(timer)
    timer = 0
    $('playProof').textContent = '▶ Play'
  }
  let resize = () => {}
  new ResizeObserver(() => {
    if (dialog.open && !board.hidden) resize()
  }).observe(board)
  dialog.onclose = stop
  return (
    scene: ReturnType<typeof project>,
    path: string[],
    graph: NodeResult[],
    left: string,
    saved?: ReturnType<typeof readProof>,
  ) => {
    const maps = graph.filter((n) => n.kind === 'map')
    rhs.replaceChildren(
      new Option('0', ''),
      ...maps.filter((n) => n.name !== left).map((n) => new Option(n.name, n.name)),
    )
    $('proofLeft').textContent = left
    let c = saved?.c ?? claim(graph, left)
    let h: History,
      pick = -1
    function load(history?: History) {
      stop()
      rhs.value = c.right
      const key = JSON.stringify([scene.source, path, left, c.right])
      h = history ?? memory.get(key) ?? fresh()
      memory.delete(key)
      memory.set(key, h)
      if (memory.size > 32) memory.delete(memory.keys().next().value!)
      const eq = (key: string) =>
        formula(
          maps.find((n) => n.name === key)!,
          graph,
        )
          .split(' = ')
          .at(-1)!
      katex.render(
        eq(left) + '\\;\\stackrel{?}{=}\\;' + (c.right ? eq(c.right) : '0'),
        $('proofEquation'),
        { throwOnError: false, trust: false },
      )
      $('unfolded').textContent = c.text
      pick = -1
      render()
    }
    function warn(e: unknown) {
      stop()
      $('proofState').textContent = (e as Error).message
    }
    function go(step: number) {
      stop()
      seek(c, h, step)
      pick = -1
      render()
    }
    function render() {
      const r = h.routes[h.active]
      const { moves, used, remaining, matches, proved } = frameAt(c, h)
      const next = r.moves[moves.length] ?? matches[0]
      const done = h.step > 0 && !next
      if (done) stop()
      const word = (i: number) => c.terms[i].word.join(' · ')
      route.replaceChildren(
        ...h.routes.map((v, i) => new Option(v.name + '  ·  ' + v.moves.length, String(i))),
      )
      route.value = String(h.active)
      name.value = r.name
      clock.max = String(moves.length + matches.length + 1)
      clock.value = String(h.step)
      $('proofCount').textContent = 'Step ' + h.step + ' / ' + clock.max
      $('proofVerdict').textContent = proved
        ? '✓ Symbolically established'
        : done
          ? 'Unresolved'
          : 'In progress'
      $('proofVerdict').classList.toggle('proved', proved)
      button('prevProof').disabled = button('restartPairs').disabled = !h.step
      button('stepPair').disabled =
        button('nextProof').disabled =
        button('finishPairs').disabled =
          !!done
      button('forkProof').disabled = h.routes.length >= 16
      $('stepPair').textContent = !h.step ? 'Distribute products' : 'Cancel highlighted pair'
      const steps = $('proofSteps')
      steps.replaceChildren()
      ;['Unfold', 'Distribute', ...r.moves.map(([i]) => word(i))].forEach((label, i) => {
        const b = document.createElement('button')
        b.textContent = i + '  ' + label
        b.classList.toggle('on', i === h.step)
        b.onclick = () => go(i)
        steps.append(b)
      })
      const active = steps.children[h.step] as HTMLElement
      steps.scrollLeft = active.offsetLeft - steps.clientWidth / 2 + active.clientWidth / 2
      $('unfolded').hidden = !!h.step
      board.hidden = !h.step
      $('proofState').textContent = !h.step
        ? 'Unfold both sides and subtract. Distribute products without changing factor order.'
        : proved
          ? 'Every ordered product cancelled with its opposite. The difference is exactly zero for all choices of the map symbols.'
          : done
            ? remaining.length + ' terms remain. These rules cannot establish equality.'
            : remaining.length +
              ' terms left. ' +
              (pick < 0
                ? 'Choose a product, then its opposite, or follow the gold link.'
                : 'Choose the same product on the opposite side.')
      const residual = $('proofResidual')
      residual.hidden = !h.step
      if (!h.step) return
      residual.textContent =
        left +
        (c.right ? ' − ' + c.right : '') +
        ' = ' +
        (remaining
          .map((i, k) => (c.terms[i].sign > 0 ? (k ? ' + ' : '') : ' − ') + word(i))
          .join('') || '0')

      const pos = $('positiveTerms'),
        neg = $('negativeTerms')
      pos.replaceChildren('POSITIVE')
      neg.replaceChildren('NEGATIVE')
      const buttons = c.terms.map((t, i) => {
        const b = document.createElement('button')
        b.textContent = (t.sign > 0 ? '+ ' : '− ') + word(i)
        b.disabled = used.has(i)
        b.classList.toggle('matched', b.disabled)
        b.classList.toggle(
          'nextPair',
          !b.disabled &&
            (pick < 0
              ? !!next?.includes(i)
              : c.keys[pick] === c.keys[i] && t.sign !== c.terms[pick].sign),
        )
        b.classList.toggle('chosenTerm', i === pick)
        b.onclick = () => {
          stop()
          if (pick < 0 || pick === i) {
            pick = pick === i ? -1 : i
            render()
            ;(board.querySelector('[data-term="' + i + '"]') as HTMLElement)?.focus({
              preventScroll: true,
            })
            return
          }
          try {
            cancel(c, h, pick, i)
            pick = -1
            render()
          } catch (e) {
            warn(e)
          }
        }
        b.dataset.term = String(i)
        ;(t.sign > 0 ? pos : neg).append(b)
        return b
      })
      resize = () => {
        const svg = $('pairLinks')
        svg.replaceChildren()
        const link = (i: number, j: number, cls: string) => {
          const [a, b] = c.terms[i].sign > 0 ? [buttons[i], buttons[j]] : [buttons[j], buttons[i]]
          const y = a.offsetTop + a.offsetHeight / 2,
            z = b.offsetTop + b.offsetHeight / 2
          const p = document.createElementNS('http://www.w3.org/2000/svg', 'path')
          p.setAttribute(
            'd',
            'M0 ' +
              y +
              ' C ' +
              svg.clientWidth * 0.45 +
              ' ' +
              y +
              ' ' +
              svg.clientWidth * 0.55 +
              ' ' +
              z +
              ' ' +
              svg.clientWidth +
              ' ' +
              z,
          )
          p.setAttribute('class', cls)
          svg.append(p)
        }
        moves.forEach(([i, j], k) => link(i, j, k === moves.length - 1 ? 'latest' : 'past'))
        if (pick < 0 && next) link(...next, 'hint')
        if (pick >= 0)
          for (const i of remaining)
            if (c.keys[i] === c.keys[pick] && c.terms[i].sign !== c.terms[pick].sign)
              link(pick, i, 'hint')
      }
      resize()
    }
    function forward() {
      pick = -1
      advance(c, h)
      render()
    }
    $('stepPair').onclick = $('nextProof').onclick = () => {
      stop()
      forward()
    }
    $('finishPairs').onclick = () => {
      stop()
      pick = -1
      while (advance(c, h)) {}
      render()
    }
    $('prevProof').onclick = () => go(h.step - 1)
    $('restartPairs').onclick = () => go(0)
    clock.oninput = () => go(+clock.value)
    $('playProof').onclick = () => {
      if (timer) {
        stop()
        return
      }
      const state = frameAt(c, h)
      if (h.step && !state.matches.length) go(0)
      $('playProof').textContent = 'Ⅱ Pause'
      timer = window.setInterval(forward, 1250)
      forward()
    }
    $('forkProof').onclick = () => {
      fork(h)
      go(h.step)
      name.focus()
      name.select()
    }
    name.onfocus = stop
    name.onchange = () => {
      const r = h.routes[h.active]
      r.name = name.value.trim() || r.name
      name.value = r.name
      route.options[h.active].text = r.name + '  ·  ' + r.moves.length
    }
    route.onchange = () => {
      h.active = +route.value
      go(h.routes[h.active].moves.length + 1)
    }
    rhs.onchange = () => {
      try {
        c = claim(graph, left, rhs.value)
        load()
      } catch (e) {
        rhs.value = c.right
        warn(e)
      }
    }
    $('saveProof').onclick = () => {
      stop()
      const data = JSON.stringify({
        format: 'tensor-space.proof/1',
        scene,
        path,
        left,
        right: c.right,
        history: h,
      })
      const a = document.createElement('a')
      a.href = URL.createObjectURL(new Blob([data], { type: 'application/json' }))
      a.download = left + '.proof.json'
      a.click()
      setTimeout(() => URL.revokeObjectURL(a.href), 3000)
    }
    dialog.showModal()
    load(saved?.history)
  }
}
