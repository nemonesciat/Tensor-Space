import { lab } from './lab-kit.ts'
import {
  begin,
  replay,
  exportProof,
  type Session,
  type Tile,
  type Identity,
} from '../tensorscript/proofs/diagram-proof.ts'
import { core } from '../tensorscript/proofs/bianchi-core.ts'
const html = `
<style>
#proofDiagram .dp-board {display:grid;gap:10px;margin:10px 0}
#proofDiagram .dp-row {display:grid;grid-template-columns:repeat(auto-fit,minmax(min(148px,100%),1fr));gap:6px}
#proofDiagram .dp-tile {display:grid;gap:3px;justify-items:stretch;padding:6px;min-width:0;background:#0b1929;cursor:grab;border:1px solid #304861;text-align:left;font:12px monospace}
#proofDiagram .dp-tile svg{display:block;width:100%;height:74px;pointer-events:none}
#proofDiagram .dp-tile[aria-pressed=true],#proofDiagram .dp-tile:hover:not(:disabled){border-color:#77ebd7;background:#143a46}
#proofDiagram .dp-tile:disabled{opacity:.31;cursor:default}
#proofDiagram .dp-tile.dp-hint{border-color:#ffc672;box-shadow:inset 0 0 0 1px #ffc672}
#proofDiagram .dp-line{border-left:3px solid #59d8cc;padding:9px 14px;background:#0b1929;margin:10px 0;line-height:1.55}
#proofDiagram .dp-chip{font:12px monospace;color:#a9c4de;letter-spacing:.06em}
#proofDiagram .dp-log{max-height:155px;overflow:auto;display:grid;gap:4px}
#proofDiagram .dp-log button{text-align:left}
</style>
<div class="controls"><select data-identity aria-label="Identity"><option value="first">First Bianchi</option><option value="second">Second Bianchi</option></select>
<label><input type="checkbox" data-premise checked> <span data-condition></span></label><button data-reset>Start over</button><button data-open>Open moves</button></div>
<div class="dp-line"><b data-goal></b><br><small data-description></small></div>
<div class="controls"><button data-hint>Hint</button><button data-next>Step →</button><button data-run>Finish available pairs</button><span data-count></span></div>
<div data-message role="status" style="min-height:2.6em;padding-top:8px"></div>
<div data-families class="controls"></div><div class="dp-board" data-board></div>
<div class="controls"><button data-back>← Undo</button><input type="range" data-time aria-label="Proof history" min="0" value="0" style="flex:1"><button data-forward>Redo →</button><button data-save>Save moves</button><button data-source>TensorScript ↓</button><button data-lean>Lean ↓</button></div>
<small data-note></small>
<details open><summary>Proof history · select a step to revisit</summary><div class="dp-log" data-log></div></details>
<details><summary>Generated TensorScript</summary><pre style="overflow:auto;max-height:260px" data-preview></pre></details>`
const names: Record<string, string> = {
  partialSym: 'Differentiate the field symmetry',
  productSym: 'Swap lower slots under contraction',
  Leibniz: 'Cancel ordered derivative products',
  associativity: 'Match the ordered triple product',
  commuting: 'Commute the two derivatives',
}
const colors = ['#6be3d3', '#ffc475', '#bda2ff']
function picture(t: Tile) {
  const text = (x: number, y: number, s: string, c = '#def3ff') =>
    '<text x="' + x + '" y="' + y + '" fill="' + c + '">' + s + '</text>'
  const path = (d: string) =>
    '<path stroke="#81d4e9" stroke-width="1.8" fill="none" d="' + d + '"/>'
  const box = (x: number, y: number, w: number, s: string) =>
    '<rect x="' +
    (x - w / 2) +
    '" y="' +
    (y - 11) +
    '" width="' +
    w +
    '" height="23" rx="6" fill="#17364c" stroke="' +
    colors[t.row] +
    '"/>' +
    text(x, y + 5, s)
  let body = ''
  if (t.id.startsWith('R')) {
    const slots = t.word.map((w) =>
      w
        .slice(w.indexOf('[') + 1, -1)
        .split(',')
        .map((s) => s.slice(1)),
    )
    const product = slots.length === 2,
      [a, , z] = slots[0],
      [, u, v] = slots.at(-1)!
    const x = product ? 108 : 80
    body =
      path('M' + (x - 15) + ' 45l-9 16 M' + (x + 15) + ' 45l9 16') +
      text(x - 24, 74, u, '#ffc475') +
      text(x + 24, 74, v, '#ffc475')
    if (product)
      body +=
        box(39, 35, 46, 'Γ') +
        box(x, 35, 44, 'Γ') +
        path('M62 35H86 M39 24V16 M39 47V61') +
        text(74, 29, 'm') +
        text(39, 13, a) +
        text(39, 74, z)
    else body += path('M80 16v9') + text(x, 13, a) + box(80, 35, 74, '∂' + slots[0][3] + ' Γ')
  } else {
    const w = 156 / t.word.length
    body = path('M3 39H157')
    t.word.forEach((atom, i) => {
      const label = atom.replaceAll('D(', 'D').replaceAll(',', ' ').replaceAll(')', '')
      body += box(w * (i + 0.5) + 2, 39, w - 14, label)
    })
  }
  return (
    '<svg viewBox="0 0 160 78" font-family="monospace" font-size="14" text-anchor="middle" aria-hidden="true">' +
    body +
    '</svg>'
  )
}
export function proofDiagram() {
  const { q, open } = lab('proofDiagram', 'Diagrammatic proof laboratory', html, 1030)
  const button = (id: string) => q('[data-' + id + ']')
  const check = q<HTMLInputElement>('[data-premise]'),
    time = q<HTMLInputElement>('[data-time]'),
    choice = q<HTMLSelectElement>('[data-identity]')
  let s = begin('first'),
    at = 0,
    selected = '',
    hint = '',
    family = 'Leibniz',
    drag = ''
  const current = (): Session => ({ ...s, moves: s.moves.slice(0, at) })
  function message(m: string, bad = false) {
    button('message').textContent = m
    button('message').style.color = bad ? '#ffbd83' : '#a5e5de'
  }
  function load(next: Session) {
    replay(next)
    s = next
    choice.value = s.identity
    check.checked = s.premise
    family = 'Leibniz'
    seek(s.moves.length)
  }
  function seek(i: number) {
    at = i
    selected = hint = ''
    const state = replay(current())
    const t = state.pairs.at(-1)?.p
    if (t && s.identity === 'second') family = t.rule
    render()
  }
  function play(a: string, b: string) {
    try {
      const next = current()
      next.moves.push([a, b])
      replay(next)
      s = next
      seek(at + 1)
    } catch (e) {
      message(String(e), true)
    }
  }
  function choose(id: string) {
    if (selected && selected !== id) {
      play(selected, id)
      return
    }
    selected = selected ? '' : id
    hint = ''
    render()
  }
  function render() {
    const first = s.identity === 'first',
      now = current(),
      r = replay(now)
    const done = r.goal !== 'open',
      active = new Set(r.left.map((t) => t.id))
    const last = r.pairs.at(-1)
    const target = first ? 6 : s.premise ? 21 : 18
    button('condition').textContent = first ? 'Torsion-free field' : 'Commuting directions'
    button('goal').textContent = first
      ? 'Rᵃ bcd + Rᵃ cdb + Rᵃ dbc = 0 ?'
      : '∑ cyclic  (Dᵢ Fⱼₖ + [x, Fⱼₖ])  = 0 ?'
    button('description').textContent = first
      ? 'Γᵃᵦ꜀ represents ∇꜀ eᵦ in component a. Gold legs exchange under torsion freedom. Keep the derivative direction or outer Γ fixed.'
      : 'x, y, z are connection coefficients in directions i, j, k. Fⱼₖ = Dⱼ z − Dₖ y + [y,z]. Read products left to right. Each cyclic row expands into 14 terms.'
    button('count').textContent =
      at + ' / ' + target + ' pairs   ·   ' + r.left.length + ' terms left'
    const next =
      r.options.find((p) => p.includes(selected)) ??
      r.options.find((p) => r.tiles.find((t) => t.id === p[0])!.rule === family) ??
      r.options[0]
    button('hint').disabled = button('next').disabled = button('run').disabled = !next
    button('source').disabled = button('lean').disabled = !done
    button('back').disabled = !at
    button('forward').disabled = at === s.moves.length
    time.max = String(s.moves.length)
    time.value = String(at)
    message(
      r.goal === 'closed'
        ? 'Symbolically closed · every signed term has a partner.'
        : r.goal === 'defect'
          ? 'Defect = [Dᵢ,Dⱼ]z + [Dⱼ,Dₖ]x + [Dₖ,Dᵢ]y. Enable commuting directions to finish.'
          : first && !s.premise
            ? 'The swap requires symmetry of Γ throughout the chart. Symmetry at one point is insufficient.'
            : selected
              ? 'Selected ' + selected + ' · choose its opposite sign partner.'
              : last
                ? last.p.id + ' cancels ' + last.n.id + ' · ' + names[last.p.rule]
                : 'Drag one diagram onto its partner, or click two opposite signs. Use Hint for a guided move.',
    )
    const tabs = button('families')
    tabs.replaceChildren()
    if (!first)
      for (const [key, label] of [
        ['Leibniz', 'First derivatives'],
        ['associativity', 'Triple products'],
        ['commuting', 'Mixed derivatives'],
      ]) {
        const b = document.createElement('button')
        b.className = key === family ? 'on' : ''
        b.textContent = label + ' · ' + r.left.filter((t) => t.rule === key).length
        b.onclick = () => {
          family = key
          selected = hint = ''
          render()
        }
        tabs.append(b)
      }
    const board = button('board')
    board.replaceChildren()
    for (let row = 0; row < 3; row++) {
      const group = document.createElement('div'),
        title = document.createElement('div')
      title.className = 'dp-chip'
      title.style.color = colors[row]
      title.textContent = (
        first
          ? ['Rᵃ bcd', 'Rᵃ cdb', 'Rᵃ dbc']
          : ['i  ·  Dᵢ Fⱼₖ + [x, Fⱼₖ]', 'j  ·  Dⱼ Fₖᵢ + [y, Fₖᵢ]', 'k  ·  Dₖ Fᵢⱼ + [z, Fᵢⱼ]']
      )[row]
      group.className = 'dp-row'
      for (const t of r.tiles.filter((t) => t.row === row && (first || t.rule === family))) {
        const b = document.createElement('button'),
          live = active.has(t.id)
        b.className = 'dp-tile' + (hint === t.id ? ' dp-hint' : '')
        b.disabled = !live
        b.draggable = live
        b.dataset.id = t.id
        b.setAttribute('aria-pressed', String(t.id === selected))
        b.title = (t.sign === 1 ? '+ ' : '− ') + t.word.join(' · ')
        b.setAttribute('aria-label', t.id + ' ' + b.title)
        b.innerHTML =
          '<span style="color:' +
          (t.sign === 1 ? '#6be3d3' : '#ffc475') +
          '">' +
          (live ? (t.sign === 1 ? '＋' : '−') : '✓') +
          ' ' +
          t.id +
          '</span>' +
          picture(t)
        b.onclick = () => choose(t.id)
        b.ondragstart = (e) => {
          drag = t.id
          e.dataTransfer?.setData('text/plain', drag)
        }
        b.ondragend = () => {
          drag = ''
        }
        b.ondragover = (e) => {
          if (drag && live) e.preventDefault()
        }
        b.ondrop = (e) => {
          e.preventDefault()
          if (drag && live) play(drag, t.id)
          drag = ''
        }
        group.append(b)
      }
      board.append(title, group)
    }
    const log = button('log')
    log.replaceChildren()
    s.moves.forEach(([a, b], i) => {
      const t = r.tiles.find((t) => t.id === a)!
      const step = document.createElement('button')
      step.className = i === at - 1 ? 'on' : ''
      step.textContent =
        i + 1 + '   ' + a + ' ↔ ' + b + '   ·   ' + names[t.rule] + (i >= at ? '   (redo)' : '')
      step.onclick = () => seek(i + 1)
      log.append(step)
    })
    log.scrollTop = Math.max(0, (at - 3) * 34)
    button('preview').textContent = done
      ? exportProof(now, core).source
      : 'Finish the remaining pairs to generate a theorem.'
    button('note').textContent = done
      ? 'Run Lean separately to verify. Save moves to preserve this order.'
      : 'Save a partial proof or finish the pairs to enable theorem export.'
    button('hint').onclick = () => {
      ;[selected, hint] = next
      family = r.tiles.find((t) => t.id === selected)!.rule
      render()
      message('Choose the gold outline · ' + names[family])
    }
    button('next').onclick = () => play(...next)
    button('run').onclick = () => {
      now.moves.push(...r.options)
      load(now)
    }
  }
  choice.onchange = () => load(begin(choice.value as Identity))
  check.onchange = () => {
    const next = current()
    next.premise = check.checked
    if (!next.premise)
      next.moves = next.moves.filter(
        ([a]) =>
          replay(s).tiles.find((t) => t.id === a)!.rule !== 'commuting' && s.identity === 'second',
      )
    load(next)
  }
  time.oninput = () => seek(+time.value)
  button('reset').onclick = () => load(begin(s.identity))
  button('back').onclick = () => seek(at - 1)
  button('forward').onclick = () => seek(at + 1)
  function download(suffix: string, body: string) {
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([body], { type: 'text/plain' }))
    a.download = s.identity + '-bianchi.' + suffix
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 1000)
  }
  button('save').onclick = () => download('json', JSON.stringify(current(), null, 2))
  for (const key of ['source', 'lean'] as const)
    button(key).onclick = () => {
      const proof = exportProof(current(), core)
      download(key === 'lean' ? 'lean' : proof.extension, proof[key])
    }
  button('open').onclick = () => {
    const f = document.createElement('input')
    f.type = 'file'
    f.accept = '.json'
    f.onchange = async () => {
      try {
        const file = f.files?.[0]
        if (!file) return
        if (file.size > 131072) throw Error('Move file too large.')
        load(JSON.parse(await file.text()))
      } catch (e) {
        message(String(e), true)
      }
    }
    f.click()
  }
  render()
  return open
}
