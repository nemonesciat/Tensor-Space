import { analyze, momentum, type Graph } from '../tensorscript/feynman.ts'
import { atlas } from '../tensorscript/feynman-atlas.ts'

const keys = atlas.map(({ name, graph }) => ({ name, key: analyze(graph).qed!.key }))
export const tabs = ['Algebra', 'Tensor', 'Momentum', 'Topology']
export function readout(
  g: Graph,
  r: ReturnType<typeof analyze>,
  tab: string,
  edge: number,
  point: number,
) {
  const { qed: d, vertices, components, loops, problems } = r
  const topology =
    '<h3>Cycle rank · ' +
    loops +
    '</h3><p>E − V + C = ' +
    g.edges.length +
    ' − ' +
    g.points.length +
    ' + ' +
    components +
    ' (including leg endpoints)</p>'
  if (!d)
    return (
      topology +
      '<strong>Drawing · QED rules pending</strong><p>' +
      problems.join('<br>') +
      '</p><small>Scalar and gluon lines are for drawing only.</small>'
    )
  const { flow, external, chords } = d.routing
  const q = (i: number) => momentum(flow[i])
  const label = (i: number) => 'ℓ' + (i + 1)
  const e = g.edges[edge]
  const selected = e
    ? '<strong>' +
      label(edge) +
      ' · ' +
      e.type +
      ' · ' +
      (e.a + 1) +
      ' → ' +
      (e.b + 1) +
      '</strong><pre>' +
      (external.includes(edge)
        ? 'External · '
        : e.type === 'photon'
          ? 'D_μ' + (e.a + 1) + 'μ' + (e.b + 1)
          : 'S') +
      '(' +
      q(edge) +
      ')</pre>'
    : vertices.includes(point)
      ? '<strong>V' + (point + 1) + ' · −ie γ^μ' + (point + 1) + '</strong>'
      : ''
  if (tab === 'Topology')
    return (
      selected +
      topology +
      '<p>Independent chords (violet) · ' +
      (chords.map(label).join(', ') || 'none') +
      '<br>Closed fermion chains · ' +
      d.fermionLoops +
      '<br>Coupling · e^' +
      d.coupling +
      '</p><p>Symmetry factor 1. Fixing a labelled leg fixes all three distinct ports at each successive QED vertex.</p><strong>Atlas match · ' +
      (keys.find((k) => k.key === d.key)?.name ?? 'custom graph') +
      '</strong><p>Preserves fermion arrows and forgets external labels, coordinates and bends. A crossing adds no vertex.</p><details><summary>Canonical port code</summary><pre>' +
      d.key +
      '</pre></details>'
    )
  if (tab === 'Tensor')
    return (
      selected +
      '<h3>Index contractions</h3><pre>' +
      d.tensors.join('\n') +
      '</pre><p>Repeated spinor slots a, b and Lorentz indices μ contract. Unpaired slots are external. Each closed fermion chain contributes one trace.</p>'
    )
  if (tab === 'Momentum')
    return (
      selected +
      '<p>All p enter. p' +
      external.length +
      ' = −(' +
      external
        .slice(0, -1)
        .map((_, i) => 'p' + (i + 1))
        .join('+') +
      '). Line signs follow the listed direction.</p>' +
      g.edges
        .map(
          ({ a, b }, i) =>
            '<button data-line="' +
            i +
            '" aria-pressed="' +
            (edge === i) +
            '">' +
            label(i) +
            ' · ' +
            (a + 1) +
            ' → ' +
            (b + 1) +
            '　' +
            q(i) +
            (chords.includes(i) ? '　◆' : '') +
            '</button>',
        )
        .join('') +
      '<h3>Balance · incoming minus outgoing</h3><pre>' +
      vertices
        .map(
          (v) =>
            'V' +
            (v + 1) +
            '　' +
            g.edges
              .map(({ a, b }, j) => (a === v ? '−' + label(j) : b === v ? '+' + label(j) : ''))
              .join('') +
            ' = 0',
        )
        .join('\n') +
      '</pre>'
    )
  return (
    selected +
    '<h3>Amputated kernel</h3><pre>' +
    d.amplitude +
    '</pre><p>Feynman gauge · one massive species</p><pre>S(q) = i(γ·q + m)/(q² − m² + i0)\nD_μν(q) = −iη_μν/(q² + i0)\nV^μ = −ieγ^μ</pre><small>Formal integrand. Each closed fermion chain contributes −1. Supply external states, relative exchange signs, the conservation delta and regularization separately.</small>'
  )
}
