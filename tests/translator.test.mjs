import test from 'node:test'
import assert from 'node:assert/strict'
import { runProgram } from '../src/schematic/schematic.ts'
import { diagramArchive, fromNode, lower } from '../src/schematic/translator.ts'
import { source, compareDiagrams, parseDiagram } from '../src/tensorscript/diagram.ts'
const base =
  'A = shear(t)\nB = rotate(1)\nx = vector(2,3,4)\nf = covector(3,1,2)\nC = compose(A,B)\ny = apply(C,x)\ng = pull(C,f)\nz = pair(g,y)\nP = outer(y,g)\nr = trace(P)\ns = trace(C)'
for (const name of ['C', 'y', 'g', 'z', 'P', 'r', 's'])
  test('insert live contraction ' + name, () => {
    const nodes = runProgram(base, 0)
    const d = fromNode(nodes, name)
    const { code, result } = lower(d, nodes, base)
    for (const t of [-1, 0, 1.5]) {
      const all = runProgram(base + '\n' + code, t)
      const v = (n) => all.find((m) => m.name === n).value
      assert.ok(v(name).every((x, i) => Math.abs(x - v(result)[i]) < 1e-9))
      assert.equal(compareDiagrams(source(d), source(fromNode(all, result))).status, 'equivalent')
    }
  })
test('no invented bindings, no silent output permutation', () => {
  const nodes = runProgram(base, 0),
    s = source(fromNode(nodes, 'C'))
  assert.throws(() => lower(parseDiagram(s), [], base))
  assert.throws(() => lower(parseDiagram(s.replace(/-> (.*),(.*)/, '-> $2,$1')), nodes, base))
})
test('SVG embeds data only and evidence is recalculated after import', () => {
  const nodes = runProgram(base, 0)
  const reference = source(fromNode(nodes, 'C'))
  const candidate = reference.replace('A[', 'X[').replace('B[', 'A[').replace('X[', 'B[')
  const positions = [
    { x: 130, y: 120 },
    { x: 330, y: 120 },
  ]
  const json = JSON.stringify({
    format: 'tensor-space/diagram/1',
    reference,
    candidate,
    positions,
    report: { status: 'equivalent' },
  })
  for (const input of [
    json,
    '<svg><metadata id="tensor-diagram">' + encodeURIComponent(json) + '</metadata></svg>',
  ]) {
    const saved = diagramArchive(input)
    assert.deepEqual(saved.positions, positions)
    assert.equal(
      compareDiagrams(source(saved.reference), source(saved.candidate)).status,
      'different',
    )
  }
  assert.throws(() => diagramArchive('<svg/>'))
  assert.throws(() => diagramArchive(json.replace('330', '-100')))
})
