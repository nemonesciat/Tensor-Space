import { evidence } from '../src/views/tsr-evidence.ts'
import { snapshot } from '../src/views/tsr-grid.ts'
import test from 'node:test'
import assert from 'node:assert/strict'
import { compile, evaluate, dimensions } from '../src/tensorscript/core.ts'
import { workbench } from '../src/tensorscript/bridge.ts'
import { library } from '../src/tensorscript/language/catalog.ts'
import { exampleFor } from '../src/tensorscript/language/imports.ts'
import { insertLibrary } from '../src/views/tsr-library.ts'
import { runProgram } from '../src/schematic/schematic.ts'

test('library examples agree with exact traces, snapshots or projected schematics', () => {
  for (const e of library) {
    const p = compile(exampleFor(e)),
      r = evaluate(p)
    assert.ok(r.checks.length && r.checks.every(Boolean))
    if (p.nodes.some((n) => n.wire || n.op === 'ord' || n.op === 'primePart')) {
      assert.throws(() => workbench(p))
      for (const [i, c] of p.checks.entries())
        assert.match(evidence(p, r, i), c.quantifier === 'exists' ? /^Witness/ : /^Equal/)
      for (const n of p.nodes.filter((n) => n.kind === 'tensor'))
        assert.deepEqual(runProgram(snapshot(p, n, r), 0)[0].value.map(String), r.values[n.name])
      continue
    }
    const nodes = runProgram(workbench(p), 0)
    assert.equal(nodes.length, p.nodes.length)
    p.nodes.forEach((n, i) => {
      const [, cols] = dimensions(p, n)
      const stride = n.kind === 'map' ? 3 : cols
      const v = r.values[n.name].map(
        (_, j) => nodes[i].value[Math.floor(j / cols) * stride + (j % cols)],
      )
      assert.deepEqual(v.map(String), r.values[n.name], e.id + ' ' + n.name)
    })
  }
})
test('editor inserts aliases after spaces without rewriting drafts', () => {
  const draft =
    '# test\nspace Plane = 2\n\nG : Plane -> Plane = matrix(-1,0,0,1)\nx : Plane = vector(2,3)\na = lower(G,x)'
  const flat = library.find((e) => e.id === 'metric.flat')
  for (const inline of [true, false]) {
    const { text, start, length } = insertLibrary(draft, flat, 'Plane', 'lower', inline)
    assert.equal(text.slice(0, start) + text.slice(start + length + 1), draft)
    assert.deepEqual(evaluate(compile(text)).values.a, ['-2', '3'])
    assert.throws(() => insertLibrary(text, flat, 'Plane', 'lower', inline), /already/)
  }
  assert.throws(() => insertLibrary(draft, flat, 'Missing', 'lower', false), /Unknown/)
})
