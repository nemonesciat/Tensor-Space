import test from 'node:test'
import assert from 'node:assert/strict'
import { transcribe } from '../src/schematic/notation.ts'
import { figure } from '../src/publication/figure.ts'
import { runProgram } from '../src/schematic/schematic.ts'
test('mixed indices, TeX, Euclidean slots and named intermediates', () => {
  const a = transcribe('C^{i}_{k}=A^i_j B^j_k\nv^i = C^i_k x^k')
  assert.deepEqual(a.samples, ['A', 'B', 'x'])
  assert.equal(a.scene.source, transcribe('C[i,k]=A[i,j] B[j,k]\nv[i]=C[i,k] x[k]').scene.source)
  assert.match(figure(a.scene).svg, /v\[i\] = C\[i,k\] x\[k\]/)
  assert.match(transcribe('s=A_jj').scene.source, /s\[\]/)
  const { scene } = transcribe('v_i=T_{ijk} x_j y_k')
  assert.deepEqual(runProgram(scene.source, scene.t).at(-1).value, [1, 4, 9])
})
test('reject ambiguous or unsupported input', () => {
  for (const bad of [
    'v^i=A^i_j x_j',
    's=A_ij',
    'v_i=A_ij + B_ij',
    'a_i=A_jk',
    'x_i=A_ij x_j',
    'v_i=script()',
    'v_i=A_{ij} w_?',
  ])
    assert.throws(() => transcribe(bad), bad)
})
