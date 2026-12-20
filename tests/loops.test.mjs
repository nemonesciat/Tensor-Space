import test from 'node:test'
import assert from 'node:assert/strict'
import { initialLoop, studyLoop, moving, surface, tau } from '../src/geometry/loops.ts'
import { drawLoop } from '../src/views/loops-plot.ts'
import { runProgram } from '../src/schematic/schematic.ts'
import { literalEdits, runDraft } from '../src/views/inline-code.ts'
import { startSeams, stitch } from '../src/geometry/seams.ts'
import { experiments } from '../src/tensorscript/experiments.ts'
const near = (a, b) => a.forEach((x, i) => assert.ok(Math.abs(x - b[i]) < 1e-7, x + ' vs ' + b[i]))
const ctx = new Proxy(
  {},
  {
    get:
      () =>
      (...args) =>
        args.filter((x) => typeof x === 'number').forEach((x) => assert.ok(Number.isFinite(x))),
  },
)
test('moving components and schematic agree with TensorScript over two circuits', () => {
  for (const model of [0, 1, 2, 3]) {
    const s = { ...initialLoop(), model },
      study = studyLoop(s)
    const graph = runProgram(study.schematic, 0)
    for (const phase of [0, 0.5, 1, 1.5, 2]) {
      const scene = { ...s, phase }
      drawLoop({ getContext: () => ctx }, scene, study)
      if (phase === 1 || phase === 2) {
        const sample = moving(scene, study),
          name = phase === 1 ? 'after' : 'back'
        near(sample.v, study.get(phase === 1 ? 'once' : 'twice').data)
        near(sample.T, study.get(name).data)
        near(sample.T, graph.find((x) => x.name === name).value)
      }
    }
    near(study.get('once').data, model === 1 ? [0, 1] : [0, -1])
    near(study.get('orientation').data, [model === 0 ? -1 : 1])
  }
})
test('Möbius gluing reverses the transverse basis and restores diagonal maps', () => {
  near(surface(0, tau, 0.3).p, surface(0, 0, -0.3).p)
  near(
    surface(0, tau, 0).dv,
    surface(0, 0, 0).dv.map((x) => -x),
  )
  const s = { ...initialLoop(), T: [1, 0, 0, 2] }
  near(studyLoop(s).get('after').data, s.T)
  assert.throws(() => studyLoop({ ...s, steps: 0 }))
})
test('inline drafts replay, map component edits, reject incompatible scene changes', () => {
  const { source } = stitch(startSeams()),
    names = ['vA', 'aA', 'TA']
  const edited = source.replace('1,0.55)', '2,3)')
  assert.deepEqual(literalEdits(edited, source, names)[0], [2, 3])
  assert.match(runDraft(edited), /readC/)
  assert.throws(() => literalEdits(edited + '\nextra = det(TA)', source, names))
  const loop = studyLoop(initialLoop()).source
  assert.deepEqual(literalEdits(loop.replace('; 0,1)', '; 1,0)'), loop, ['x', 'T'])[0], [1, 0])
  assert.throws(() => literalEdits(loop.replaceAll('128', '256'), loop, ['x', 'T']))
  assert.match(runDraft(experiments.film), /Area/)
  assert.match(runDraft(experiments.stokes), /flux/)
  assert.throws(() => runDraft('bad input'))
})
