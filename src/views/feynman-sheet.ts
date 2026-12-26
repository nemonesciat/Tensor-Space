import { analyze, type Graph } from '../tensorscript/feynman.ts'

// Diagonal slots 1, 2, 3 are incoming fermion, outgoing fermion and photon.
// Taking the port trace sums all contributions without creating a cyclic program.
export function balanceSheet(g: Graph) {
  const { qed, vertices, legs, loops } = analyze(g)
  if (!qed) throw Error('Resolve QED ports before inserting.')
  const basis = [
    ...legs.slice(1).map((_, i) => 'p' + (i + 1)),
    ...qed.routing.chords.map((_, i) => 'k' + (i + 1)),
  ]
  const counts = 'QEDLoops = scalar(' + loops + ')\nQEDOrder = scalar(' + qed.coupling + ')'
  if (Math.max(vertices.length, basis.length) > 12) return counts
  const cells = ['0']
  vertices.forEach((v, i) =>
    g.edges.forEach(({ a, b, type }, j) => {
      if (v !== a && v !== b) return
      const port = type === 'photon' ? 3 : v === b ? 1 : 2
      for (const [name, n] of Object.entries(qed.routing.flow[j])) {
        cells.push(
          [i + 1, basis.indexOf(name) + 1, port, port].join(',') + '=' + (v === b ? n : -n),
        )
      }
    }),
  )
  return (
    counts +
    '\nQEDPorts = sheet(i:' +
    vertices.length +
    ',j:' +
    basis.length +
    ',a:3,b:3; ' +
    cells.join('; ') +
    ')\nQEDBalance = traceAxes(QEDPorts,3,4)'
  )
}
