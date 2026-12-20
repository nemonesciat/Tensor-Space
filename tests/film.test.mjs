import test from 'node:test'
import assert from 'node:assert/strict'
import { initialFilm, studyFilm, forms, shapes } from '../src/geometry/film.ts'
import { compileFields } from '../src/tensorscript/fields/calculus.ts'
const near = (x, y) => assert.ok(Math.abs(x - y) < 1e-9)
test('every film moves its interior while preserving its rim and boundary integral', () => {
  for (const shape of shapes.keys()) {
    const s = { ...initialFilm(), shape, n: 6 }
    const a = studyFilm(s),
      b = studyFilm({ ...s, h: -0.7 })
    a.rim.forEach((v, i) => v.point.forEach((x, j) => near(x, b.rim[i].point[j])))
    near(a.result.circulation, b.result.circulation)
    near(a.center.point[2] - b.center.point[2], 1.7)
    assert.deepEqual(compileFields(a.source).film, a.result)
    assert.ok(a.cells.every((cell) => Number.isFinite(cell.sample.density)))
  }
})
test('metric lens changes area, preserving fixed forms and signed flux', () => {
  const s = initialFilm(),
    a = studyFilm(s),
    b = studyFilm({ ...s, sigma: '0.65*exp(-5*((x-(0))^2+(y-(0))^2+(z-(1))^2))' })
  near(a.result.surface, b.result.surface)
  near(a.result.circulation, 2 * Math.PI)
  assert.ok(b.result.area > a.result.area)
  near(a.center.density, b.center.density * Math.exp(1.3))
  for (const alpha of forms) {
    const p = studyFilm({ ...s, alpha }),
      q = studyFilm({ ...s, alpha, sign: -1 })
    near(p.result.area, q.result.area)
    near(p.result.surface, -q.result.surface)
    near(p.result.circulation, -q.result.circulation)
  }
})
test('reject malformed project settings and multiline expressions', () => {
  for (const patch of [
    { u: 1, v: 1 },
    { shape: 4 },
    { alpha: '0,0,0)\nA = form1(x,y,z' },
    { sigma: '0;1' },
    { sign: 2 },
    { n: 33 },
    { zoom: NaN },
  ])
    assert.throws(() => studyFilm({ ...initialFilm(), ...patch }))
})
