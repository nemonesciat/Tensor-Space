import test from 'node:test'
import assert from 'node:assert/strict'
import { classic, modify } from '../src/geometry/sculpt.ts'
import { runProgram, programs } from '../src/schematic/schematic.ts'
import { atlas } from '../src/library/atlas.ts'
test('atlas workloads execute across parameter range', () => {
  for (const { id } of atlas)
    for (const t of [-2, 0, 0.5, 2]) assert.ok(runProgram(programs[id], t).length)
  for (const id of ['atlas-boost', 'light', 'spaceform', 'symplectic'])
    assert.ok(
      runProgram(programs[id], 1)
        .at(-1)
        .value.every((x) => Math.abs(x) < 1e-12),
    )
})
test('4D projection dimensions by elimination on all basis tensors', () => {
  const s = { labels: [...'ijkl'], sizes: [4, 4, 4, 4] }
  let rows = Array.from({ length: 256 }, (_, i) =>
    Array.from({ length: 256 }, (_, j) => +(i === j)),
  )
  for (const [k, op] of classic.entries()) {
    rows = rows.map((v) => modify(s, v, op))
    const pivots = new Map()
    for (const row of rows) {
      const v = row.slice()
      for (let i = 0; i < 256; i++)
        if (Math.abs(v[i]) > 1e-9) {
          if (!pivots.has(i)) {
            pivots.set(
              i,
              v.map((x) => x / v[i]),
            )
            break
          }
          const p = pivots.get(i),
            a = v[i]
          for (let j = i; j < 256; j++) v[j] -= a * p[j]
        }
    }
    assert.equal(pivots.size, [96, 36, 21, 20, 10][k])
  }
})
test('both Weyl projections have zero metric trace', () => {
  const n = runProgram(programs.riemann, 0.5)[0]
  assert.throws(() => modify(n.axes, n.value, 'weyl4'))
  const r = classic.slice(0, 4).reduce((v, key) => modify(n.axes, v, key), n.value)
  for (const op of ['weyl4', 'weylL']) {
    const w = modify(n.axes, r, op)
    for (let j = 0; j < 4; j++)
      for (let l = 0; l < 4; l++)
        assert.ok(
          Math.abs(
            [0, 1, 2, 3].reduce(
              (x, i) => x + (i === 3 && op === 'weylL' ? -1 : 1) * w[i * 68 + j * 16 + l],
              0,
            ),
          ) < 1e-10,
        )
  }
})
import { prove, scripts } from '../src/proofs/statements.ts'
test('lemma substitutions, scope and exact residuals', () => {
  for (const src of Object.values(scripts)) prove(src)
  assert.deepEqual(prove(scripts['Product of three']).results[1].uses, ['Product', 'Product'])
  for (const src of [
    'lemma X(A,B): A*B=B*A\ncheck',
    scripts['Commuting maps'] + '\nlemma Y(A,B,C): A=A\nuse Commute(A,B,C)\ncheck',
    scripts['Product of three'].replace('Product(A,C,D)', 'Product(C,A,D)'),
    'lemma Z(A): A=B\ncheck',
  ])
    assert.throws(() => prove(src))
})
import { execution, sweep, sumTrace } from '../src/schematic/instruments.ts'
test('execution trace, indexed component contributions and failed samples', () => {
  const g = runProgram(programs.sheets, 0.5)
  assert.equal(
    sumTrace(g[2], g, 0).reduce((s, x) => s + x.value, 0),
    1,
  )
  const nested = execution(runProgram(programs.jacobi, 0.5))
  assert.ok(nested.findIndex((x) => x.path === 'bc.xy') < nested.findIndex((x) => x.path === 'bc'))
  const r = sweep('A = stretch(t,1,2)\nB = inverse(A)', 'B', 0)
  assert.ok(r[20].error)
  assert.equal(r[30].det, 0.5)
  const m = runProgram(programs.indexed, 0.5)
  assert.ok(sumTrace(m[3], m, 0).length === 3)
})
import { observe } from '../src/algebra/residues.ts'
test('finite observations distinguish tying and valuation loss', () => {
  const alt = [0, 1, -1, 0],
    z = [0, 0, 0, 0]
  assert.equal(observe(alt, z, 3, 1, true, false).different, 0)
  assert.equal(observe(alt, z, 3, 1, false, false).count, 81)
  assert.ok(observe(alt, z, 3, 1, false, false).different > 0)
  const compare = (h) => observe([1, 0, 0, 2], [1, 0, 0, 0], 2, h, false, true)
  assert.equal(compare(2).different, 0)
  assert.ok(compare(3).different > 0)
  assert.throws(() => compare(5))
})
import { charts, field } from '../src/geometry/fields.ts'
test('Cartan formula in four charts, flow and singularity rejection', () => {
  for (const x of Object.values(charts)) {
    const f = field(x, 0.2)
    for (const [u, v] of [
      [0.3, 0.2],
      [-0.7, 0.4],
      [0, 0],
    ])
      assert.ok(f.sample(u, v).error < 1e-7)
  }
  const f = field(charts.Plane, 0)
  assert.ok(Math.abs(f.sample(0.5, 0).exterior - 2) < 1e-8)
  assert.ok(Math.abs(Math.hypot(...f.flow(0.5, 0).at(-1)) - 0.5) < 1e-5)
  assert.throws(() =>
    field(
      charts.Plane.map(() => '0'),
      0,
    ).sample(0, 0),
  )
})
import { collection, describeSource } from '../src/library/registry.ts'
import { catalog } from '../src/library/catalog.ts'
test('public entries have resolvable dependencies and invalid notebook records fail', () => {
  const pack = collection()
  assert.ok(catalog(pack).length > 30)
  for (const { record: r } of pack.entries) {
    const g = describeSource(r.source, 'layout' in r ? false : true)
    for (const n of g) assert.ok(n.deps.every((k) => g.some((d) => d.key === k)))
  }
  pack.entries.at(-1).record.source = 'lemma Wrong(A): A=0\ncheck'
  assert.throws(() => catalog(pack))
})
import { leanSource, matchReport } from '../src/proofs/lean-export.ts'
import fs from 'node:fs'
test('Lean matches require the exact source and generated declarations', () => {
  const report = JSON.parse(fs.readFileSync('formal/checked.json', 'utf8'))
  for (const e of report.examples) {
    assert.equal(matchReport(e.source, report.examples), e)
    assert.equal(matchReport(e.source + '\n', report.examples), undefined)
    assert.equal(matchReport(e.source, [{ ...e, code: e.code + ' ' }]), undefined)
    assert.doesNotMatch(e.code, /sorry|admit/)
  }
  assert.match(leanSource(scripts['Commuting maps']), /h1 : /)
  assert.equal(leanSource(scripts['Product of three']).match(/rw \[ts_Product/g).length, 2)
  assert.throws(() => leanSource('lemma Bad(A): A=0\ncheck'))
})
import { readChart } from '../src/geometry/fields.ts'
test('saved chart validates input before replacing the current patch', () => {
  const c = { expressions: charts.Saddle, sliders: [0.2, 0.3, 0.4, 0.5] }
  assert.deepEqual(readChart(JSON.parse(JSON.stringify(c))), c)
  assert.throws(() => readChart({ ...c, sliders: [0, 0, 1, 2] }))
  assert.throws(() => readChart({ ...c, expressions: ['x'] }))
})
