import { localModule, type integralModule } from '../tensorscript/arithmetic.ts'
type Global = ReturnType<typeof integralModule>
export function isPair(a: string[][]) {
  return a.length === 2 && a[0].length === 2 && a.every((r) => BigInt(r[0]) === 1n)
}
function short(x: string) {
  return x.length <= 10 ? x : x.slice(0, 4) + '…' + x.slice(-3)
}
// Horizontal separation records unequal residues. It does not measure Euclidean distance.
export function precisionPlot(g: Global, p: number, k: number) {
  const pair = isPair(g.matrix)
  const out = ['<rect width="650" height="314" rx="12" fill="#081522"/>']
  function label(x: number, y: number, s: string, color = '#acbed3', anchor = 'middle') {
    out.push(
      '<text x="' +
        x +
        '" y="' +
        y +
        '" text-anchor="' +
        anchor +
        '" style="font:14px monospace;fill:' +
        color +
        '">' +
        s +
        '</text>',
    )
  }
  label(20, 26, 'Power', '#9faec4', 'start')
  label(267, 26, pair ? 'Evaluation residues' : 'Smith factors · visible depth')
  label(515, 26, '|ker|')
  label(601, 26, 'Loss')
  let prev = 0
  const first = Math.min(27, Math.max(1, k - 2))
  for (let i = first; i < first + 6; i++) {
    const r = localModule(g, p, i),
      y = 57 + (i - first) * 44
    const same = pair && r.matrix[0][1] === r.matrix[1][1]
    out.push(
      '<g data-precision="' +
        i +
        '" style="cursor:pointer"><rect x="6" y="' +
        (y - 20) +
        '" width="638" height="42" rx="6" fill="' +
        (i === k ? '#1b394a' : i % 2 ? '#0e1e30' : '#0b1a2a') +
        '"><title>Modulus ' +
        r.modulus +
        ' · kernel size ' +
        r.kernelSize +
        '</title></rect>',
    )
    label(20, y + 5, p + '^' + i, i === k ? '#7df2de' : '#aabed5', 'start')
    if (pair) {
      const spread = same ? 0 : 85
      for (const sign of [-1, 1]) {
        const x = 267 + sign * spread,
          color = same ? '#ffcb7d' : sign === 1 ? '#c6a6ff' : '#68eadb'
        if (i > first)
          out.push(
            '<path d="M' +
              (267 + sign * prev) +
              ' ' +
              (y - 33) +
              ' L' +
              x +
              ' ' +
              (y - 12) +
              '" stroke="' +
              color +
              '" stroke-width="2"/>',
          )
        if (sign === 1 && same) continue
        const v = r.matrix[sign === 1 ? 1 : 0][1]
        out.push(
          '<rect x="' +
            (x - 60) +
            '" y="' +
            (y - 13) +
            '" width="120" height="26" rx="13" fill="#0b1a2a" stroke="' +
            color +
            '"><title>' +
            v +
            '</title></rect>',
        )
        label(x, y + 5, short(v), color)
      }
      prev = spread
    } else {
      const n = Math.min(g.matrix.length, g.matrix[0].length)
      for (let j = 0; j < n; j++) {
        const e = Math.min(i, r.valuations[j] ?? i),
          w = 315 / n,
          x = 110 + j * w
        out.push(
          '<rect x="' +
            x +
            '" y="' +
            (y - 12) +
            '" width="' +
            (w - 3) +
            '" height="25" rx="4" fill="' +
            (e === 0 ? '#184845' : e < i ? '#515078' : '#77492a') +
            '"/>',
        )
        label(x + w / 2 - 1, y + 5, String(e), '#f3fcff')
      }
    }
    label(515, y + 5, short(r.kernelSize), '#89e3e6')
    label(601, y + 5, String(r.visibleLoss), '#ffcb7d')
    out.push('</g>')
  }
  return out.join('')
}
export function sourceFor(rows: string[][], b: string[]) {
  return (
    'space Input = ' +
    rows[0].length +
    '\nspace Output = ' +
    rows.length +
    '\nA : Input -> Output = matrix(' +
    rows.flat().join(',') +
    ')\nb : Output = vector(' +
    b.join(',') +
    ')'
  )
}
export function moduleSnapshot(g: Global, local: ReturnType<typeof localModule>) {
  return [
    ['IntegralMap', g.matrix],
    ['Smith', g.smith],
    ['Residues', local.matrix],
  ]
    .map(([name, matrix]) => {
      const m = matrix as string[][]
      const cells = m.flatMap((r, i) =>
        r.flatMap((v, j) => {
          if (!Number.isSafeInteger(Number(v)))
            throw Error('Keep large integers in TensorScript. Snapshot exceeds safe precision.')
          return v === '0' ? [] : [i + 1 + ',' + (j + 1) + '=' + v]
        }),
      )
      return (
        name +
        ' = sheet(i:' +
        m.length +
        ',j:' +
        m[0].length +
        '; ' +
        ['0', ...cells].join('; ') +
        ')'
      )
    })
    .join('\n')
}
