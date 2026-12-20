import { spheres, sphereSettings } from './sphere-ui.ts'
import { proof, pathViewer } from '../proofs/proof.ts'
import { bundleView } from '../geometry/deviation.ts'
import { signs } from '../geometry/curvature.ts'
import {
  entry,
  sectional,
  contract,
  combine,
  decompose,
  edit,
  pairs,
  preset,
  initial,
  range,
  validateCurve,
  type Matrix,
} from '../geometry/curvature.ts'
const $ = (id: string) => document.getElementById(id)!
const f = (x: number) => (Math.abs(x) < 1e-12 ? '0' : String(+x.toPrecision(4)))
const names = ['Weyl', 'Trace-free Ricci term', 'Scalar term']
const help = [
  'The part with all metric traces zero. It changes sectional curvature without contributing to Ricci.',
  'The part built from E = Ric − (S/4)g. Its Ricci contraction is E.',
  'The constant-curvature part. Every coordinate plane contributes S/12.',
]
const pair = (i: number) => pairs[i].map((x) => x + 1).join('')
const label = (xs: number[]) => xs.map((x) => x + 1).join('')
function shade(x: number, scale: number) {
  return x
    ? 'rgba(' +
        (x > 0 ? '41,197,173' : '246,135,78') +
        ',' +
        (0.13 + (0.57 * Math.abs(x)) / scale) +
        ')'
    : '#0b1421'
}
function sectionPlot(m: Matrix, sum: Matrix, idx: number[], angle: number, spatial = false) {
  const i = idx[0],
    j = i === idx[1] ? range.find((x) => x !== i)! : idx[1]
  const k = [idx[2], idx[3], ...range].find((x) => x !== i && x !== j)!
  const K = (a: Matrix, t: number) => sectional(a, i, j, k, (t * Math.PI) / 180)
  const degrees = Array.from({ length: 181 }, (_, n) => n)
  const limit = Math.max(1e-10, ...degrees.flatMap((n) => [Math.abs(K(m, n)), Math.abs(K(sum, n))]))
  const x = (n: number) => 24 + n * 4
  const y = (v: number) => 92 - (75 * v) / limit
  const points = (a: Matrix) => degrees.map((n) => x(n) + ',' + y(K(a, n))).join(' ')
  const description =
    'Rotate e' +
    (i + 1) +
    ' toward e' +
    (k + 1) +
    ' while holding e' +
    (j + 1) +
    ' fixed. At 180° the plane is the same with reversed orientation.'
  const text = (n: number) => n + '°  ·  Full ' + f(K(m, n)) + '  ·  Selected ' + f(K(sum, n))
  const read = (n: number) => {
    const cursor = $('cursor')
    cursor.setAttribute('transform', 'translate(' + x(n) + ' 0)')
    $('pointK').setAttribute('cy', String(y(K(sum, n))))
    $('valueK').textContent = text(n)
  }
  const html = `<article class="wide"><div class="curveflex"><h3 class="grow">Sectional curvature through a rotating plane</h3><span id="valueK" class="chip">${text(angle)}</span></div>
 <p>${description} ${spatial ? 'The plot stays in the spatial frame. Direction 4 is timelike and its covariant diagonal entries have the opposite sign from sectional curvature.' : 'Choose the first pair above to change the plane. The next distinct direction sets the turn.'}</p>
 <div class="curveflex"><span class="formula">K(θ) = R(u, e${j + 1}, u, e${j + 1})</span><span>u = cos θ e${i + 1} + sin θ e${k + 1}</span><div class="grow"></div><span style="color:#ffbc72">┄ Full</span><span style="color:#66e5cc">━ Selected</span></div>
 <svg viewBox="0 0 768 201" style="display:block;width:100%;max-height:255px" role="img" aria-label="Sectional curvature between zero and 180 degrees">
 <path d="M24 17H744 M24 92H744 M24 167H744" stroke="#40556a" fill="none"/>
 ${[0, 45, 90, 135, 180].map((n) => '<text x="' + x(n) + '" y="192" fill="#bcccdc" text-anchor="middle">' + n + '°</text>').join('')}
 <polyline points="${points(sum)}" stroke="#66e5cc" stroke-width="3" fill="none"/>
 <polyline points="${points(m)}" stroke="#ffbc72" stroke-dasharray="6 6" stroke-width="2" fill="none"/>
 <g id="cursor" transform="translate(${x(angle)} 0)"><path d="M0 8V174" stroke="#b9c9d8"/><circle id="pointK" cy="${y(K(sum, angle))}" r="5" fill="white"/></g></svg>
 <input style="width:100%" id="angleK" aria-label="Angle of plane" type="range" min="0" max="180" value="${angle}">
 <small>Vertical range ±${f(limit)} · centre line 0</small></article>`
  return { html, read }
}

function installTips() {
  const tip = document.createElement('div')
  tip.className = 'ts-tip'
  tip.hidden = true
  tip.setAttribute('role', 'tooltip')
  document.body.append(tip)
  let owner: HTMLElement | null = null
  function hide() {
    tip.hidden = true
    owner = null
    document
      .querySelectorAll('.wireidx.hot,.port.hot,.cgrid .mark,.cgrid .lit')
      .forEach((e) => e.classList.remove('hot', 'mark', 'lit'))
  }
  function show(e: Event) {
    const node = (e.target as Element)?.closest<HTMLElement>('[data-tip]')
    if (!node || node === owner) return
    hide()
    owner = node
    tip.textContent = node.dataset.tip!
    tip.hidden = false
    const r = node.getBoundingClientRect()
    tip.style.left = Math.max(6, Math.min(innerWidth - tip.offsetWidth - 8, r.left)) + 'px'
    tip.style.top =
      (r.bottom + tip.offsetHeight + 12 < innerHeight
        ? r.bottom + 7
        : Math.max(5, r.top - tip.offsetHeight - 7)) + 'px'
    const wire = node.dataset.wire
    if (wire)
      document.querySelectorAll('[data-wire="' + wire + '"]').forEach((t) => t.classList.add('hot'))
    const cells = node.dataset.cells?.split(' ') || []
    for (const code of cells) {
      document
        .querySelectorAll('[data-cell="' + code + '"]')
        .forEach((t) => t.classList.add('mark'))
      document
        .querySelectorAll('[data-axis="r' + code[0] + '"],[data-axis="c' + code[1] + '"]')
        .forEach((t) => t.classList.add('lit'))
    }
  }
  document.addEventListener('pointerover', show)
  document.addEventListener('focusin', show)
  document.addEventListener('pointerout', hide)
  document.addEventListener('focusout', hide)
  document.addEventListener('click', hide)
  document.addEventListener('scroll', hide, true)
  window.addEventListener('blur', hide)
  const tips: Record<string, string> = {
    spaces: 'Compare the same open chain of maps in different spaces.',
    network: 'Connect outputs to inputs. A repeated upper and lower index is summed.',
    curvature: 'Explore a four-dimensional algebraic curvature tensor, independent of the network.',
    compare: 'Overlay samples of the original geometry in grey.',
    config: 'Change the basis P or the symmetric form g used for the metric pullback.',
    timeline: 'Follow the maps in wire order. Stage zero is the identity.',
    sync: 'Orbit and zoom the linked projections together.',
    play: 'Animate wire direction. The dots do not encode magnitude.',
    save: 'Save the network, spaces and curvature experiment together as JSON.',
    map: 'Add a linear transformation with one input and one output.',
    dual: 'Add a linear functional. Pairing with a vector produces a scalar.',
    vector: 'Add a vector with one upper index.',
    scalar: 'A scalar has no free indices.',
  }
  for (const [id, t] of Object.entries(tips)) $(id).dataset.tip = t
}
export function curveLab(remember: () => void) {
  installTips()
  proof($('proof'))
  pathViewer($('exterior'))
  const spherePrefs = sphereSettings()
  const prefs = { light: true, progress: 560 }
  const mode = $('geometryMode') as HTMLSelectElement
  mode.onchange = () => {
    remember()
    state.lorentz = mode.selectedIndex === 1
    render()
  }
  let angle = 30
  let state = initial()
  const root = $('curvecontent')
  function activate(open: boolean) {
    state.open = open
    document.body.classList.toggle('curving', open)
    $('curvelab').hidden = !open
    $('curvature').classList.toggle('on', open)
    if (open) {
      ;($('settings') as HTMLDialogElement).close()
      render()
    }
  }
  function render() {
    const { m, indices: idx, layers, lorentz } = state
    mode.selectedIndex = Number(lorentz)
    const g = signs(lorentz)
    const { parts, scalar } = decompose(m, lorentz)
    const sum = combine((i, j) =>
      layers.every(Boolean) ? m[i][j] : parts.reduce((s, t, n) => s + (layers[n] ? t[i][j] : 0), 0),
    )
    const ric = contract(sum, lorentz),
      S = range.reduce((s, i) => s + g[i] * ric[i][i], 0)
    const scale = Math.max(1e-15, ...[m, sum, ...parts].flat(2).map(Math.abs))
    const get = (a: Matrix) => entry(a, idx[0], idx[1], idx[2], idx[3])
    const find = (a: number, b: number) =>
      pairs.findIndex(([i, j]) => i === Math.min(a, b) && j === Math.max(a, b))
    const row = find(idx[0], idx[1]),
      col = find(idx[2], idx[3])
    function grid(a: Matrix, title: string, small = false) {
      let html =
        '<div class="cgrid" style="grid-template-columns:' +
        (small ? '' : '28px ') +
        'repeat(6,minmax(0,1fr))">'
      if (!small)
        html +=
          '<span>ij</span>' +
          pairs
            .map(
              (_, j) =>
                '<span data-axis="c' +
                j +
                '" data-tip="Second oriented plane, indices k and l. Swapping them reverses the sign.">' +
                pair(j) +
                '</span>',
            )
            .join('')
      a.forEach((r, i) => {
        if (!small)
          html +=
            '<span data-axis="r' +
            i +
            '" data-tip="First oriented plane, indices i and j. Swapping them reverses the sign.">' +
            pair(i) +
            '</span>'
        r.forEach((x, j) => {
          const text =
            title +
            ' ' +
            pair(i) +
            pair(j) +
            ' = ' +
            f(x) +
            '. ' +
            (i === j
              ? 'Covariant diagonal entry for plane ' + pair(i) + '.'
              : 'Couples planes ' +
                pair(i) +
                ' and ' +
                pair(j) +
                '. Exchanging the two pairs preserves the value.') +
            ' Select to inspect.'
          html +=
            '<button class="' +
            (row === i && col === j ? 'picked' : '') +
            '" data-cell="' +
            i +
            j +
            '" data-cells="' +
            i +
            j +
            '" aria-label="' +
            text +
            '" data-tip="' +
            text +
            '" style="background:' +
            shade(x, scale) +
            '">' +
            f(x) +
            '</button>'
        })
      })
      return html + '</div>'
    }
    const terms = (j: number, l: number) => range.map((i) => g[i] * entry(sum, i, j, i, l))
    const traceCells = (j: number, l: number) =>
      range
        .filter((i) => i !== j && i !== l)
        .map((i) => '' + find(i, j) + find(i, l))
        .join(' ')
    const ricScale = Math.max(1e-15, ...ric.flat().map(Math.abs))
    const contraction =
      '<div class="cgrid" style="grid-template-columns:repeat(4,1fr)">' +
      ric
        .map((r, j) =>
          r
            .map((x, l) => {
              const text =
                'Ric ' +
                label([j, l]) +
                ' = ' +
                terms(j, l).map(f).join(' + ') +
                ' = ' +
                f(x) +
                '. The first and third slots run together. Select to inspect the four summands.'
              return (
                '<button data-ric="' +
                j +
                l +
                '" data-cells="' +
                traceCells(j, l) +
                '" data-tip="' +
                text +
                '" style="background:' +
                shade(x, ricScale) +
                '">' +
                f(x) +
                '</button>'
              )
            })
            .join(''),
        )
        .join('') +
      '</div>'
    const valid = row >= 0 && col >= 0,
      dependent = valid && Math.min(row, col) === 2 && Math.max(row, col) === 3
    const total = Math.max(1e-15, ...parts.map((a) => Math.abs(get(a))))
    const j = idx[1],
      l = idx[3]
    const plot = sectionPlot(m, sum, lorentz ? [0, 1, 2, 1] : idx, angle, lorentz)
    root.innerHTML = `
 <article class="wide" id="sphereLab"></article>
 ${lorentz ? '<article class="wide" id="bundles"></article>' : ''}
 <article><label>Covariant curvature · Λ²</label><h3>${layers.every(Boolean) ? 'Riemann tensor' : 'Selected sum'} on six coordinate planes</h3>
 <div class="curveflex">${names.map((name, n) => '<button data-layer="' + n + '" aria-pressed="' + layers[n] + '" class="' + (layers[n] ? 'on' : '') + '" data-tip="' + help[n] + '">' + (layers[n] ? '✓ ' : '') + name + '</button>').join('')}<button id="allparts">All</button></div>
 ${grid(sum, 'Selected')}
 <p>Rows give ij, columns give kl. Teal is positive, amber negative. Select any cell or choose all four indices below.</p>
 <div class="curveflex"><span class="formula">R</span>${idx.map((x, i) => '<select aria-label="Index ' + 'ijkl'[i] + '" data-slot="' + i + '" data-tip="Slot ' + 'ijkl'[i] + '. ' + (i % 2 ? 'Second' : 'First') + ' direction of the ' + (i < 2 ? 'row' : 'column') + ' plane.">' + range.map((k) => '<option value="' + k + '" ' + (x === k ? 'selected' : '') + '>' + 'ijkl'[i] + ' = ' + (k + 1) + '</option>').join('') + '</select>').join('')}
 <strong>= ${f(get(m))}</strong></div>
 <p>${valid ? 'R' + label(idx) + ' = R' + label([...idx.slice(2), ...idx.slice(0, 2)]) + ' = −R' + label([idx[1], idx[0], idx[2], idx[3]]) + '.' : 'Repeated directions in an antisymmetric pair force zero.'}</p>
 ${valid && !dependent ? '<div class="curveflex"><label>Full R' + label(idx) + '</label><input type="number" step="any" min="-1000000" max="1000000" id="entryR" value="' + get(m) + '"><button id="updateR">Apply</button></div>' : dependent ? '<p>First Bianchi identity fixes R1423 = R1324 − R1234. Edit either source cell.</p>' : ''}
 </article>
 <article><label>Contraction · selected sum</label><h3>Ricci tensor & scalar curvature</h3>
 <div class="formula">Ric<sub>jl</sub> = ∑<sub>i</sub> εᵢ R<sub>${['i', 'j', 'i', 'l'].map((s, k) => '<button class="idx" data-cells="' + traceCells(j, l) + '" data-tip="' + (s === 'i' ? 'Repeated i ties slots 1 and 3. Sum over directions 1 to 4 using the inverse metric. Each ε is the sign of that direction.' : 'Free index ' + s + ' selects the Ricci ' + (k === 1 ? 'row' : 'column') + '.') + '">' + s + '</button>').join('')}</sub></div>
 ${contraction}
 <p>Hover a Ricci entry to light up its source cells. Select it to follow the sum, including signs from reversed pairs.</p>
 <div class="curveflex"><b>Ric${label([j, l])}</b> = ${terms(j, l)
   .map(
     (x, i) =>
       '<button class="chip" data-term="' +
       i +
       '" data-cells="' +
       (i === j || i === l ? '' : String(find(i, j)) + find(i, l)) +
       '" data-tip="R' +
       label([i, j, i, l]) +
       ' weighted by ' +
       g[i] +
       ' = ' +
       f(x) +
       '">' +
       (g[i] < 0 ? '−R' : 'R') +
       label([i, j, i, l]) +
       '<br>' +
       f(x) +
       '</button>',
   )
   .join(' + ')} = ${f(ric[j][l])}</div>
 <p class="formula" data-tip="Contract the two remaining Ricci indices. In this frame the scalar is the metric-weighted sum of the diagonal.">S = trᵍ Ric = ${f(S)}</p>
 <label>Signed contributions to R${label(idx)}</label>
 ${parts.map((a, n) => '<div class="part" data-tip="' + help[n] + '" style="opacity:' + (layers[n] ? 1 : 0.5) + '"><span style="width:146px">' + names[n] + '</span><div class="grow"><i style="width:' + (Math.abs(get(a)) / total) * 100 + '%;background:' + (get(a) < 0 ? '#ffac70' : '#65dcca') + '"></i></div><strong>' + f(get(a)) + '</strong></div>').join('')}
 <p>Selected sum <b>${f(get(sum))}</b> &nbsp; · &nbsp; Full R <b>${f(get(m))}</b></p></article>
 ${plot.html}
 <article class="wide"><label>Full decomposition · 20 independent components</label>
 <div class="mini">${parts.map((a, n) => '<div><button data-solo="' + n + '" data-tip="Isolate this term. ' + help[n] + '">' + names[n] + ' only</button>' + grid(a, names[n], true) + '</div>').join('')}</div>
 <p>All four plane grids share one colour scale. In this orthonormal frame, E = Ric − (S/4)g and full S = ${f(scalar)}. Here ⊙ denotes the Kulkarni–Nomizu product.</p>
 <div class="formula">R = W + ½ (E ⊙ g) + (S/24) (g ⊙ g)</div>
 <p>The Ricci term removes the scalar trace before lifting back to four indices. The Weyl term has zero contraction. The scalar term contributes S/12 to each sectional curvature.</p></article>`
    spheres($('sphereLab'), sum, parts, lorentz, spherePrefs, layers, (mask) => {
      state.layers = mask
      render()
    })
    if (lorentz) bundleView($('bundles'), sum, parts, prefs)
    const slider = $('angleK') as HTMLInputElement
    slider.oninput = () => {
      angle = +slider.value
      plot.read(angle)
    }
    const set = (xs: number[]) => {
      state.indices = xs
      render()
    }
    root.querySelectorAll<HTMLButtonElement>('[data-cell]').forEach(
      (b) =>
        (b.onclick = () => {
          const [a, c] = b.dataset.cell!.split('').map(Number)
          set([...pairs[a], ...pairs[c]])
        }),
    )
    root.querySelectorAll<HTMLButtonElement>('[data-ric]').forEach(
      (b) =>
        (b.onclick = () => {
          const [j, l] = b.dataset.ric!.split('').map(Number),
            i = range.find((x) => x !== j && x !== l)!
          set([i, j, i, l])
        }),
    )
    root.querySelectorAll<HTMLButtonElement>('[data-term]').forEach(
      (b) =>
        (b.onclick = () => {
          const i = Number(b.dataset.term)
          set([i, j, i, l])
        }),
    )
    root
      .querySelectorAll<HTMLSelectElement>('[data-slot]')
      .forEach(
        (b) =>
          (b.onchange = () =>
            set(idx.map((x, i) => (i === Number(b.dataset.slot) ? +b.value : x)))),
      )
    root.querySelectorAll<HTMLButtonElement>('[data-layer]').forEach(
      (b) =>
        (b.onclick = () => {
          const n = Number(b.dataset.layer)
          layers[n] = !layers[n]
          render()
        }),
    )
    root.querySelectorAll<HTMLButtonElement>('[data-solo]').forEach(
      (b) =>
        (b.onclick = () => {
          state.layers = layers.map((_, n) => n === Number(b.dataset.solo))
          render()
        }),
    )
    $('allparts').onclick = () => {
      state.layers = [true, true, true]
      render()
    }
    if (valid && !dependent) {
      const input = $('entryR') as HTMLInputElement
      input.required = true
      $('updateR').onclick = () => {
        if (!input.reportValidity()) return
        remember()
        state.m = edit(
          m,
          row,
          col,
          Math.sign((idx[1] - idx[0]) * (idx[3] - idx[2])) * input.valueAsNumber,
        )
        render()
      }
      input.onkeydown = (e) => {
        if (e.key === 'Enter') $('updateR').click()
      }
    }
  }
  $('curvature').onclick = () => activate(true)
  for (const id of ['modelTab', 'network', 'spaces', 'branchTab'])
    $(id).addEventListener('click', () => activate(false))
  $('curveundo').onclick = () => $('undo').click()
  const samples = $('curvesample') as HTMLSelectElement
  samples.onchange = () => {
    if (samples.selectedIndex) {
      remember()
      state = {
        ...initial(),
        open: true,
        lorentz: state.lorentz,
        m: preset(samples.selectedIndex - 1, state.lorentz),
      }
      Object.assign(spherePrefs, sphereSettings())
      samples.selectedIndex = 0
      render()
    }
  }
  return {
    get: () => state,
    restore: (data?: ReturnType<typeof initial>) => {
      state = data === undefined ? initial() : validateCurve(data)
      Object.assign(spherePrefs, sphereSettings())
      activate(state.open)
    },
  }
}
