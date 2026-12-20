import { observe } from '../algebra/residues.ts'
import type { Matrix } from '../proofs/memory.ts'
import { el, choose, button, heat, download } from './ui.ts'
export function arithmetic(box: HTMLElement) {
  const inputs = ['A', 'B'].map((k) => {
    const x = document.createElement('input')
    x.setAttribute('aria-label', k)
    x.style.width = '140px'
    x.oninput = run
    return x
  })
  const prime = choose(['2', '3', '5', '7'], limits),
    cap = choose([], run),
    mode = choose(['Independent', 'Tied'], run),
    power = choose(['Linear reading', 'Square reading'], run)
  const presets = choose(['Alternating form', 'ATG · hidden square', 'Dot and split forms'], reset)
  const report = el('pre'),
    pic = el('div'),
    note = el('p')
  function limits() {
    cap.replaceChildren()
    for (let h = 1; (+prime.value) ** h <= 16; h++) cap.add(new Option('h = ' + h, String(h)))
    run()
  }
  function reset() {
    const i = presets.selectedIndex
    inputs[0].value = ['0,1,-1,0', '1,0,0,2', '1,0,0,1'][i]
    inputs[1].value = ['0,0,0,0', '1,0,0,0', '1,0,0,-1'][i]
    mode.selectedIndex = i === 0 ? 1 : 0
    power.selectedIndex = i === 1 ? 1 : 0
    prime.value = i === 1 ? '2' : '3'
    limits()
    cap.value = i === 1 ? '2' : '1'
    run()
  }
  function run() {
    pic.replaceChildren()
    note.replaceChildren()
    try {
      const [A, B] = inputs.map(
        (e) => e.value.split(',').map((x) => (x.trim() ? Number(x) : NaN)) as Matrix,
      )
      const p = +prime.value,
        h = +cap.value,
        tied = mode.selectedIndex === 1,
        square = power.selectedIndex === 1
      const r = observe(A, B, p, h, tied, square),
        w = r.first
      report.textContent =
        'Z / ' +
        r.q +
        'Z    ·    ' +
        r.different +
        ' differences in ' +
        r.count +
        ' tests\nImage A   ' +
        r.image.join(', ') +
        '\nCapped valuations of A   ' +
        r.levels.map((v, i) => i + ' → ' + v).join('   ') +
        '\n' +
        (w
          ? 'First witness   x = (' + w.x + ')   y = (' + w.y + ')    A → ' + w.a + '    B → ' + w.b
          : 'Equal on this entire finite domain.')
      if (r.matrix.length) heat(pic, r.matrix, tied ? r.q : r.q * r.q)
      note.textContent = r.matrix.length
        ? 'A − B using least nonnegative representatives. ' +
          (tied
            ? 'Axes give the two coordinates of x.'
            : 'Rows index x and columns index y, both in lexicographic order.')
        : 'All pairs were tested. The heatmap is limited to small grids.'
      note.append(
        button('Save experiment', () =>
          download('observation.json', JSON.stringify({ A, B, p, h, tied, square, ...r })),
        ),
      )
    } catch (e) {
      report.textContent = (e as Error).message
    }
  }
  box.append(
    el('h2', 'Finite observation lab'),
    el(
      'p',
      'Compare xᵀAy and xᵀBy modulo a prime power. Tied sets y = x. Try the hidden square at h = 2 and h = 3. Enter four coefficients in row order.',
    ),
    presets,
    el('div'),
    'A',
    inputs[0],
    'B',
    inputs[1],
    el('div'),
    'Prime',
    prime,
    cap,
    mode,
    power,
    report,
    note,
    pic,
  )
  reset()
}
