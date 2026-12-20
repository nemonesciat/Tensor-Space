import { sizeTable, showGrid } from './reach.ts'
import { branch, flatten, profile, slotProof, cayley, valuation, type ZM } from '../algebra/exact.ts'
import { lessons } from '../library/lessons.ts'
const $ = (id: string) => document.getElementById(id)!
const primes = [2, 3, 5, 7, 11]
const options = (vs: number[], v: number) =>
  vs.map((n) => '<option ' + (v === n ? 'selected' : '') + '>' + n + '</option>').join('')
const ord = (e: number) => (Number.isFinite(e) ? String(e) : '∞')
const vec = (xs: bigint[]) => '(' + xs.join(', ') + ')'
const f = (id: string) => $(id) as HTMLInputElement
const residue = (x: bigint, p: number) => String(((x % BigInt(p)) + BigInt(p)) % BigInt(p))
export function smithText(a: ZM, p: number, k: number) {
  const s = profile(a, p, k)
  return (
    `<div class="vline">Smith factors <b>${s.factors.join(' · ')}</b></div><div class="vline">Orders at ${p} <b>${s.orders.map(ord).join(' · ')}</b></div><div class="precision">${s.orders.map((e, i) => '<div title="Factor ' + s.factors[i] + ', valuation ' + ord(e) + '">' + Array.from({ length: k }, (_, j) => '<span class="' + (e <= j ? 'found' : '') + '">' + (e <= j ? '✓' : '–') + '</span>').join('') + '</div>').join('')}</div><small>Rank mod ${p} = ${s.rank} · ${s.orders.filter((e) => e < k).length} nonzero factors mod ${BigInt(p) ** BigInt(k)}</small>` +
    sizeTable(a, p, k)
  )
}
let profileP = 2,
  depth = 3
export function matrixProfile(a: ZM) {
  const slot = $('smith')
  slot.innerHTML =
    '<label>Prime profile · selected map</label><div class="curveflex">Prime <select aria-label="Smith prime" id="mapP">' +
    options(primes, profileP) +
    '</select> Depth <select aria-label="Smith depth" id="mapK">' +
    options([1, 2, 3, 4, 5, 6, 7, 8], depth) +
    '</select></div><div id="smithValues"></div><p>Each row follows a Smith factor. A tick marks a nonzero residue as depth increases from 1. A zero factor has infinite order.</p>'
  const update = () => {
    profileP = +f('mapP').value
    depth = +f('mapK').value
    $('smithValues').innerHTML = smithText(a, profileP, depth)
  }
  f('mapP').onchange = f('mapK').onchange = update
  update()
}
export const initialVertex = () => ({
  open: false,
  t: lessons[0].t!.map(String),
  x: ['1', '0'],
  y: ['0', '1'],
  p: 2,
  k: 3,
  axis: 0,
  corner: 7,
})
type Vertex = ReturnType<typeof initialVertex>
export function validateVertex(s: Vertex) {
  for (const [r, n] of [
    [s.t, 8],
    [s.x, 2],
    [s.y, 2],
  ] as const)
    if (
      !Array.isArray(r) ||
      r.length !== n ||
      !r.every((v) => typeof v === 'string' && /^(0|-?[1-9]\d{0,17})$/.test(v))
    )
      throw Error('Invalid tensor entries')
  if (
    typeof s.open !== 'boolean' ||
    !primes.includes(s.p) ||
    ![1, 2, 3, 4, 5, 6, 7, 8].includes(s.k) ||
    ![0, 1, 2].includes(s.axis) ||
    !Number.isInteger(s.corner) ||
    s.corner < 0 ||
    s.corner > 7
  )
    throw Error('Bad vertex')
  return s
}
export function vertexLab(remember: () => void) {
  let state = initialVertex()
  const area = $('vertexBody')
  function activate(b: boolean) {
    state.open = b
    document.body.classList.toggle('branching', b)
    $('branchTab').classList.toggle('on', b)
    area.hidden = !b
    if (b) {
      ;($('settings') as HTMLDialogElement).close()
      render()
    }
  }
  function render() {
    const vars = (key: 'x' | 'y' | 't', lo: number, n: number) =>
      state[key]
        .slice(lo, lo + n)
        .map(
          (v, i) =>
            '<input aria-label="' +
            (key === 't' ? 'T ' + (lo + i).toString(2).padStart(3, '0') : key + i) +
            '" data-key="' +
            key +
            '" data-pos="' +
            (lo + i) +
            '" value="' +
            v +
            '">',
        )
        .join('')
    area.innerHTML = `<div class="curveflex"><h2 class="grow">Three-legged tensor</h2><select aria-label="Tensor examples" id="tensorChoice"><option value="">Load a tensor</option>${lessons
      .filter((l) => l.t)
      .map((l) => '<option value="' + l.id + '">' + l.name + '</option>')
      .join(
        '',
      )}</select><button id="seeGrid">Output grid ↓</button><button id="vertexUndo">Undo</button></div>
 <div class="vertexgrid">
 <article><label>1 · Set the inputs</label>
 <div class="curveflex"><button id="swapXY">Swap x and y</button><button id="equalXY">Equal inputs</button><button id="basisXY">Two e₁ inputs</button><button id="resetXY">e₀ and e₁</button></div>
 <div class="vpair"><div>x · left<div class="vinputs">${vars('x', 0, 2)}</div></div><div>y · right<div class="vinputs">${vars('y', 0, 2)}</div></div></div>
 <svg viewBox="0 0 400 118" role="img" aria-label="Two inputs x and y contract into one output z"><path d="M96 0 C96 48 170 23 186 60" stroke="#71decb"/><path d="M304 0 C304 48 230 23 214 60" stroke="#c0a4ff"/><path d="M200 70V115" stroke="#ffbc72"/><circle cx="200" cy="60" r="23" fill="#172a41" stroke="#809bb7"/><text x="200" y="67" fill="white" text-anchor="middle" font-size="20">T</text></svg>
 <div id="branchAnswer"></div><p>Each slice gives one output zᵢ = xᵀTᵢ y. Rows follow x, columns follow y. Edit any integer and press Enter.</p>
 <div class="vpair">${[0, 1].map((i) => '<div>Slice T' + (i ? '₁' : '₀') + '<div class="vinputs">' + vars('t', 4 * i, 4) + '</div><small id="sum' + i + '"></small></div>').join('')}</div><p id="vError" role="alert"></p></article>
 <article><label>2 · Read one leg against the other two</label>
 <div class="curveflex">Prime <select id="vertexP" aria-label="Tensor prime">${options(primes, state.p)}</select> Depth <select id="vertexK" aria-label="Tensor depth">${options([1, 2, 3, 4, 5, 6, 7, 8], state.k)}</select></div>
 <div id="flats"></div><div id="profileVertex"></div><p>Choose a leg to see its 2 × 4 flattening. Each row below the factors shows when one channel first appears modulo p, p², … . These are matrix ranks, not tensor rank.</p></article>
 <article class="reach" id="reach" tabindex="-1"></article>
 <article><label>3 · Does input order matter?</label><div id="slotResult"></div></article>
 <article><label>4 · Sweep one entry</label><div class="curveflex">Vary <select id="corner" aria-label="Sweep tensor entry">${state.t.map((_, i) => '<option value="' + i + '" ' + (state.corner === i ? 'selected' : '') + '>T' + i.toString(2).padStart(3, '0') + '</option>').join('')}</select></div><div id="delta"></div><p>Each bar gives the prime order of Cayley’s hyperdeterminant Δ as this entry varies from −4 to 4. Choose a bar to apply its value. Δ is the discriminant of det(sT₀ + tT₁).</p></article></div>`
    const change = (fn: () => void) => {
      remember()
      fn()
      render()
    }
    const inputs = area.querySelectorAll<HTMLInputElement>('input')
    inputs.forEach((input) => {
      input.onkeydown = (e) => {
        if (e.key === 'Enter') input.blur()
        if (e.key === 'Escape') {
          input.value = input.defaultValue
          input.blur()
        }
      }
      input.onchange = () => {
        const key = input.dataset.key as 'x' | 'y' | 't',
          i = Number(input.dataset.pos)
        const v = input.value.trim().replace(/−/g, '-')
        if (!/^[+-]?\d{1,18}$/.test(v)) {
          input.value = state[key][i]
          $('vError').textContent = 'Enter an integer of up to 18 digits.'
          return
        }
        remember()
        state[key][i] = input.value = input.defaultValue = String(BigInt(v))
        $('vError').textContent = ''
        update()
      }
    })
    $('swapXY').onclick = () =>
      change(() => {
        ;[state.x, state.y] = [state.y, state.x]
      })
    $('equalXY').onclick = () =>
      change(() => {
        state.x = ['1', '1']
        state.y = ['1', '1']
      })
    $('basisXY').onclick = () =>
      change(() => {
        state.x = ['0', '1']
        state.y = ['0', '1']
      })
    $('resetXY').onclick = () =>
      change(() => {
        state.x = ['1', '0']
        state.y = ['0', '1']
      })
    $('seeGrid').onclick = () => {
      $('reach').scrollIntoView({ block: 'start' })
      $('reach').focus({ preventScroll: true })
    }
    $('vertexUndo').onclick = () => $('undo').click()
    $('tensorChoice').onchange = () => {
      const id = f('tensorChoice').value
      if (id) $('launch-' + id).click()
    }
    $('vertexP').onchange = () => {
      state.p = +f('vertexP').value
      update()
    }
    $('vertexK').onchange = () => {
      state.k = +f('vertexK').value
      update()
    }
    $('corner').onchange = () => {
      state.corner = +f('corner').value
      update()
    }
    update()
  }
  function update() {
    const { p, k, axis, corner } = state,
      t = state.t.map(BigInt),
      x = state.x.map(BigInt),
      y = state.y.map(BigInt)
    const z = branch(t, x, y)
    $('branchAnswer').innerHTML =
      '<b>z = ' +
      vec(z) +
      '</b> &nbsp; mod ' +
      p +
      ' → (' +
      z.map((v) => residue(v, p)).join(', ') +
      ')'
    for (const i of [0, 1])
      $('sum' + i).textContent =
        t
          .slice(i * 4, i * 4 + 4)
          .map((v, j) => '(' + v * x[j >> 1] * y[j % 2] + ')')
          .join(' + ') +
        ' = ' +
        z[i]
    const legs = ['Output z', 'Left x', 'Right y']
    $('flats').innerHTML = legs
      .map((leg, i) => {
        const a = flatten(t, i),
          r = profile(a, p, k)
        return (
          '<button class="' +
          (axis === i ? 'on' : '') +
          '" data-leg="' +
          i +
          '">' +
          leg +
          ' · rank ' +
          r.factors.filter(Boolean).length +
          ' over ℚ · ' +
          r.rank +
          ' mod ' +
          p +
          '</button>'
        )
      })
      .join('')
    $('flats')
      .querySelectorAll('button')
      .forEach(
        (b) =>
          (b.onclick = () => {
            state.axis = Number(b.dataset.leg)
            update()
          }),
      )
    const a = flatten(t, axis)
    $('profileVertex').innerHTML =
      '<small>Columns ' +
      ['xy', 'zy', 'zx'][axis] +
      ' = 00, 01, 10, 11</small><div class="flatgrid">' +
      a
        .flat()
        .map((z) => '<code>' + z + '</code>')
        .join('') +
      '</div>' +
      smithText(a, p, k)
    showGrid(
      $('reach'),
      t,
      p,
      k,
      z,
      x,
      y,
      (depth) => {
        state.k = depth
        f('vertexK').value = String(depth)
        update()
      },
      (left, right) => {
        remember()
        state.x = left.map(String)
        state.y = right.map(String)
        for (const key of ['x', 'y'] as const)
          area.querySelectorAll<HTMLInputElement>('[data-key="' + key + '"]').forEach((el, i) => {
            el.value = el.defaultValue = state[key][i]
          })
        update()
      },
    )
    const transpose = t.map((_, i) => t[(i & 4) + 2 * (i & 1) + ((i & 2) >> 1)])
    const compare = (q: number) => {
      const r = slotProof(t, transpose, q)
      return (
        '<p><b>' +
        (q ? 'Modulo ' + q : 'Over ℤ') +
        '</b> · ' +
        (r.ordered
          ? 'All ordered inputs agree.'
          : 'Different at x = e' + Math.floor((r.k % 4) / 2) + ', y = e' + (r.k % 2) + '.') +
        '</p>'
      )
    }
    $('slotResult').innerHTML =
      '<div class="vline">T(x,y)<b>' +
      vec(z) +
      '</b></div><div class="vline">T(y,x)<b>' +
      vec(branch(t, y, x)) +
      '</b></div>' +
      compare(0) +
      compare(p) +
      '<details><summary>Why equal inputs always agree</summary><p>For each output, swapping inputs exchanges only the cross coefficients. Both multiply x₀x₁ on the diagonal. The difference has coefficients ' +
      slotProof(t, transpose).groups.map(vec).join(' and ') +
      ' on x₀², x₀x₁, x₁². For independent inputs each basis pair reads one coefficient directly.</p></details>'
    const D = cayley(t)
    const list = Array.from({ length: 9 }, (_, i) => {
      const a = t.slice()
      a[corner] = BigInt(i - 4)
      return cayley(a)
    })
    const values = list.map((x) => valuation(x, p)),
      max = Math.max(1, ...values.filter(Number.isFinite))
    $('delta').innerHTML =
      '<p>Δ = ' +
      D +
      ' &nbsp; · &nbsp; order at ' +
      p +
      ' = ' +
      ord(valuation(D, p)) +
      '</p><div class="sweep">' +
      list
        .map(
          (d, i) =>
            '<button class="' +
            (t[corner] === BigInt(i - 4) ? 'on' : '') +
            '" title="Δ = ' +
            d +
            '" data-sweep="' +
            (i - 4) +
            '">' +
            ord(values[i]) +
            '<i style="height:' +
            (d ? 3 + (48 * values[i]) / max : 57) +
            'px;background:' +
            (d ? '#6adcca' : '#b99aff') +
            '"></i>' +
            (i - 4) +
            '</button>',
        )
        .join('') +
      '</div>'
    $('delta')
      .querySelectorAll('button')
      .forEach(
        (b) =>
          (b.onclick = () => {
            remember()
            state.t[corner] = b.dataset.sweep!
            render()
          }),
      )
  }
  $('branchTab').onclick = () => activate(true)
  for (const id of ['modelTab', 'network', 'spaces', 'curvature', 'proofTab'])
    $(id).addEventListener('click', () => activate(false))
  return {
    get: () => state,
    restore: (s?: Vertex) => {
      state = s ? validateVertex(s) : initialVertex()
      activate(state.open)
    },
    load: (v: number[]) => {
      state = { ...initialVertex(), t: v.map(String) }
      activate(true)
    },
  }
}
