import assert from 'node:assert/strict'
import { constrain } from '../src/views/toolboxes.ts'
assert.deepEqual(constrain({ x: 900, y: -20, w: 400, h: 300 }, 900, 700), {
  x: 496,
  y: 4,
  w: 400,
  h: 300,
})
assert.deepEqual(constrain({ x: 0, y: 0, w: 500, h: 500 }, 250, 150), {
  x: 4,
  y: 4,
  w: 242,
  h: 142,
})

import { labGroup } from '../src/views/workstation.ts'
import { readFileSync } from 'node:fs'
assert.equal(labGroup('sheetLab'), labGroup('reliefLab'))
assert.notEqual(labGroup('tsrLab'), labGroup('programLab'))
const page = readFileSync('Tensor Space.html', 'utf8')
for (const id of ['workspaceLayout', 'diagramWindow', 'benchGraph', 'probePane', 'plotHandle'])
  assert.equal(page.split('id="' + id + '"').length, 2, id)
