// One coordinate system in PDF points, with the origin at the top left.
type Mark =
  | { path: string; stroke: string; width: number; fill: string }
  | {
      x: number
      y: number
      size: number
      color: string
      text: string
      font: 'roman' | 'italic' | 'sans'
    }
export class Plate {
  marks: Mark[] = []
  w = 640
  h = 360
  ink = '192B40'
  muted = '45596D'
  a = '006B99'
  b = 'AB4500'
  constructor(mono: boolean) {
    if (mono) {
      this.ink = this.a = '191919'
      this.b = this.muted = '525252'
    }
  }
  line(path: string, stroke = this.ink, width = 1.4, fill = '') {
    this.marks.push({ path, stroke, width, fill })
  }
  box(x: number, y: number, w: number, h: number, color = this.ink) {
    this.line(
      'M ' +
        [x, y].join(' ') +
        ' L ' +
        [x + w, y].join(' ') +
        ' L ' +
        [x + w, y + h].join(' ') +
        ' L ' +
        [x, y + h].join(' ') +
        ' Z',
      color,
      1.4,
      'FFFFFF',
    )
  }
  label(
    x: number,
    y: number,
    text: string,
    size = 14,
    color = this.ink,
    font: 'roman' | 'italic' | 'sans' = 'sans',
    limit = this.w - 32,
  ) {
    if (!/^[ -~]*$/.test(text)) throw Error('Use printable ASCII for portable figure labels.')
    const fit = Math.min(size, limit / (text.length * 0.65))
    if (fit < 8) throw Error('Shorten the figure label or choose a smaller expression.')
    this.marks.push({ x, y, text, size: fit, color, font })
  }
}
const xml = (s: string) =>
  s
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
export function svg(p: Plate, title: string, desc: string) {
  return [
    '<svg xmlns="http://www.w3.org/2000/svg" role="img" viewBox="0 0 ' +
      p.w +
      ' ' +
      p.h +
      '" width="' +
      p.w +
      'pt" height="' +
      p.h +
      'pt">',
    '<title>' + xml(title) + '</title><desc>' + xml(desc) + '</desc>',
    '<rect width="100%" height="100%" fill="white"/>',
    ...p.marks.map((m) =>
      'path' in m
        ? '<path d="' +
          m.path +
          '" fill="' +
          (m.fill ? '#' + m.fill : 'none') +
          '" stroke="#' +
          m.stroke +
          '" stroke-width="' +
          m.width +
          '"/>'
        : '<text text-anchor="middle" x="' +
          m.x +
          '" y="' +
          m.y +
          '" font-size="' +
          m.size +
          '" font-family="' +
          (m.font === 'sans' ? 'Arial, sans-serif' : 'Times New Roman, serif') +
          '" font-style="' +
          (m.font === 'italic' ? 'italic' : 'normal') +
          '" fill="#' +
          m.color +
          '">' +
          xml(m.text) +
          '</text>',
    ),
    '</svg>',
  ].join('\n')
}
// Only internally generated absolute M/L/C/Z paths enter the backends.
function path(s: string, tex: boolean) {
  return s
    .split(/ (?=[MLCZ])/)
    .map((chunk) => {
      const [op, ...coords] = chunk.split(' ')
      if (!tex)
        return (
          coords.map((v, i) => (i % 2 ? -Number(v) : v)).join(' ') +
          ' ' +
          (op === 'Z' ? 'h' : op.toLowerCase())
        )
      const pair = (i: number) => '(' + coords[i] + ',' + coords[i + 1] + ')'
      return op === 'Z'
        ? '-- cycle'
        : op === 'C'
          ? '.. controls ' + pair(0) + ' and ' + pair(2) + ' .. ' + pair(4)
          : (op === 'L' ? '-- ' : '') + pair(0)
    })
    .join(' ')
}
function escapeTex(s: string) {
  return s.replace(/[\\{}%&$#_~^]/g, (c) =>
    c === '\\'
      ? '\\textbackslash{}'
      : c === '~'
        ? '\\textasciitilde{}'
        : c === '^'
          ? '\\textasciicircum{}'
          : '\\' + c,
  )
}
export function tikz(p: Plate) {
  const colors = [
    ...new Set([
      p.ink,
      p.muted,
      p.a,
      p.b,
      'FFFFFF',
      ...p.marks.flatMap((m) =>
        'path' in m ? [m.stroke, ...(m.fill ? [m.fill] : [])] : [m.color],
      ),
    ]),
  ]
  return [
    '% Include with the tikz package. Coordinates in bp.',
    '\\begingroup',
    ...colors.map((c) => '\\definecolor{ts' + c + '}{HTML}{' + c + '}'),
    '\\begin{tikzpicture}[x=1bp,y=-1bp]',
    '\\fill[white] (0,0) rectangle (' + p.w + ',' + p.h + ');',
    ...p.marks.map((m) =>
      'path' in m
        ? '\\path[draw=ts' +
          m.stroke +
          ',line width=' +
          m.width +
          'bp' +
          (m.fill ? ',fill=ts' + m.fill : '') +
          '] ' +
          path(m.path, true) +
          ';'
        : '\\node[anchor=base,inner sep=0pt,text=ts' +
          m.color +
          '] at (' +
          m.x +
          ',' +
          m.y +
          ') {\\normalfont\\fontsize{' +
          m.size +
          'bp}{' +
          m.size * 1.2 +
          'bp}\\selectfont ' +
          (m.font === 'sans' ? '\\sffamily ' : m.font === 'italic' ? '\\itshape ' : '') +
          escapeTex(m.text) +
          '};',
    ),
    '\\end{tikzpicture}',
    '\\endgroup',
  ].join('\n')
}
const rgb = (s: string) =>
  s
    .match(/../g)!
    .map((v) => (parseInt(v, 16) / 255).toFixed(4))
    .join(' ')
// ASCII-only PDF with standard Type 1 fonts. Text remains searchable.
export function pdf(p: Plate) {
  const body =
    [
      '1 0 0 1 0 ' + p.h + ' cm',
      '1 g 0 0 ' + p.w + ' -' + p.h + ' re f',
      ...p.marks.map((m) => {
        if ('path' in m)
          return (
            rgb(m.stroke) +
            ' RG ' +
            m.width +
            ' w ' +
            (m.fill ? rgb(m.fill) + ' rg ' : '') +
            path(m.path, false) +
            (m.fill ? ' B' : ' S')
          )
        const width = Array.from(m.text, (c) =>
          /[ilI., '!:|]/.test(c)
            ? 0.25
            : /[mwMW@]/.test(c)
              ? 0.84
              : /[A-Z]/.test(c)
                ? 0.667
                : m.font === 'sans'
                  ? 0.534
                  : 0.482,
        ).reduce((a, b) => a + b, 0)
        return (
          'BT ' +
          rgb(m.color) +
          ' rg /' +
          m.font +
          ' ' +
          m.size +
          ' Tf ' +
          (m.x - (width * m.size) / 2) +
          ' ' +
          -m.y +
          ' Td (' +
          m.text.replace(/[\\()]/g, '\\$&') +
          ') Tj ET'
        )
      }),
    ].join('\n') + '\n'
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ' +
      p.w +
      ' ' +
      p.h +
      '] /Resources << /Font << /sans 4 0 R /italic 5 0 R /roman 6 0 R >> >> /Contents 7 0 R >>',
    ...['Helvetica', 'Times-Italic', 'Times-Roman'].map(
      (f) => '<< /Type /Font /Subtype /Type1 /BaseFont /' + f + ' >>',
    ),
    '<< /Length ' + body.length + ' >>\nstream\n' + body + 'endstream',
  ]
  let out = '%PDF-1.4\n'
  const offsets = objects.map((obj, i) => {
    const n = out.length
    out += i + 1 + ' 0 obj\n' + obj + '\nendobj\n'
    return String(n).padStart(10, '0') + ' 00000 n \n'
  })
  return (
    out +
    'xref\n0 8\n0000000000 65535 f \n' +
    offsets.join('') +
    'trailer\n<< /Size 8 /Root 1 0 R >>\nstartxref\n' +
    out.length +
    '\n%%EOF\n'
  )
}
