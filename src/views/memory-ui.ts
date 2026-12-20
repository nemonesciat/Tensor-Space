import {
  stateCount,
  chartProbes,
  cycles,
  wordState,
  fraction,
  interpolate,
  biquad,
  capped,
  type Matrix,
  type Pair,
} from '../proofs/memory.ts'
const coord = (i: number) => '' + Math.floor(i / 3) + (i % 3)
export function memoryDesk(host: HTMLElement, theorem: (i: number) => void) {
  host.innerHTML = `<style>
#memoryDesk .key {display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin:10px 0}
#memoryDesk .key button {min-width:36px}
#memoryDesk .nums {display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-top:12px}
#memoryDesk .nums>* {text-align:center;padding:10px;background:#1d3045;border-radius:7px;min-width:0;font:18px monospace}
#memoryDesk .nums input {color:#a8f3e3;width:100%;box-sizing:border-box;border:1px solid #3c666e}
#memoryDesk .nums .fixed {color:#aaa}
#memoryDesk .line {display:flex;align-items:center;gap:8px;flex-wrap:wrap;padding:12px 0;border-bottom:1px solid #33465e}
#memoryDesk .meter {flex:1;min-width:90px;background:#25364a;border-radius:4px;height:12px;overflow:hidden}
#memoryDesk .meter i {display:block;height:100%;background:#63edcc}
#memoryDesk .path {display:flex;align-items:center;flex-wrap:wrap;gap:4px;margin:14px 0;font:14px monospace}
#memoryDesk .path span {display:inline-flex;align-items:center;justify-content:center;padding:9px 5px;background:#133f43;color:#91f5df;border-radius:6px}
#memoryDesk .path .hit {background:#462f21;color:#ffcd86}
#memoryDesk .path .cut {background:#222b39;color:#ced6df;text-decoration:line-through}
#memoryDesk small {color:#b7c8dc}
#memoryDesk [data-page] {margin-bottom:14px}
#memoryDesk .path .activeBit {outline:2px solid #ffcd86}
#memoryDesk svg {max-height:190px}
</style>
<div class="key"><button data-tab="0">01 · Squared forms</button><button data-tab="1">02 · Lost cells</button><button data-tab="2">03 · Word memory</button><button data-tab="3">04 · Nine probes</button></div>
<div data-page><div class="sheet"><article><label>01 / A probe that separates two forms</label>
<h2>Does squaring hide the difference?</h2>
<div class="claim">b = xᵀAy &nbsp; → &nbsp; b² = (xᵀAy)²</div>
<p>Each input occurs twice in the square. Try a cap of 2, then 3. Edit B to make another pair. Both pivots are fixed at 1.</p>
<div class="miniPair"><div>Reference A<div class="nums"><span>1</span><span>0</span><span>0</span><span>1</span></div></div>
<div>Candidate B<div class="nums"><span class="fixed">1</span>${[0, 0, 3].map((v, i) => `<input type="number" min="-99" max="99" aria-label="B entry ${['12', '21', '22'][i]}" value="${v}">`).join('')}</div></div></div>
<div class="key">Prime <select aria-label="Prime"><option>2</option><option>3</option><option>5</option></select>
Cap H <select aria-label="Valuation cap">${[1, 2, 3, 4, 5, 6].map((x) => `<option ${x === 2 ? 'selected' : ''}>${x}</option>`).join('')}</select>
<button data-reset>Reset</button></div>
<div data-summary></div><details><summary>How much memory does a reference cost?</summary>
<p>Before a bilinear reading allow addition of any multiple of pˢ. Smaller s gives the experimenter more choices. Each row counts distinguishable matrices.</p><div data-ref></div></details></article>
<article><label>02 / Three zero tests</label><h2>Find a witness</h2>
<p>Each pair makes xᵀAy zero. Choose a test to inspect the corresponding product for B. A reading of H includes zero.</p>
<div data-probes></div><div data-detail></div>
<p>The first two tests fix the pivot column and row. After those agree, the third fixes the last entry. This is the pivot argument for these matrices.</p>
<div class="key"><button data-theorem="0">Lean · Recover an entry</button><button data-theorem="1">Lean · Squared cap</button></div></article></div></div>
<div data-page hidden><div class="sheet"><article><label>01 / Remove one coordinate</label><h2>Does the loss reach every cell?</h2>
<p>Each column sign selects the row offset of its cheapest predecessor in the previous column. Flip the final sign to split the cycle. Select a cell to remove it.</p>
<div class="key" data-signs></div><div class="tiles" data-grid></div>
<div class="key"><button data-prev aria-label="Previous depth">−</button><input type="range" min="0" max="8" value="4" aria-label="Depth"><button data-next aria-label="Next depth">+</button><output></output></div></article>
<article><label>02 / Follow the cheapest terms</label><h2>How the penalty travels</h2>
<div data-routes></div><p>Read each row as a closed loop. Amber means at least one extra level of divisibility. A live cell depends on itself and its predecessor. Once a term is lost it cannot return.</p><div data-limit></div>
<button data-theorem="2">Lean · Eight steps</button></article></div></div>
<div data-page hidden><div class="sheet"><article><label>01 / Compose two rules</label><h2>What survives a change of scale?</h2>
<p>Toggle any digit of the repeating clock. Zero favors the positive cycle and one favors the negative cycle. The full grid always has rate 1/3.</p>
<div class="key" data-bits></div><div class="key"><button data-append>Append 0</button><button data-pop>Remove last</button><button data-rotate>Rotate</button><button data-flip>Complement</button></div><div data-digits></div></article>
<article><label>02 / Three measurements</label><h2>Same clock, different answers</h2><div data-bars></div><div data-lift></div></article></div></div>
<div data-page hidden><div class="sheet"><article><label>01 / All binary biquadratic forms</label><h2>Nine readings determine the state</h2>
<p>Use the three input pairs 10, 01 and 11 in each slot. Rows select x and columns select y. Click a reading to cycle through the three possible costs at prime 2.</p>
<div class="tiles" data-nine></div><p>0 = odd · 1 = twice an odd number · 2 = divisible by four, including zero.</p>
<div class="step">3⁹ = 19,683 states · 15 fixed-length bits</div>
<p>Every grid works. First choose values 1, 2 and 0 for the three costs. Then interpolate in each slot.</p>
<button data-odd>Use 3 for odd values</button></article>
<article><label>02 / Build a representative</label><h2>Recover the coefficients</h2>
<div class="claim">Q(x,y) = m(x)ᵀ C m(y)</div><p>m(x) = (x₁², x₂², x₁x₂). The third coefficient in one slot is the value at 11 minus those at 10 and 01. Apply this down the columns and across the rows.</p>
<div class="tiles" data-coef></div><p>Change the odd representatives. The coefficients can move while every capped valuation stays the same. Try lifting the last selected pair by even increments.</p>
<div class="key"><button data-liftx>Raise x₁ by 2</button><button data-lifty>Raise y₂ by 2</button><button data-zero>Reset lifts</button></div>
<div class="step" data-recheck></div><p>A lifted reading can differ from its starting square in the grid. The two representatives always agree with each other on the lifted input.</p></article></div></div>
<p>These experiments illustrate the written proofs. The Lean buttons open exported statements and their dependencies. This viewer does not run the Lean kernel.</p>`
  const el = (s: string) => host.querySelector<HTMLElement>(s)!
  const buttons = (s: string) => Array.from(host.querySelectorAll<HTMLButtonElement>(s))
  function tab(n: number) {
    host.querySelectorAll<HTMLElement>('[data-page]').forEach((t, i) => (t.hidden = i !== n))
    buttons('[data-tab]').forEach((b, i) => b.classList.toggle('on', n === i))
  }
  buttons('[data-tab]').forEach((b, i) => (b.onclick = () => tab(i)))
  buttons('[data-theorem]').forEach((b, i) => (b.onclick = () => theorem(i)))
  const inputs = Array.from(host.querySelectorAll<HTMLInputElement>('.nums input'))
  const [prime, cap] = host.querySelectorAll('select')
  let choice = 2
  function compare() {
    if (inputs.some((i) => !i.value || !i.validity.valid)) {
      el('[data-summary]').textContent = 'Use integers from −99 to 99.'
      el('[data-probes]').replaceChildren()
      el('[data-detail]').replaceChildren()
      return
    }
    const p = +prime.value,
      H = +cap.value,
      h = Math.ceil(H / 2)
    const a: Matrix = [1, 0, 0, 1],
      b: Matrix = [1, +inputs[0].value, +inputs[1].value, +inputs[2].value]
    const linear = chartProbes(a, b, p, H, 1),
      sq = chartProbes(a, b, p, H, 2)
    const result = (j: number, matched: boolean) =>
      `<div class="line"><b class="${matched ? 'good' : 'bad'}">${matched ? 'Same' : 'Distinct'}</b> ${j === 1 ? 'Bilinear' : 'Biquadratic'} · ${stateCount(p, 4, j === 1 ? H : h).toString()} states</div>`
    el('[data-ref]').innerHTML = Array.from({ length: H + 1 }, (_, s) => {
      const count = stateCount(p, 4, H, s),
        bits = (count - 1n).toString(2).length
      return `<div class="line">s = ${s}<div class="meter"><i style="width:${(100 * bits) / Math.ceil(4 * H * Math.log2(p))}%"></i></div> ${count} · ${bits} bits</div>`
    }).join('')
    el('[data-summary]').innerHTML =
      result(
        1,
        linear.every((t) => t.left === t.right),
      ) +
      result(
        2,
        sq.every((t) => t.left === t.right),
      ) +
      `<p>The square sees ${h} of ${H} levels. State counts cover all 2 × 2 integer matrices up to a common unit at the effective precision.</p>`
    el('[data-probes]').innerHTML = sq
      .map(
        (t, i) =>
          `<button class="line ${choice === i ? 'on' : ''}" data-case="${i}">${i + 1} · x = (${t.x}) · y = (${t.y}) &nbsp; <b class="${t.left === t.right ? 'good' : 'bad'}">${t.left === t.right ? 'square agrees' : 'square differs'}</b></button>`,
      )
      .join('')
    buttons('[data-case]').forEach(
      (b, i) =>
        (b.onclick = () => {
          choice = i
          compare()
          buttons('[data-case]')[i].focus()
        }),
    )
    const t = sq[choice],
      q = linear[choice]
    const terms = b.map((v, i) => v * t.x[Math.floor(i / 2)] * t.y[i % 2])
    el('[data-detail]').innerHTML =
      `<svg viewBox="0 0 400 130" role="img" aria-label="Four contributions sum to ${t.B}, then square to ${t.B * t.B}">${terms.map((v, i) => `<path d="M${50 + 100 * i} 34 L146 91" stroke="${v ? '#67ebce' : '#49617c'}" fill="none"/><text x="${50 + 100 * i}" y="26" text-anchor="middle" fill="#c4dbef">${v}</text>`).join('')}<rect x="99" y="78" width="94" height="38" rx="7" fill="#214957"/><text x="146" y="102" fill="#bcffe9" text-anchor="middle">${t.B}</text><text x="207" y="102" fill="#ffcb86">square → ${t.B * t.B}</text></svg><div class="step">Capped readings (A, B)<br>Linear in each slot · (${q.left}, ${q.right})<br>Squared · (${t.left}, ${t.right})</div>`
  }
  for (const i of [...inputs, prime, cap]) i.oninput = compare
  el('[data-reset]').onclick = () => {
    inputs.forEach((i) => (i.value = i.defaultValue))
    prime.value = cap.value = '2'
    choice = 2
    compare()
  }
  const signs = [1, 1, -1],
    depth = host.querySelector<HTMLInputElement>('[type=range]')!
  let removed = 0
  function grid() {
    const n = +depth.value,
      { order, distance, lost } = cycles(signs, removed, n)
    el('[data-signs]').innerHTML = signs
      .map((s, i) => `<button data-s>Column ${i} · ${s > 0 ? '+1' : '−1'}</button>`)
      .join('')
    buttons('[data-s]').forEach(
      (b, i) =>
        (b.onclick = () => {
          signs[i] *= -1
          grid()
          buttons('[data-s]')[i].focus()
        }),
    )
    el('[data-grid]').innerHTML = lost
      .map(
        (v, i) =>
          `<button class="${v ? 'pick' : 'done'}"><small>${coord(i)}</small>${i === removed ? 'Removed' : v ? 'Lost at ' + distance[i] : 'Live'}</button>`,
      )
      .join('')
    buttons('[data-grid] button').forEach(
      (b, i) =>
        (b.onclick = () => {
          removed = i
          grid()
          buttons('[data-grid] button')[i].focus()
        }),
    )
    el('output').textContent = 'Depth ' + n + ' / 8'
    el('[data-routes]').innerHTML = order
      .map(
        (row) =>
          `<div class="path">${row.map((i) => `<span class="${removed === i ? 'cut' : lost[i] ? 'hit' : ''}">${coord(i)}</span>`).join(' → ')} ↺</div>`,
      )
      .join('')
    el('[data-limit]').innerHTML =
      `<div class="step">${lost.filter(Boolean).length} / 9 affected · ${order.length} cycle(s)</div><p>${order.length === 1 ? 'By depth eight the loss reaches all nine cells. The excess then doubles every step. The restricted rate is at least 1/3 + 1/256.' : 'An intact loop remains. Its rate is 1/3, the same as the full grid.'}</p>`
  }
  depth.oninput = grid
  el('[data-prev]').onclick = () => {
    depth.stepDown()
    grid()
  }
  el('[data-next]').onclick = () => {
    depth.stepUp()
    grid()
  }
  let word = '0101'
  function bits() {
    const { steps, d, period, least, essential } = wordState(word)
    el('[data-bits]').innerHTML = Array.from(
      word,
      (s, i) =>
        `<button aria-label="Digit ${i + 1} is ${s}" class="${s === '1' ? 'on' : ''}">${s}</button>`,
    ).join('')
    buttons('[data-bits] button').forEach(
      (b, i) =>
        (b.onclick = () => {
          word = word.slice(0, i) + (word[i] === '1' ? '0' : '1') + word.slice(i + 1)
          bits()
          buttons('[data-bits] button')[i].focus()
        }),
    )
    buttons('[data-append]')[0].disabled = word.length === 12
    buttons('[data-pop]')[0].disabled = word.length === 1
    el('[data-digits]').innerHTML =
      `<div class="step">d ← 2d + bit<br>0 → ${steps.map((x) => x.d).join(' → ')}</div><p>The repeating binary fraction is ${d}/${period}. ${essential ? 'Both symbols occur. Every proper coordinate restriction loses the full rate.' : 'A constant word leaves an intact three-cell witness.'}</p>`
    el('[data-bars]').innerHTML = ['Full grid', 'Positive cycle', 'Negative cycle']
      .map((s, i) => {
        const num = period + 3 * [0, d, period - d][i]
        return `<div class="line">${s}<div class="meter"><i style="width:${(100 * num) / (4 * period)}%"></i></div>${fraction(num, 3 * period)}</div>`
      })
      .join('')
    el('[data-lift]').innerHTML =
      `<p>Starting at the first bit, the positive cycle adds ${d}/${period} to 1/3. Rotate the word to change its starting point.</p><div class="step">One fixed tensor · ${9 * word.length} coordinates<br>Least rotation · ${least}<br>Positive rate · ${fraction(period + 3 * parseInt(least, 2), 3 * period)}</div><p>The fixed tensor observes every starting phase and takes the minimum.</p>`
  }
  el('[data-append]').onclick = () => {
    if (word.length < 12) word += '0'
    bits()
  }
  el('[data-pop]').onclick = () => {
    if (word.length > 1) word = word.slice(0, -1)
    bits()
  }
  el('[data-rotate]').onclick = () => {
    word = word.slice(1) + word[0]
    bits()
  }
  el('[data-flip]').onclick = () => {
    word = Array.from(word, (c) => (c === '1' ? '0' : '1')).join('')
    bits()
  }
  const trits = [0, 1, 2, 1, 0, 2, 2, 1, 0],
    points: Pair[] = [
      [1, 0],
      [0, 1],
      [1, 1],
    ]
  let odd = 1,
    pick = 8,
    dx = 0,
    dy = 0
  function nine() {
    const polynomial = (v: number) => interpolate(trits.map((t) => [v, 2, 0][t]))
    const C = polynomial(odd)
    el('[data-nine]').innerHTML = trits
      .map(
        (t, i) =>
          `<button class="${pick === i ? 'pick' : t === 0 ? 'done' : ''}"><small>${points[Math.floor(i / 3)].join('')} × ${points[i % 3].join('')}</small>${t}</button>`,
      )
      .join('')
    buttons('[data-nine] button').forEach(
      (b, i) =>
        (b.onclick = () => {
          trits[i] = (trits[i] + 1) % 3
          pick = i
          dx = dy = 0
          nine()
          buttons('[data-nine] button')[i].focus()
        }),
    )
    el('[data-coef]').innerHTML = C.map(
      (v, i) =>
        `<button disabled><small>C${Math.floor(i / 3) + 1}${(i % 3) + 1}</small>${v}</button>`,
    ).join('')
    el('[data-odd]').textContent = 'Use ' + (4 - odd) + ' for odd values'
    const x: Pair = [...points[Math.floor(pick / 3)]],
      y: Pair = [...points[pick % 3]]
    x[0] += dx
    y[1] += dy
    const val = biquad(C, x, y),
      alt = biquad(polynomial(4 - odd), x, y)
    el('[data-recheck]').textContent =
      `x = (${x}), y = (${y}) · values ${val} and ${alt} · costs ${capped(val, 2, 2)} and ${capped(alt, 2, 2)}`
  }
  el('[data-odd]').onclick = () => {
    odd = 4 - odd
    nine()
  }
  el('[data-liftx]').onclick = () => {
    dx = (dx + 2) % 8
    nine()
  }
  el('[data-lifty]').onclick = () => {
    dy = (dy + 2) % 8
    nine()
  }
  el('[data-zero]').onclick = () => {
    dx = dy = 0
    nine()
  }
  nine()
  tab(0)
  compare()
  grid()
  bits()
}
