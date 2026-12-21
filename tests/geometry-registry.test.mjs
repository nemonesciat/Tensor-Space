import test from 'node:test'
import assert from 'node:assert/strict'
import { geometryRegistry } from '../src/project/geometry.ts'
import { archive } from '../src/project/archive.ts'

function setup() {
  const r = geometryRegistry(),
    file = archive()
  file.register('diskRegistry', r.snapshot, r.prepare, r.fallback)
  return { r, file }
}
test('project v1 migration, linked replay, damaged references stay atomic', () => {
  const { r, file } = setup()
  const old = JSON.parse(file.save())
  delete old.sections.diskRegistry
  r.connect('linked')
  const good = JSON.parse(file.save())
  file.open(old)
  assert.equal(r.current.mode, 'detached')
  file.open(good)
  const before = file.save()
  for (const corrupt of [
    (g) => g.gluing.input.revision++,
    (g) => g.atlas.ir.geometry.radius++,
    (g) => delete g.gluing,
    (g) => (g.point = [99, 0]),
    (g) => (g.atlas.ir.source = g.gluing.ir.source),
  ]) {
    const bad = JSON.parse(before)
    corrupt(bad.sections.diskRegistry)
    assert.throws(() => file.open(bad))
    assert.equal(file.save(), before)
  }
})
test('only dependent revisions change and pinned objects survive reload', () => {
  const { r, file } = setup()
  r.connect('linked')
  const s = r.current
  r.edit('atlas', s.atlas.replace('probe = 0.15', 'probe = 0.2'), 'Probe')
  assert.equal(r.current.gluingRev, s.gluingRev)
  assert.equal(r.current.atlasDisk, s.atlasDisk)
  r.connect('pinned')
  r.edit('atlas', r.current.atlas.replace('1.65', '1.4'), 'Radius')
  file.open(JSON.parse(file.save()))
  assert.equal(r.current.gluing, s.gluing)
  assert.throws(() => r.edit('gluing', r.current.gluing.replace('1.65', '1.4'), 'Radius'), /pinned/)
  r.connect('detached')
  r.edit('gluing', r.current.gluing.replace('1.65', '1.1'), 'Radius')
  assert.match(r.current.atlas, /1.4/)
})
test('a drag counts once, revision numbers are not reused on a branch', () => {
  const { r } = setup()
  r.connect('linked')
  const before = r.current
  r.gesture('atlas', true)
  for (let n = 1; n <= 5; n++) r.edit('atlas', before.atlas.replace('1.65', '1.' + n), 'Drag')
  r.gesture('atlas', false)
  const last = r.current
  r.undo()
  assert.deepEqual(r.current, before)
  r.edit('atlas', before.atlas.replace('1.65', '1.2'), 'Branch')
  assert.ok(r.current.atlasDisk > last.atlasDisk)
  assert.equal(r.redoable, false)
})
