import { studioFile } from '../project/archive.ts'
import { leanReader } from './lean-ui.ts'
import { exampleSheet, replay, rings, type Sheet } from '../geometry/diagonal.ts'
const $ = (id: string) => document.getElementById(id)!
const indices = (n: number) => [Math.floor((n - 1) / 3) + 1, ((n - 1) % 3) + 1]
const sub = (n: number) => '₀₁₂₃'[n]
function diagram(g: number[], ordered: boolean) {
  const [i, j] = indices(g[0])
  const term = (
    x: number,
    y: number,
    ox: number,
    swap: boolean,
  ) => `<g transform="translate(${ox} 0)" font-size="17" text-anchor="middle">
 <path d="M65 45 Q65 70 112 91 M175 45 Q175 70 128 91" stroke="${swap ? '#ffc477' : '#67ebce'}" stroke-width="2" fill="none"/>
 <circle cx="65" cy="29" r="21" fill="#1e4150"/><circle cx="175" cy="29" r="21" fill="#1e4150"/>
 <text x="65" y="34">x${sub(x)}</text><text x="175" y="34">${ordered ? 'y' : 'x'}${sub(y)}</text>
 <rect x="75" y="87" width="90" height="38" rx="8" fill="#243752"/><text x="120" y="112">D${sub(x) + sub(y)}</text></g>`
  return `<svg viewBox="0 0 480 134" role="img" aria-label="Contributions with identical variable products" fill="#ecf3ff">${term(i, j, g.length === 1 ? 120 : 0, false)}${g.length === 2 ? '<text x="234" y="76" font-size="25">+</text>' + term(j, i, 240, true) : ''}</svg>`
}
export function desk() {
  leanReader()
  let sheet = exampleSheet(),
    focus = 2
  const body = $('proofBody'),
    note = $('proofNotice')
  const clear = () => (note.textContent = '')
  function set(s: Sheet) {
    replay(s)
    sheet = s
    focus = 2
    clear()
    paint()
  }
  function paint() {
    const { groups, open, closed, total, D, witness, complete } = replay(sheet)
    const diag = sheet.question === 'diagonal'
    const ring = sheet.modulus === '0' ? 'ℤ' : 'ℤ/' + sheet.modulus + 'ℤ'
    const g = groups.find((h) => h.includes(focus))!
    const monomial = (n: number) => {
      const [i, j] = indices(n)
      return 'x' + sub(i) + (diag ? 'x' : 'y') + sub(j)
    }
    const coefficient = (h: number[]) =>
      h.map((n) => 'D' + indices(n).map(sub).join('')).join(' + ')
    const equation = (h: number[]) =>
      coefficient(h) + ' = ' + h.map((n) => '(' + D[n - 1] + ')').join(' + ') + ' = ' + total(h)
    const matrix = (side: 'left' | 'right', name: string) =>
      '<div><label>' +
      name +
      '</label><div class="tiles">' +
      sheet[side]
        .map(
          (x, i) =>
            '<input aria-label="' +
            name +
            ' ' +
            indices(i + 1).join(', ') +
            '" value="' +
            x +
            '" data-side="' +
            side +
            '" data-position="' +
            i +
            '">',
        )
        .join('') +
      '</div></div>'
    const free = open.filter((h) => total(h) === 0n)
    const status = complete
      ? 'All coefficients vanish'
      : witness
        ? 'Counterexample'
        : open.length + ' groups left'
    body.innerHTML = `<div class="sheet">
 <article class="across"><div class="curveflex"><div class="grow claim">For every ${diag ? 'x' : 'x, y'} in ${ring}³, is xᵀA${diag ? 'x' : 'y'} = xᵀB${diag ? 'x' : 'y'}?</div>
 <select id="questionType" aria-label="Slot convention"><option value="diagonal">Same vector</option><option value="ordered">Independent vectors</option></select>
 <select id="proofRing" aria-label="Coefficient ring">${rings.map((n) => '<option value="' + n + '">' + (n === '0' ? 'Integers' : 'Modulo ' + n) + '</option>').join('')}</select></div>
 <p>Start by joining the two contributions to x₁x₂. Then separate the slots. Which step can you still justify?</p>
 <div class="miniPair">${matrix('left', 'A')}${matrix('right', 'B')}</div></article>
 <article><label>1 &nbsp; Expand the difference D = B − A</label>
 <div class="tiles">${D.map(
   (d, k) =>
     '<button data-n="' +
     (k + 1) +
     '" class="' +
     (g.includes(k + 1)
       ? 'pick'
       : closed.has(groups.find((h) => h.includes(k + 1))![0])
         ? 'done'
         : '') +
     '" title="D' +
     indices(k + 1)
       .map(sub)
       .join('') +
     ' = ' +
     d +
     '"><small>' +
     monomial(k + 1) +
     '</small>' +
     d +
     '</button>',
 ).join('')}</div>
 <p>Choose an entry. Amber marks all terms with its variable product. Green marks groups already checked.</p>
 ${diagram(g, !diag)}
 <div class="claim">${equation(g)}</div>
 <p>${g.length === 2 ? 'Commutativity lets us exchange the two x factors. Their coefficients must add to zero.' : diag ? 'This square occurs once. It must vanish on its own.' : 'The two slots vary independently. Swapping indices changes the monomial for distinct indices.'}</p>
 <button id="acceptGroup" ${closed.has(g[0]) || total(g) !== 0n ? 'disabled' : ''}>${closed.has(g[0]) ? 'Already checked' : total(g) !== 0n ? 'Nonzero coefficient' : 'Check this group'}</button>
 <button id="finishGroups" ${!free.length ? 'disabled' : ''}>Check remaining zeros</button></article>
 <article><label>2 &nbsp; Replay the argument · ${closed.size}/${groups.length}</label>
 <div class="claim ${witness ? 'bad' : 'good'}">${status}</div>
 ${sheet.moves.map((h) => '<div class="step">' + monomial(h[0]) + ' &nbsp; · &nbsp; ' + equation(h) + '</div>').join('')}
 ${witness ? `<p>Take x = (${witness.x.join(', ')})${diag ? '' : ' and y = (' + witness.y.join(', ') + ')'}.</p><div class="claim">A gives ${witness.left} &nbsp; ≠ &nbsp; B gives ${witness.right}</div><p>This single input refutes the claim. For a failed pair we use the sum of two basis vectors after checking all squares.</p>` : complete ? '<p>Every term appears exactly once in the checked groups. The difference is zero for all inputs by distributivity. No division or sampling is needed.</p>' : '<p>Each step checks an exact integer or residue and records which slots it consumes. The conclusion requires every slot.</p>'}
 <div class="curveflex"><button id="undoGroup" ${closed.size ? '' : 'disabled'}>Undo step</button><button id="flipQuestion">${diag ? 'Separate the slots' : 'Identify the slots'}</button></div>
 <hr style="border:0;border-top:1px solid #30405a;margin:20px 0"><label>3 &nbsp; Challenge a hypothesis</label>
 <button id="obstruction">Try a skew matrix modulo 2</button>
 <p>Dᵀ = −D implies 2Dᵢᵢ = 0. Does this force Dᵢᵢ = 0? Try the example, then change the modulus to 4 and the top left entry of B to 2.</p>
 <p>Changing the claim starts a fresh derivation. Export stores both matrices, ring, question and checked steps. Replay recomputes the outcome. Proof files are independent of the network Save button.</p></article></div>`
    const q = $('questionType') as HTMLSelectElement,
      r = $('proofRing') as HTMLSelectElement
    q.value = sheet.question
    r.value = sheet.modulus
    q.onchange = () => set({ ...sheet, question: q.value as Sheet['question'], moves: [] })
    r.onchange = () => set({ ...sheet, modulus: r.value, moves: [] })
    $('flipQuestion').onclick = () =>
      set({ ...sheet, question: diag ? 'ordered' : 'diagonal', moves: [] })
    $('obstruction').onclick = () =>
      set({
        ...exampleSheet(),
        modulus: '2',
        left: Array(9).fill('0'),
        right: '100000000'.split(''),
      })
    body.querySelectorAll<HTMLInputElement>('input').forEach((el) => {
      el.onkeydown = (e) => {
        if (e.key === 'Enter') el.blur()
      }
      el.onchange = () => {
        const side = el.dataset.side as 'left' | 'right',
          a = sheet[side].slice()
        a[+el.dataset.position!] = el.value.trim()
        try {
          set({ ...sheet, [side]: a, moves: [] })
        } catch {
          el.value = el.defaultValue
          note.textContent = 'Enter a signed integer of up to 60 digits without leading zeros.'
        }
      }
    })
    body.querySelectorAll<HTMLButtonElement>('[data-n]').forEach(
      (b) =>
        (b.onclick = () => {
          focus = +b.dataset.n!
          paint()
        }),
    )
    $('acceptGroup').onclick = () => {
      sheet.moves.push(g)
      focus = open.find((h) => h !== g)?.[0] ?? focus
      paint()
    }
    $('finishGroups').onclick = () => {
      sheet.moves.push(...free)
      paint()
    }
    $('undoGroup').onclick = () => {
      focus = sheet.moves.pop()![0]
      paint()
    }
  }
  $('proofTab').onclick = () => {
    document.body.classList.add('proving')
    $('studio').hidden = false
    $('proofTab').classList.add('on')
    ;($('settings') as HTMLDialogElement).close()
  }
  for (const id of ['modelTab', 'network', 'spaces', 'curvature', 'branchTab', 'load'])
    $(id).addEventListener('click', () => {
      document.body.classList.remove('proving')
      $('studio').hidden = true
      $('proofTab').classList.remove('on')
    })
  $('restartProof').onclick = () => set(exampleSheet())
  $('exportProof').onclick = () => {
    const a = document.createElement('a')
    a.href = URL.createObjectURL(
      new Blob([JSON.stringify(sheet, null, 2)], { type: 'application/json' }),
    )
    a.download = 'diagonal-proof.json'
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 3000)
  }
  const file = $('proofFile') as HTMLInputElement
  $('importProof').onclick = () => file.click()
  file.onchange = async () => {
    const f = file.files?.[0]
    if (!f) return
    try {
      if (f.size > 32768) throw Error()
      const data = JSON.parse(await f.text())
      replay(data)
      set({
        format: data.format,
        modulus: data.modulus,
        left: data.left,
        right: data.right,
        question: data.question,
        moves: data.moves,
      })
      note.textContent = 'File replayed. The result below was recomputed.'
    } catch {
      note.textContent =
        'Replay refused. Check the ring, entries and steps. Your current proof was retained.'
    }
    file.value = ''
  }
  studioFile.register(
    'proof',
    () => sheet,
    (raw) => {
      replay(raw)
      return () => set(raw)
    },
  )
  paint()
}
