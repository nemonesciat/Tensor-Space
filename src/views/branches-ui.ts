import { lab, plot, type Insert } from './lab-kit.ts'
import { family, lift, split, best, sourcePair } from '../proofs/branches.ts'
import { points } from '../proofs/observation.ts'
import { biquad } from '../proofs/memory.ts'
export function branchesUI(insert: Insert) {
  const { q, snapshot } = lab(
    'branchesLab',
    'Arithmetic memory tree',
    `<div class="controls"><select aria-label="Sample family"><option>Three odd samples</option><option>All multiples of four</option><option>All odd</option></select><button class="low">Cap 2</button><button class="high">Cap 3</button><button class="back">← Back</button><button class="reset">Root</button></div>
 <small>512 lifts of nine sample values · choose a cap, then click a grid cell or ask for a balanced split.</small>
 <canvas aria-label="Observation tree and two compatible valuation grids"></canvas>
 <output></output><div class="controls"><button class="prep">Find split</button><button class="chooseA">Follow A</button><button class="chooseB">Follow B</button></div>
 <div class="score"></div>
 <small>Both axes in order (1,0), (1,1), (1,2), (1,3), (0,1), (2,1). Rows x, columns y. Each digit is min(cap, ν₂ Q). Branch counts are distinct grids.</small>
 <details><summary>Inspect coefficients and memory bound</summary><pre></pre>Q = m(x)ᵀ C m(y), with m(u,v) = (u²,v²,uv). At the standard nine sample pairs we independently lift each 1 to 1 or 3, each 2 to 2 or 6 and each 0 to 0 or 4. Different grids require distinct records if every future cell must be answered. The bit count is the fixed-length minimum for this finite family alone.</details>
 <button class="send">＋ Insert two witnesses and exact evaluations</button>`,
  )
  const canvas = q<HTMLCanvasElement>('canvas'),
    { clear, dot, line, text, c } = plot(canvas, 362)
  const preset = q<HTMLSelectElement>('select')
  let samples: number[] = [],
    cap = 3,
    keys: Map<string, number>,
    path: number[][] = [],
    cell = 0,
    a: number[] = [],
    b: number[] = [],
    answers: number[] = []
  function draw(suggest = true) {
    clear()
    let remaining = [...keys.keys()]
    const left = keys.size
    text('Profiles · ' + left + ' at root · ' + Math.ceil(Math.log2(left)) + ' bits', 15, 22)
    text('Paid questions · ' + path.length, 440, 22)
    function branch(x: number, y: number, n: number, on: boolean) {
      dot([x, y], on ? 18 : 14, on ? '#226761' : '#263c55')
      text(String(n), x - String(n).length * 4, y + 5, on ? '#bcfff4' : '#acbeda')
    }
    branch(33, 76, left, true)
    path.forEach(([i, ans], j) => {
      const groups = split(remaining, i),
        x = 33 + j * 63
      for (const [v, g] of groups) {
        const y = v === ans ? 76 : 121
        line(
          [
            [x + 18, 76],
            [x + 46, y],
          ],
          v === ans ? '#52e9d3' : '#587894',
          2,
        )
        text(String(v), x + 28, y - 8, '#ffc174')
        branch(x + 63, y, g.length, v === ans)
        if (v === ans) remaining = g
      }
    })
    const next = best(remaining)
    if (suggest) cell = next < 0 ? (path.at(-1)?.[0] ?? 0) : next
    const groups = split(remaining, cell)
    const first = groups[0][1][0],
      last = groups.at(-1)![1].at(-1)!
    a = lift(samples, keys.get(first)!)
    b = lift(samples, keys.get(last)!)
    answers = [+first[cell], +last[cell]]
    ;[first, last].forEach((key, j) => {
      const x = 56 + j * 331
      text((j ? 'B' : 'A') + '  ·  representative ' + keys.get(key), x, 158)
      for (let i = 0; i < 36; i++) {
        const u = x + (i % 6) * 32,
          v = 168 + Math.floor(i / 6) * 31
        c.fillStyle = ['#193045', '#255779', '#277a78', '#714f91'][+key[i]]
        c.fillRect(u, v, 30, 29)
        text(key[i], u + 11, v + 19, 'white')
        if (cell === i) {
          c.strokeStyle = '#ffc173'
          c.lineWidth = 3
          c.strokeRect(u, v, 30, 29)
        }
      }
    })
    const { x, y } = points[cell]
    q('output').textContent =
      remaining.length +
      ' compatible · x = (' +
      x +
      '), y = (' +
      y +
      ') · Qₐ = ' +
      biquad(a, x, y) +
      ' · Qᵦ = ' +
      biquad(b, x, y)
    q('.score').textContent =
      next < 0
        ? 'One profile remains. Every grid entry is determined.'
        : groups.length === 1
          ? 'Redundant question. Both branches would give the same answer.'
          : groups.map(([v, g]) => 'Answer ' + v + ' → ' + g.length + ' profiles').join('   ·   ')
    q('.back').disabled = !path.length
    q('.prep').disabled = next < 0
    q('.low').classList.toggle('on', cap === 2)
    q('.high').classList.toggle('on', cap === 3)
    ;['.chooseA', '.chooseB'].forEach((s, j) => {
      q(s).disabled = groups.length < 2
      q(s).textContent = 'Follow ' + (j ? 'B' : 'A') + ' · ' + answers[j]
    })
    q('pre').textContent =
      'Sample seed = ' +
      samples +
      '\nCₐ = ' +
      a +
      '\nCᵦ = ' +
      b +
      '\n' +
      path.map(([i, n]) => '(' + points[i].x + ') × (' + points[i].y + ') → ' + n).join('\n')
  }
  function reset() {
    samples = [[1, 1, 2, 2, 2, 1, 2, 2, 2], Array(9).fill(0), Array(9).fill(1)][
      preset.selectedIndex
    ]
    keys = family(samples, cap)
    path = []
    draw()
  }
  q('.low').onclick = () => {
    cap = 2
    reset()
  }
  q('.high').onclick = () => {
    cap = 3
    reset()
  }
  preset.onchange = q('.reset').onclick = reset
  q('.back').onclick = () => {
    path.pop()
    draw()
  }
  q('.prep').onclick = () => draw()
  ;['.chooseA', '.chooseB'].forEach(
    (s, j) =>
      (q(s).onclick = () => {
        path.push([cell, answers[j]])
        draw()
      }),
  )
  canvas.onclick = (e) => {
    const r = canvas.getBoundingClientRect(),
      x = ((e.clientX - r.left) * 640) / r.width,
      y = ((e.clientY - r.top) * 362) / r.height
    const i = Math.floor((y - 168) / 31),
      j = Math.floor((x - (x > 320 ? 387 : 56)) / 32)
    if (i >= 0 && i < 6 && j >= 0 && j < 6) {
      cell = i * 6 + j
      draw(false)
    }
  }
  snapshot(insert, () => sourcePair(a, b, cell))
  reset()
}
