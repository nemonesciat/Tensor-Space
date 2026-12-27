import { analyze, type Graph } from '../tensorscript/feynman.ts'
import { cohomology } from '../tensorscript/c1/cohomology.ts'

export function graphComplex(g: Graph) {
  const { vertices, qed, loops } = analyze(g)
  if (!qed) throw Error('Finish the QED diagram first.')
  // Pruning pendant legs preserves H¹. Incidence rows follow internal line order.
  const lines = g.edges.filter((_, i) => !qed.routing.external.includes(i))
  if (vertices.length > 12 || lines.length > 12)
    throw Error('C1 accepts at most 12 interactions and 12 internal lines.')
  const source = [
    'domain Rat',
    '# External trees removed · rows follow internal line order',
    'complex Diagram = ' + vertices.length + (lines.length ? ',' + lines.length : ''),
  ]
  if (lines.length)
    source.push(
      'd 0 = ' +
        lines
          .map((e) => vertices.map((v) => Number(v === e.b) - Number(v === e.a)).join(','))
          .join(', '),
    )
  const text = source.join('\n')
  if ((cohomology(text).complexes[0].degrees[1]?.betti ?? 0) !== loops)
    throw Error('Loop and cohomology dimensions disagree.')
  return text
}

export function degreeSheet(
  h: ReturnType<typeof cohomology>['complexes'][number]['degrees'][number],
) {
  const rows = ['Betti = scalar(' + h.betti + ')']
  for (const [name, m] of [
    ['AdaptedFrame', h.frame],
    ['Differential', h.differential],
  ] as const) {
    if (!m.length) continue
    const cells = m.flatMap((row, i) =>
      row.flatMap((v, j) => (v === '0' ? [] : [i + 1 + ',' + (j + 1) + '=' + v])),
    )
    rows.push(
      name +
        ' = sheet(i:' +
        m.length +
        ',j:' +
        m[0].length +
        '; ' +
        ['0', ...cells].join('; ') +
        ')',
    )
  }
  return rows.join('\n')
}
