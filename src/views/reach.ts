import { imageSizes, outputGrid, type ZM } from '../algebra/exact.ts'

export function sizeTable(a: ZM, p: number, k: number) {
  const rows = imageSizes(a, p, k)
  return (
    '<details class="sizeProof"><summary>Linear image · ' +
    rows.at(-1)!.image +
    ' outputs mod ' +
    rows.at(-1)!.modulus +
    '</summary><p>At depth k, a factor of order e contributes p raised to max(k − e, 0) choices. Multiply these counts. Divide the number of inputs by that product to count inputs per reachable output.</p><table><thead><tr><th>Mod</th><th>Outputs</th><th>Inputs each</th></tr></thead><tbody>' +
    rows
      .map(
        (r) =>
          '<tr><td>' + r.modulus + '</td><td>' + r.image + '</td><td>' + r.perOutput + '</td></tr>',
      )
      .join('') +
    '</tbody></table></details>'
  )
}

export function showGrid(
  host: HTMLElement,
  t: bigint[],
  p: number,
  k: number,
  z: bigint[],
  x: bigint[],
  y: bigint[],
  setDepth: (k: number) => void,
  use: (x: number[], y: number[]) => void,
) {
  const levels = imageSizes([t.slice(0, 4), t.slice(4)], p, 8).filter((r) => r.modulus <= 16n)
  const current = levels.find((r) => r.k === k)
  host.innerHTML =
    '<label>Which outputs survive?</label><p>Compare independent inputs with the restriction x = y. Each square represents one output z.</p><div class="curveflex">' +
    levels
      .map(
        (r) =>
          '<button data-depth="' +
          r.k +
          '" aria-pressed="' +
          (r.k === k) +
          '" class="' +
          (r.k === k ? 'on' : '') +
          '">mod ' +
          r.modulus +
          '</button>',
      )
      .join('') +
    '</div>'
  host
    .querySelectorAll<HTMLButtonElement>('[data-depth]')
    .forEach((b) => (b.onclick = () => setDepth(Number(b.dataset.depth))))
  if (!current) {
    host.insertAdjacentHTML(
      'beforeend',
      '<p>Enumeration stops at modulus 16. Choose a smaller depth above. Smith counts remain exact at the selected depth.</p>',
    )
    return
  }
  const q = Number(current.modulus)
  const { cells, independent, diagonal } = outputGrid(t, q)
  const target = z.map((a) => (Number(a % current.modulus) + q) % q)
  const here = target[0] + target[1] * q
  const pair = (v: number[]) => '(' + v.join(', ') + ')'
  const type = (c: (typeof cells)[number]) => (c.equal ? 'both' : c.pairs ? 'only' : 'none')
  const label = (c: (typeof cells)[number]) =>
    pair(c.z) + ' · ' + c.pairs + ' ordered pairs · ' + c.equal + ' equal pairs'
  const shared = cells.findIndex((c) => c.pairs && !c.equal)
  host.insertAdjacentHTML(
    'beforeend',
    '<div class="reachLayout"><div><div class="reachGrid" style="--q:' +
      q +
      '"><span>z₁</span>' +
      Array.from({ length: q }, (_, i) => '<span>' + i + '</span>').join('') +
      cells
        .map(
          (c, i) =>
            (i % q ? '' : '<span>' + c.z[1] + '</span>') +
            '<button class="' +
            type(c) +
            (i === here ? ' liveOutput' : '') +
            '" aria-label="' +
            label(c) +
            '" title="' +
            label(c) +
            '" data-cell="' +
            i +
            '">' +
            (c.equal ? '●' : c.pairs ? '◆' : '–') +
            '</button>',
        )
        .join('') +
      '</div><small>z₀ across · z₁ down · white marks T(x,y) · arrow keys move</small></div><div><div class="vline"><b>T((' +
      x.join(', ') +
      '), (' +
      y.join(', ') +
      ')) ≡ ' +
      pair(target) +
      ' mod ' +
      q +
      '</b></div><div class="reachCounts"><span>Linear span <b>' +
      current.image +
      '</b></span><span>Independent <b>' +
      independent +
      '</b></span><span>Equal <b>' +
      diagonal +
      '</b></span></div><p><b class="both">● Equal possible</b> &nbsp; <b class="only">◆ Independent only</b> &nbsp; – Unreachable</p><div class="curveflex"><button data-now>Current output</button>' +
      (shared >= 0 ? '<button data-gap>Find a difference</button>' : '') +
      '</div><div class="cellRead" aria-live="polite"></div><details><summary>Why three counts?</summary><p>The output flattening accepts four arbitrary coefficients. Its linear image can be counted from Smith factors. Independent inputs require coefficients xᵢyⱼ. Equal inputs further require x = y. The grid checks all ' +
      q ** 4 +
      ' ordered pairs, including ' +
      q * q +
      ' equal pairs, modulo ' +
      q +
      '. These are finite checks for this tensor at this precision.</p></details></div></div>',
  )
  const buttons = host.querySelectorAll<HTMLButtonElement>('[data-cell]')
  const read = host.querySelector<HTMLElement>('.cellRead')!
  function inspect(i: number) {
    const cell = cells[i]
    buttons.forEach((b, j) => {
      b.setAttribute('aria-pressed', String(i === j))
      b.tabIndex = i === j ? 0 : -1
    })
    read.innerHTML =
      '<b>z = ' +
      pair(cell.z) +
      ' mod ' +
      q +
      '</b><p>' +
      cell.pairs +
      ' ordered · ' +
      cell.equal +
      ' equal</p>'
    if (!cell.witness) {
      read.insertAdjacentHTML('beforeend', 'No input pair produces this output.')
      return
    }
    const [x, y] = cell.witness
    const add = (text: string, a: number[], b: number[]) => {
      const button = document.createElement('button')
      button.textContent = text
      button.onclick = () => use(a, b)
      read.append(button)
    }
    add('Use x = ' + pair(x) + ' and y = ' + pair(y), x, y)
    if (cell.diagonal) add('Use x = y = ' + pair(cell.diagonal), cell.diagonal, cell.diagonal)
    else
      read.insertAdjacentHTML(
        'beforeend',
        '<p>None of the ' + q * q + ' equal pairs gives this output.</p>',
      )
  }
  buttons.forEach((b, i) => {
    b.onclick = () => inspect(i)
    b.onkeydown = (e) => {
      const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -q, ArrowDown: q }[e.key]
      if (!step) return
      e.preventDefault()
      const j = i + step
      if (!buttons[j] || (Math.abs(step) === 1 && Math.floor(i / q) !== Math.floor(j / q))) return
      inspect(j)
      buttons[j].focus()
    }
  })
  host.querySelector<HTMLButtonElement>('[data-now]')!.onclick = () => inspect(here)
  if (shared >= 0)
    host.querySelector<HTMLButtonElement>('[data-gap]')!.onclick = () => inspect(shared)
  inspect(here)
}
