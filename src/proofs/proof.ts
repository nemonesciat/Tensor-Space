import { apply, transpose, product, type M, type V } from '../algebra/spaces.ts'
const add = (a: V, b: V) => a.map((x, i) => x + b[i])
export function formExample(a: number, x: V, shear: boolean, t: number) {
  // Leading two coordinates of the ordered observation experiment.
  const M = [
      [2, 2 + a],
      [2 - a, 2],
    ],
    B = transpose(M)
  const D = shear
    ? [
        [0, 1],
        [0, 0],
      ]
    : [
        [1, 0],
        [0, 1],
      ]
  const flow = shear
    ? [
        [1, t],
        [0, 1],
      ]
    : [
        [Math.exp(t), 0],
        [0, Math.exp(t)],
      ]
  const alpha = apply(B, x),
    X = apply(D, x)
  const d = M[0][1] - M[1][0]
  const interior = [-d * X[1], d * X[0]]
  const C = product(M, D)
  const exact = add(apply(C, x), apply(transpose(C), x))
  const lie = add(apply(B, X), apply(transpose(D), alpha))
  const pullback = apply(transpose(flow), apply(B, apply(flow, x)))
  return { M, alpha, d, interior, exact, lie, pullback, flow, q: alpha[0] * x[0] + alpha[1] * x[1] }
}
export function proof(host: HTMLElement) {
  host.innerHTML = `<summary>Proof experiment &nbsp; · &nbsp; What did the diagonal lose?</summary>
 <p>Arithmetic Tensor Geometry · Observation experiments · Theorem G, ordered slots. Restrict the example to its first two coordinates. Change the integer a to move between the original matrix (0) and the ordered perturbation (1).</p>
 <div class="curveflex"><span>a</span><input aria-label="Alternating coefficient" type="range" min="-3" max="3" value="1"><span>x</span><input aria-label="First coordinate" type="range" min="-3" max="3" value="1"><span>y</span><input aria-label="Second coordinate" type="range" min="-3" max="3" value="2"><select aria-label="Vector field"><option>Radial flow</option><option>Shear flow</option></select></div>
 <div class="curveflex">Flow time <input aria-label="Flow time" type="range" min="-60" max="60" value="25" class="grow"></div>
 <div class="proofoutput"></div>`
  const [coef, first, second, time] = host.querySelectorAll('input')
  const field = host.querySelector('select')!
  const out = host.querySelector('.proofoutput')!
  const fmt = (x: number) => String(+x.toFixed(4))
  const vec = (x: V) => '(' + x.map(fmt).join(', ') + ')'
  function update() {
    const a = +coef.value,
      x = [+first.value, +second.value],
      t = +time.value / 100,
      shear = !!field.selectedIndex
    const { M, alpha, d, interior, exact, lie, pullback, flow, q } = formExample(a, x, shear, t)
    const point = (p: V) => [140 + 14 * p[0], 110 - 14 * p[1]]
    const line = (p: V, r: V, col: string) =>
      '<polyline points="' +
      point(p).join(',') +
      ' ' +
      point(r).join(',') +
      '" stroke="' +
      col +
      '" stroke-width="1.3"/>'
    let grid = ''
    for (let i = -3; i <= 3; i++)
      for (const swap of [false, true]) {
        const p = swap ? [i, -3] : [-3, i],
          r = swap ? [i, 3] : [3, i]
        grid += line(p, r, '#43556c') + line(apply(flow, p), apply(flow, r), '#52d9c8')
      }
    const y = apply(flow, x)
    const dot = (p: V, col: string) =>
      '<circle cx="' + point(p)[0] + '" cy="' + point(p)[1] + '" r="4" fill="' + col + '"/>'
    const h = 0.0001
    const plus = formExample(a, x, shear, h),
      minus = formExample(a, x, shear, -h)
    const diff = plus.pullback.map((v, i) => (v - minus.pullback[i]) / (2 * h))
    out.innerHTML = `<div class="mini">
 <div class="beam"><label>1 · Compare slots</label><div class="formula">M = [ 2 &nbsp; ${M[0][1]} | ${M[1][0]} &nbsp; 2 ]</div>
 <p>a = ${a}, v = ${vec(x)}. The vertical line separates rows.</p>
 <div class="formula">vᵀMv = 2(x + y)² = ${q}</div>
 <p>Expand the two off-diagonal terms. The axy and −ayx contributions cancel for every v. Ordered inputs still read e₁ᵀMe₂ = ${2 + a} and e₂ᵀMe₁ = ${2 - a}.</p>
 <p>Modulo 2, rank M = ${a % 2 ? 2 : 0}. The diagonal readout vanishes for every a.</p></div>
 <div class="beam"><label>2 · Antisymmetrize</label><div class="formula">α = vᵀM dv</div>
 <p>Coefficients of dx and dy at v are ${vec(alpha)}.</p>
 <div class="formula">dα = ${d} dx ∧ dy</div>
 <p>∂ₓαᵧ − ∂ᵧαₓ = ${2 + a} − (${2 - a}) = 2a. The signed integral around the counterclockwise unit square equals ${d}.</p>
 <p>Over the reals, divide by two to recover a. Modulo 2 the derivative coefficient vanishes even for odd a. The ordered slots still distinguish parity.</p></div>
 <div class="beam"><label>3 · Pull back along a flow</label>
 <svg viewBox="0 0 280 220" style="width:100%;max-height:190px" aria-label="Initial and transported coordinate grids">${grid + line(x, y, '#ffc174') + dot(x, '#fff') + dot(y, '#ffc174')}</svg>
 <p>X = ${shear ? '(y, 0)' : '(x, y)'}, t = ${fmt(t)}. Gold marks Φₜ(v) = ${vec(y)}. The pulled-back one-form at v has coefficients ${vec(pullback)}.</p></div></div>
 <p class="formula">ℒ<sub>X</sub>α = ι<sub>X</sub>dα + d(ι<sub>X</sub>α) = ${vec(interior)} + ${vec(exact)} = ${vec(lie)}</p>
 <p>Cartan’s formula splits the Lie derivative into insertion and differentiation. For X(v) = Dv, differentiating Φₜ*α at zero gives (MᵀD + DᵀMᵀ)v. A centred difference at ±0.0001 gives ${vec(diff)}. The slider changes the finite pullback. The derivative here is always at zero.</p>`
  }
  host.oninput = update
  field.onchange = update
  update()
}
// A monomial is stored as a sorted list of scalar factors and a canonical wedge.
// Retain separate signed paths so opposite contributions remain visible.
export type Term = { coeff: number; factors: number[]; legs: number[] }
export function exterior(t: Term): Term[] {
  return t.factors.flatMap((j, n) => {
    if (t.legs.includes(j)) return []
    const swaps = t.legs.filter((i) => i < j).length
    return [
      {
        coeff: t.coeff * (-1) ** swaps,
        factors: t.factors.filter((_, i) => i !== n),
        legs: [...t.legs, j].sort((a, b) => a - b),
      },
    ]
  })
}
export function formPaths(p: number) {
  const start = { coeff: 1, factors: [1, 2, 3, 4], legs: [1, 3, 2, 4].slice(0, p).sort() }
  const first = exterior(start)
  return { start, first, second: first.map(exterior) }
}
export function pathViewer(host: HTMLElement) {
  const term = (t: Term) =>
    (t.coeff < 0 ? '−' : '+') +
    ' ' +
    t.factors.map((i) => 'x<sub>' + i + '</sub>').join('') +
    ' ' +
    t.legs.map((i) => 'dx<sub>' + i + '</sub>').join(' ∧ ')
  host.innerHTML =
    '<summary>Exterior derivative &nbsp; · &nbsp; Why does d² vanish?</summary><p>Choose the degree p in four coordinates. Follow a term to see which indices exchange places.</p><select aria-label="Degree"><option>0 · function</option><option selected>1 · one-form</option><option>2 · two-form</option><option>3 · three-form</option><option>4 · top form</option></select><div></div>'
  const sel = host.querySelector('select')!,
    out = host.querySelector('div')!
  function paint() {
    const { start, first, second } = formPaths(sel.selectedIndex)
    const all = second.flat()
    const key = (t: Term) => t.legs.join('')
    out.innerHTML =
      '<p class="formula">ω = ' +
      term(start).slice(2) +
      '</p><p>Differentiate a scalar factor xⱼ, put dxⱼ on the left and reorder. Each crossing changes the sign. A repeated differential kills the term.</p><div class="mini">' +
      first
        .map(
          (t, i) =>
            '<div class="beam"><label>Term ' +
            (i + 1) +
            ' of dω</label>' +
            term(t) +
            '<p>Apply d again</p>' +
            (second[i]
              .map(
                (u) =>
                  '<button class="pathterm" data-key="' + key(u) + '">' + term(u) + '</button>',
              )
              .join('') || '0') +
            '</div>',
        )
        .join('') +
      '</div><p class="formula">d²ω = ' +
      (all.length ? all.length + ' signed terms = ' : '') +
      '0</p><p>' +
      (all.length
        ? 'Hover or focus a signed term to find its cancelling partner. In general, mixed derivatives of smooth coefficients commute while the two inserted differentials anticommute.'
        : 'There are too few unused directions for two insertions.') +
      '</p>'
    const buttons = out.querySelectorAll<HTMLButtonElement>('.pathterm')
    for (const b of buttons) {
      const highlight = (on: boolean) =>
        buttons.forEach((other) =>
          other.classList.toggle('on', on && b.dataset.key === other.dataset.key),
        )
      b.onmouseenter = b.onfocus = () => highlight(true)
      b.onmouseleave = b.onblur = () => highlight(false)
    }
  }
  sel.onchange = paint
  paint()
}
