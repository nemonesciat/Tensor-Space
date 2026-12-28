import { JSDOM } from 'jsdom'
import fs from 'node:fs'
import assert from 'node:assert/strict'
import test from 'node:test'
// Boot the self-contained bundle in a synthetic DOM. Stub drawing and layout only.
function syntheticWorkbench(path = '') {
  const s = fs.readFileSync('Tensor Space.html', 'utf8')
  const { window: w } = new JSDOM(s, {
    runScripts: 'outside-only',
    url: 'https://example.invalid/' + path,
  })
  const ctx = new Proxy(
    {},
    {
      get: (t, k) =>
        k === 'createImageData'
          ? (x, y) => ({ data: new Uint8ClampedArray(x * y * 4) })
          : k === 'measureText'
            ? () => ({ width: 12 })
            : () => ctx,
    },
  )
  w.HTMLCanvasElement.prototype.getContext = function (t) {
    return t === '2d' ? ctx : null
  }
  Object.assign(w, {
    TextEncoder,
    TextDecoder,
    structuredClone,
    requestAnimationFrame: () => 1,
    cancelAnimationFrame: () => {},
    ResizeObserver: class {
      observe() {}
      disconnect() {}
    },
    matchMedia: () => ({ matches: false, addEventListener() {} }),
  })
  w.HTMLDialogElement.prototype.close = function () {
    this.open = false
  }
  w.HTMLDialogElement.prototype.showModal = function () {
    this.open = true
  }
  w.console.error = () => {}
  const errors = []
  w.addEventListener('error', (e) => errors.push(e.message))
  const el = (id) => w.document.getElementById(id)
  return { w, el, errors, ctx }
}
test('C1 classifies a probe, changes topology, rejects broken squares and exports a sheet', () => {
  const { w, el, errors } = syntheticWorkbench('cohomology-105.html')
  try {
    w.HTMLElement.prototype.scrollTo = () => {}
    w.eval(w.document.querySelector('script').textContent)
    const lab = el('cochainLab'),
      q = (k) => lab.querySelector('[data-' + k + ']')
    assert.equal(lab.hidden, false)
    assert.equal(el('library').open, false)
    assert.match(q('witness').textContent, /Survives/)
    q('shift').click()
    assert.equal(q('total').textContent, 'Σ = 1')
    q('fill').click()
    assert.match(q('witness').textContent, /Not closed/)
    q('vector').value = '2,3,-5'
    q('test').click()
    assert.match(q('witness').textContent, /Boundary/)
    q('matrix').querySelector('input').value = '0'
    q('update').click()
    assert.match(q('error').textContent, /basis vector/)
    q('ex').value = '1'
    q('ex').onchange()
    assert.match(q('basis').textContent, /0, -1, 1, 0/)
    q('sheet').click()
    assert.match(el('benchSource').value, /AdaptedFrame = sheet/)
    q('integral').click()
    assert.equal(el('arithmeticLab').hidden, false)
    assert.match(
      el('arithmeticLab').querySelector('[data-group]').textContent,
      /Imported C1 degree 0/,
    )
    assert.deepEqual(errors, [])
  } finally {
    w.close()
  }
})
test('C2 switches primes and powers, edits lattice data and sends snapshots', () => {
  const { w, el, errors } = syntheticWorkbench('arithmetic-106.html')
  try {
    w.HTMLElement.prototype.scrollTo = () => {}
    w.eval(w.document.querySelector('script').textContent)
    const lab = el('arithmeticLab'),
      q = (k) => lab.querySelector('[data-' + k + ']')
    assert.equal(lab.hidden, false)
    assert.equal(el('library').open, false)
    assert.match(q('loss').textContent, /separate modulo 8/)
    assert.equal(q('kernel').textContent, '4')
    q('power').value = '2'
    q('power').oninput()
    assert.match(q('loss').textContent, /coincide modulo 4/)
    q('place="5"').click()
    assert.match(q('solution').textContent, /One local solution/)
    q('sample').value = '6'
    q('sample').onchange()
    q('place="2"').click()
    assert.match(q('group').textContent, /Extra classes/)
    q('cells').querySelector('input').value = '3'
    q('apply').click()
    assert.equal(q('kernel').textContent, '1')
    q('send').click()
    assert.match(el('benchSource').value, /Smith = sheet/)
    q('code').value = 'domain Int\n' + q('code').value
    q('run').click()
    assert.equal(q('message').textContent, '')
    q('prime').value = '4'
    q('prime').onchange()
    assert.match(q('message').textContent, /composite/)
    assert.deepEqual(errors, [])
  } finally {
    w.close()
  }
})
test('linked views follow, pin by identity, detach and reject name reuse', async () => {
  const { w, el, errors } = syntheticWorkbench('linked-111.html')
  const child = new JSDOM('<!doctype html><html><head></head><body></body></html>').window
  try {
    w.HTMLElement.prototype.scrollTo = () => {}
    w.eval(w.document.querySelector('script').textContent)
    await Promise.resolve()
    const proof = el('linkedProof'),
      components = el('linkedComponents')
    assert.equal(proof.hidden, false)
    assert.equal(components.hidden, false)
    for (const p of w.document.querySelectorAll('.kit.experiment'))
      assert.ok(p.parentElement.querySelector('.linkedObject'), p.parentElement.id)
    const source = el('benchSource')
    function run(text) {
      source.value = text
      source.dispatchEvent(new w.Event('input'))
      el('runBench').click()
    }
    const click = (name) =>
      el('benchCards')
        .querySelector('[title^="' + name + ' ="]')
        .click()
    run('A = shear(2)\nB = stretch(2,3,4)')
    click('B')
    assert.match(proof.querySelector('.linkResult').textContent, / = 36$/)
    const pin = () => proof.querySelector('[title="Keep this identity in this panel"]').click()
    pin()
    click('A')
    assert.match(components.querySelector('.linkedObject summary').textContent, /A  \//)
    assert.match(proof.querySelector('summary').textContent, /Pinned · B/)
    w.open = () => child
    proof.querySelector('.floatHead button').click()
    assert.equal(proof.ownerDocument, child.document)
    run('A = shear(2)\nB = stretch(2,4,4)')
    assert.match(proof.querySelector('.linkResult').textContent, / = 64$/)
    let saved
    w.Blob = Blob
    w.URL.createObjectURL = (b) => {
      saved = b
      return 'blob:local'
    }
    w.URL.revokeObjectURL = () => {}
    w.HTMLAnchorElement.prototype.click = () => {}
    const project = el('projectDialog')
    project.querySelector('[data-write]').click()
    assert.ok(saved, project.querySelector('[role=status]').textContent)
    run('A = shear(2)')
    run('A = shear(2)\nB = stretch(2,3,4)')
    assert.match(proof.querySelector('summary').textContent, /unavailable/)
    assert.equal(proof.querySelector('.linkResult'), null)
    child.dispatchEvent(new child.Event('pagehide'))
    const file = project.querySelector('input[type=file]')
    Object.defineProperty(file, 'files', { get: () => [saved] })
    project.showModal()
    await file.onchange()
    assert.equal(project.open, false, project.querySelector('[role=status]').textContent)
    await Promise.resolve()
    assert.match(proof.querySelector('.linkResult').textContent, / = 64$/)
    assert.deepEqual(errors, [])
  } finally {
    child.close()
    w.close()
  }
})

test('display studio shares the live schematic and restores named and project layouts', async () => {
  const { w, el, errors } = syntheticWorkbench('displays-110.html')
  const children = []
  let blocked = true
  w.open = (_url, _name, features) => {
    if (blocked && children.length === 1) return null
    const x = new JSDOM('<!doctype html><html><head></head><body></body></html>').window
    x.features = features
    x.addEventListener('error', (e) => errors.push(e.message))
    children.push(x)
    return x
  }
  try {
    w.HTMLElement.prototype.scrollTo = () => {}
    w.eval(w.document.querySelector('script').textContent)
    const dialog = el('displayDialog'),
      q = (k) => dialog.querySelector('[data-' + k + ']')
    assert.equal(dialog.open, true)
    const source = el('benchSource'),
      run = el('runBench'),
      render = el('probePane'),
      formula = el('nodeFormula'),
      graph = el('diagramWindow')
    q('three').click()
    assert.match(q('message').textContent, /blocked/)
    blocked = false
    q('panel="benchDock"').click()
    assert.equal(children.length, 2)
    assert.equal(render.ownerDocument, children[0].document)
    assert.equal(source.ownerDocument, children[1].document)
    assert.equal(graph.ownerDocument, w.document)
    source.value = 'TestMap = shear(2)\nOther = rotate(1)'
    source.dispatchEvent(new w.Event('input'))
    run.click()
    assert.ok(graph.querySelector('[data-name="TestMap"]'))
    assert.match(formula.textContent, /TestMap|Other/)
    const script = el('tsrLab'),
      ts = script.querySelector('textarea')
    const tabs = children[1].document.querySelectorAll('.codeTabs button')
    tabs[1].click()
    assert.equal(script.ownerDocument, source.ownerDocument)
    graph.querySelector('[title^="Other ="]').click()
    await Promise.resolve()
    assert.match(formula.textContent, /Other/)
    assert.match(children[1].document.querySelector('.codeTabs small').textContent, /Other/)
    ts.value = '# My independent draft'
    tabs[0].click()
    assert.equal(ts.value, '# My independent draft')
    assert.equal(script.ownerDocument, w.document)
    tabs[1].click()
    q('name').value = 'Research'
    q('save').click()
    assert.match(q('list').textContent, /Research/)
    let saved
    w.Blob = Blob
    w.URL.createObjectURL = (b) => {
      saved = b
      return 'blob:local'
    }
    w.URL.revokeObjectURL = () => {}
    w.HTMLAnchorElement.prototype.click = () => {}
    const project = el('projectDialog')
    project.querySelector('[data-write]').click()
    assert.ok(saved, project.querySelector('[role=status]').textContent)
    const record = JSON.parse(await saved.text())
    assert.deepEqual(record.sections.displays.map((r) => r.id).sort(), ['benchDock', 'probePane'])
    q('home').click()
    assert.equal(el('benchSource'), source)
    assert.equal(el('tsrLab'), script)
    assert.equal(ts.value, '# My independent draft')
    q('load').click()
    assert.equal(children.length, 4)
    assert.equal(script.ownerDocument, source.ownerDocument)
    assert.match(children[2].features, /left=/)
    assert.equal(source.value, 'TestMap = shear(2)\nOther = rotate(1)')
    q('home').click()
    q('panel="diagramWindow"').click()
    assert.equal(graph.ownerDocument, children[4].document)
    source.value = 'NextMap = shear(1)'
    run.click()
    assert.ok(graph.querySelector('[data-name="NextMap"]'))
    q('home').click()
    q('close').click()
    const file = project.querySelector('input[type=file]')
    Object.defineProperty(file, 'files', { get: () => [saved] })
    project.showModal()
    await file.onchange()
    assert.equal(project.open, false, project.querySelector('[role=status]').textContent)
    assert.equal(children.length, 5)
    assert.equal(el('restoreDisplays').hidden, false)
    el('restoreDisplays').click()
    q('load').click()
    assert.equal(children.length, 7)
    assert.equal(source.value, 'TestMap = shear(2)\nOther = rotate(1)')
    q('linked').click()
    assert.equal(render.ownerDocument, w.document)
    assert.equal(children.length, 9)
    graph.querySelector('[title^="TestMap ="]').click()
    await Promise.resolve()
    assert.match(
      children[7].document.querySelector('#linkedComponents summary').textContent,
      /TestMap/,
    )
    assert.match(
      children[8].document.querySelector('#linkedProof .linkResult').textContent,
      / = 1$/,
    )
    q('home').click()
    assert.deepEqual(errors, [])
  } finally {
    for (const x of children) x.close()
    w.close()
  }
})

test('descent propagates, diagnoses, probes and returns the original panel across documents', () => {
  const { w, el, errors } = syntheticWorkbench('descent-109.html')
  const child = new JSDOM('<!doctype html><html><head></head><body></body></html>').window
  try {
    w.HTMLElement.prototype.scrollTo = () => {}
    w.eval(w.document.querySelector('script').textContent)
    const panel = el('descentLab'),
      q = (k) => panel.querySelector('[data-' + k + ']')
    assert.equal(panel.hidden, false)
    const pop = [...panel.querySelectorAll('button')].find((b) => b.textContent === 'Pop out')
    w.open = () => null
    pop.click()
    assert.equal(panel.ownerDocument, w.document)
    w.open = () => child
    pop.click()
    assert.equal(panel.ownerDocument, child.document)
    for (let i = 0; i < 3; i++) q('next').click()
    assert.match(q('state').textContent, /Blocked/)
    q('test').click()
    assert.equal(el('cochainLab').hidden, false)
    q('v="0"').click()
    assert.match(q('state').textContent, /Global section found/)
    q('code').value = 'draft'
    child.dispatchEvent(new child.Event('pagehide'))
    assert.equal(el('descentLab'), panel)
    assert.equal(q('code').value, 'draft')
    q('revert').click()
    q('ex').value = '1'
    q('ex').dispatchEvent(new w.Event('change'))
    q('next').click()
    assert.match(q('values').textContent, /-2, -3/)
    pop.click()
    pop.click()
    assert.equal(el('descentLab'), panel)
    assert.deepEqual(errors, [])
  } finally {
    child.close()
    w.close()
  }
})

test('Cover refinement separates global obstruction, failed triple and exact data', () => {
  const { w, el, errors } = syntheticWorkbench('covers-108.html')
  try {
    w.HTMLElement.prototype.scrollTo = () => {}
    w.eval(w.document.querySelector('script').textContent)
    const panel = el('coverLab'),
      q = (k) => panel.querySelector('[data-' + k + ']')
    assert.equal(panel.hidden, false)
    assert.match(q('finding').textContent, /Global obstruction/)
    q('fill').click()
    assert.match(q('finding').textContent, /ABC = 1/)
    q('repair').click()
    assert.match(q('finding').textContent, /Reconstructed/)
    q('cell').value = '4'
    q('cell').dispatchEvent(new w.Event('change', { bubbles: true }))
    assert.match(q('finding').textContent, /Local inconsistency/)
    q('ex').value = '3'
    q('ex').dispatchEvent(new w.Event('change'))
    q('fill').click()
    assert.match(q('finding').textContent, /ABCD = -1/)
    q('code').value = 'bad'
    q('run').click()
    assert.match(q('error').textContent, /Expected/)
    q('revert').click()
    q('c1').click()
    assert.equal(el('cochainLab').hidden, false)
    assert.deepEqual(errors, [])
  } finally {
    w.close()
  }
})

test('C3 joins sections, detects a twist, protects drafts and exports the same map', () => {
  const { w, el, errors } = syntheticWorkbench('sections-107.html')
  try {
    w.HTMLElement.prototype.scrollTo = () => {}
    w.eval(w.document.querySelector('script').textContent)
    const panel = el('sectionLab'),
      q = (k) => panel.querySelector('[data-' + k + ']')
    assert.equal(panel.hidden, false)
    assert.match(q('count').textContent, /2 surviving/)
    q('toggle="2"').click()
    assert.match(q('count').textContent, /1 surviving/)
    assert.match(q('status').textContent, /Fails on CA/)
    q('v="0"').click()
    assert.match(q('status').textContent, /Survives/)
    q('lost').click()
    assert.match(q('status').textContent, /Fails on CA/)
    q('c1').click()
    assert.equal(el('cochainLab').hidden, false)
    q('c2').click()
    assert.equal(el('arithmeticLab').hidden, false)
    q('code').value = 'bad'
    q('toggle="2"').click()
    assert.equal(q('toggle="2"').checked, true)
    q('run').click()
    assert.match(q('note').textContent, /Begin/)
    q('new').click()
    assert.equal(q('code').value, 'bad')
    q('revert').click()
    q('new').click()
    q('add').click()
    for (const name of ['A', 'B']) {
      const node = q('space="' + name + '"')
      q('space').ownerSVGElement.setPointerCapture = () => {}
      node.dispatchEvent(new w.Event('pointerdown', { bubbles: true }))
      node.dispatchEvent(new w.Event('pointerup', { bubbles: true }))
    }
    assert.match(q('code').value, /seam C A B/)
    assert.deepEqual(errors, [])
  } finally {
    w.close()
  }
})

test('the QED link opens the editor on the visible Workbench without a modal', () => {
  const { w, el, errors } = syntheticWorkbench('qed-104.html')
  try {
    w.eval(w.document.querySelector('script').textContent)
    assert.equal(el('bench').hidden, false)
    assert.equal(el('qedLab').hidden, false)
    el('qedLab').querySelector('[data-c1]').click()
    assert.equal(el('cochainLab').hidden, false)
    assert.match(el('cochainLab').querySelector('[data-stats]').textContent, /Betti \(1, 1\)/)
    assert.equal(el('library').open, false)
    assert.deepEqual(errors, [])
  } finally {
    w.close()
  }
})
test('the release bundle loads a map, binds Workbench and opens geometry labs', async () => {
  const { w, el, errors, ctx } = syntheticWorkbench()
  try {
    w.eval(w.document.querySelector('script').textContent)
    assert.match(el('readout').textContent, /1\/1/)
    for (const id of ['spaces', 'benchTab', 'curvature', 'benchTab']) {
      el(id).click()
      assert.equal(el('bench').hidden, id !== 'benchTab')
    }
    el('library').close()
    const card = (k) => el('benchCards').querySelector('[data-name="' + k + '"]')
    const key = (key, ctrlKey = false) =>
      w.document.body.dispatchEvent(
        new w.KeyboardEvent('keydown', { key, ctrlKey, bubbles: true, cancelable: true }),
      )
    w.HTMLElement.prototype.scrollTo = () => {}
    w.HTMLElement.prototype.showPopover = function () {
      this.hidden = false
    }
    w.HTMLElement.prototype.hidePopover = function () {
      this.hidden = true
    }
    const modes = Array.from(el('workshopStrip').querySelectorAll('.wsModes button'))
    const draft = el('benchSource').value
    el('translateDiagram').click()
    const editor = el('translator')
    const diagramAction = (key) => editor.querySelector('[data-' + key + ']').click()
    assert.equal(editor.hidden, false)
    assert.match(editor.querySelector('[data-verdict]').textContent, /Equivalent/)
    const dot = () => editor.querySelector('circle[fill="#67eadc"]')
    dot().dispatchEvent(new w.MouseEvent('click', { bubbles: true }))
    assert.match(editor.querySelector('[data-verdict]').textContent, /Incompatible/)
    diagramAction('undo')
    diagramAction('send')
    assert.match(el('benchSource').value, /Diagram1 = compose/)
    el('benchUndo').click()
    assert.equal(el('benchSource').value, draft)
    el('translateDiagram').click()
    diagramAction('demo')
    assert.match(editor.querySelector('[data-verdict]').textContent, /Different/)
    diagramAction('trace')
    assert.match(editor.querySelector('[data-verdict]').textContent, /Equivalent/)
    assert.match(editor.querySelector('textarea').value, /-> Int/)
    diagramAction('lab')
    const labPanel = el('proofDiagram')
    const dp = (k) => labPanel.querySelector('[data-' + k + ']')
    assert.equal(labPanel.hidden, false)
    const tiles = labPanel.querySelectorAll('.dp-tile')
    assert.equal(tiles.length, 12)
    tiles[0].click()
    tiles[1].click()
    assert.match(dp('message').textContent, /symmetric/)
    dp('next').click()
    assert.match(dp('count').textContent, /1 \/ 6/)
    dp('run').click()
    assert.match(dp('preview').textContent, /torsionFree/)
    dp('back').click()
    assert.ok(dp('lean').disabled)
    dp('identity').value = 'second'
    dp('identity').dispatchEvent(new w.Event('change'))
    dp('premise').click()
    dp('run').click()
    assert.match(dp('preview').textContent, /theorem defect/)
    dp('premise').click()
    dp('run').click()
    assert.match(dp('preview').textContent, /theorem secondBianchi/)
    labPanel.querySelector('.floatHead button:last-child').click()
    el('openQED').click()
    const qedPanel = el('qedLab')
    const qed = (k) => qedPanel.querySelector('[data-' + k + ']')
    assert.equal(qedPanel.hidden, false)
    assert.equal(qedPanel.querySelectorAll('[data-example]').length, 12)
    assert.match(qed('shift').textContent, /Δα/)
    assert.match(qed('info').textContent, /tr\(/)
    const qedOriginal = qed('code').value
    qed('space').click()
    assert.equal(qed('space').textContent, '2D diagram')
    assert.equal(qed('code').value, qedOriginal)
    qed('example="4"').click()
    qed('tab="Momentum"').click()
    qed('line="1"').click()
    qed('arc').click()
    assert.match(qed('summary').textContent, /3 loops · e\^6/)
    qed('undo').click()
    assert.match(qed('summary').textContent, /2 loops/)
    qed('code').value = 'broken'
    qed('apply').click()
    assert.equal(qed('code').value, 'broken')
    qed('revert').click()
    qed('blank').click()
    assert.equal(qed('bench').disabled, true)
    qed('code').value = qedOriginal
    qed('apply').click()
    qed('bench').click()
    assert.match(el('benchSource').value, /QEDBalance = traceAxes/)
    el('benchUndo').click()
    qedPanel.querySelector('.floatHead button:last-child').click()
    editor.querySelector('.floatHead button:last-child').click()
    const palette = el('commands'),
      search = palette.querySelector('input')
    const findText = (value) => {
      search.value = value
      search.dispatchEvent(new w.Event('input'))
      return palette.querySelector('.cmdList .current b')?.textContent
    }
    key('k', true)
    assert.equal(palette.open, true)
    assert.equal(findText('zzqqxxx'), undefined)
    assert.equal(findText('input to M shear'), 'S')
    assert.equal(findText('M'), 'M')
    search.dispatchEvent(new w.KeyboardEvent('keydown', { key: 'Enter', bubbles: true }))
    assert.equal(palette.open, false)
    assert.equal(el('bench').dataset.focus, '1')
    assert.ok(card('M').classList.contains('chosen'))
    el('findCommand').click()
    assert.equal(findText('wire 3D'), 'Explorer World')
    search.dispatchEvent(new w.KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
    assert.equal(palette.open, false)
    assert.equal(el('benchSource').value, draft)
    for (const i of [1, 2, 3, 0]) {
      modes[i].click()
      assert.equal(el('bench').dataset.focus, String(i))
      assert.equal(el('benchSource').value, draft)
    }
    el('explorerMenu').click()
    assert.equal(el('worldMenu').hidden, false)
    assert.equal(el('worldMenu').querySelector('select').value, 'M')
    Array.from(el('worldMenu').querySelectorAll('button'))
      .find((b) => b.title.startsWith('Spaces'))
      .click()
    assert.equal(el('worldMenu').hidden, true)
    el('benchTab').click()
    el('launchDesk').click()
    const desk = el('studioDesk')
    const queryDesk = (s) => Array.from(desk.querySelectorAll(s))
    const chooseDesk = (s, i, v) => {
      const control = queryDesk(s)[i]
      control.value = v
      assert.equal(control.value, v)
      control.dispatchEvent(new w.Event('change'))
    }
    const arrange = (v) => chooseDesk('.sdTools select:last-child', 0, v)
    const names = () => queryDesk('.sdBody b:first-child').map((b) => b.textContent)
    assert.deepEqual(names(), ['M', 'M', 'M'])
    const mapDrop = new Map()
    queryDesk('.sdObject button')
      .find((b) => b.title === 'S')
      .ondragstart({ dataTransfer: { setData: (k, v) => mapDrop.set(k, v) } })
    el('explorerMenu').ondrop({
      preventDefault() {},
      dataTransfer: { getData: (k) => mapDrop.get(k) },
    })
    const world = el('explorerWorld')
    assert.equal(world.hidden, false)
    const worldButton = (title) =>
      Array.from(world.querySelectorAll('button')).find((b) => b.title === title)
    const worldInput = (label) => world.querySelector('input[aria-label="' + label + '"]')
    const worldCanvas = world.querySelector('canvas')
    worldCanvas.setPointerCapture = () => {}
    const dragObject = (mode) => {
      worldButton(mode).click()
      worldCanvas.onpointerdown({
        clientX: 400,
        clientY: 260,
        button: 0,
        pointerId: 7,
        isPrimary: true,
      })
      worldCanvas.onpointermove({ clientX: 440, clientY: 280, pointerId: 7 })
      worldCanvas.onpointerup()
    }
    for (const [mode, field, start] of [
      ['Move', 'Position X', '0'],
      ['Rotate', 'Rotation ° X', '0'],
      ['Scale', 'Display scale X', '1'],
    ]) {
      dragObject(mode)
      assert.notEqual(worldInput(field).value, start)
      worldButton('Undo').click()
      assert.equal(worldInput(field).value, start)
    }
    worldCanvas.ondrop({
      preventDefault() {},
      dataTransfer: { getData: () => 'M' },
      clientX: 550,
      clientY: 260,
    })
    assert.equal(world.querySelectorAll('.ewLayer').length, 2)
    const readout = () => Array.from(world.querySelectorAll('.ewRead')).map((b) => b.textContent)
    assert.ok(world.querySelector('.contextTools'))
    const observed = readout()
    worldInput('Position X').value = '4'
    worldInput('Position X').dispatchEvent(new w.Event('change'))
    worldButton('S · 1').click()
    assert.equal(worldInput('Position X').value, '0')
    worldButton('M · 2').click()
    assert.equal(worldInput('Position X').value, '4')
    assert.deepEqual(readout(), observed)
    worldButton('Duplicate').click()
    assert.equal(world.querySelectorAll('.ewLayer').length, 3)
    worldButton('Undo').click()
    assert.equal(world.querySelectorAll('.ewLayer').length, 2)
    worldButton('Hide').click()
    worldButton('Show').click()
    worldInput('Probe Y').value = '2'
    worldInput('Probe Y').dispatchEvent(new w.Event('change'))
    assert.notDeepEqual(readout(), observed)
    const beforeWires = el('benchSource').value
    worldButton('Wire').click()
    worldButton('S · 1').click()
    worldButton('M · 2').click()
    assert.ok(
      el('benchSource').value.includes('Wire1 = compose(M, S)'),
      world.querySelector('.ewNote').textContent,
    )
    const rewire = (name) => {
      const s = world.querySelector('select[aria-label="Input 1"]')
      s.value = name
      s.dispatchEvent(new w.Event('change'))
    }
    const wiredSource = el('benchSource').value
    worldButton('M · 2').click()
    rewire('Wire1')
    assert.equal(el('benchSource').value, wiredSource)
    assert.ok(world.querySelector('.ewNote').textContent)
    worldButton('Move').click()
    world.querySelectorAll('.ewLayer button')[4].click()
    const liveTime = worldInput('Workbench parameter t'),
      beforeTime = readout()
    liveTime.value = '1.25'
    liveTime.dispatchEvent(new w.Event('input'))
    liveTime.dispatchEvent(new w.Event('change'))
    assert.notDeepEqual(readout(), beforeTime)
    worldButton('Undo graph').click()
    rewire('S')
    assert.match(el('benchSource').value, /Wire1 = compose\(S,\s*S\)/)
    worldButton('Undo graph').click()
    worldButton('Undo graph').click()
    assert.equal(el('benchSource').value, beforeWires)
    worldButton('Remove').click()
    worldButton('Move').click()
    worldButton('← Workbench').click()
    const zoom = (title) =>
      el('diagramWindow')
        .querySelector('[title="' + title + '"]')
        .click()
    zoom('Zoom into schematic')
    assert.equal(el('sheet').style.zoom, '1.2')
    const handle = card('M').querySelector('.nodeHead')
    const startX = parseFloat(card('M').style.left)
    handle.setPointerCapture = () => {}
    handle.onpointerdown({ button: 0, clientX: 0, clientY: 0 })
    handle.onpointermove({ clientX: 60, clientY: 0 })
    handle.onlostpointercapture()
    assert.equal(parseFloat(card('M').style.left), startX + 50)
    el('benchUndo').click()
    assert.equal(parseFloat(card('M').style.left), startX)
    zoom('Zoom out of schematic')
    assert.equal(el('sheet').style.zoom, '1')
    zoom('Reset schematic zoom')
    assert.equal(world.hidden, true)
    assert.equal(desk.hidden, false)
    el('quietTools').click()
    assert.ok(el('bench').classList.contains('quiet'))
    el('quietTools').click()
    assert.equal(queryDesk('canvas').length, 2)
    assert.equal(queryDesk('.sdMatrix button').length, 9)
    chooseDesk('[aria-label="Choose layout"]', 0, 'Geometry')
    assert.equal(queryDesk('.sdPane').length, 4)
    assert.equal(queryDesk('.sdFrame canvas').length, 3)
    const controlInDesk = (label) =>
      queryDesk('.sdBody button').find((b) => b.textContent === label)
    assert.ok(controlInDesk('Link disks'))
    controlInDesk('Link disks').click()
    assert.equal(
      queryDesk('.sdLine small').filter((s) => s.textContent.startsWith('linked')).length,
      2,
    )
    controlInDesk('r +').click()
    assert.equal(queryDesk('.sdLine small').filter((s) => s.textContent.includes('1.75')).length, 2)
    controlInDesk('Undo').click()
    controlInDesk('Zero').click()
    assert.match(desk.textContent, /K 1 · R 2/)
    const surface = queryDesk('.sdFrame canvas')[1]
    surface.getBoundingClientRect = () => ({ left: 0, top: 0, width: 600, height: 300 })
    surface.click()
    assert.match(desk.textContent, /Regional output/)
    assert.match(desk.textContent, /No route/)
    controlInDesk('Undo').click()
    assert.match(desk.textContent, /Compatible at probe/)
    queryDesk('[aria-label^="Minimize into pane"]')[0].click()
    assert.equal(queryDesk('.sdPane').length, 3)
    queryDesk('[aria-label="Restore previous arrangement"]')[0].click()
    assert.equal(queryDesk('.sdPane').length, 4)
    controlInDesk('Undo').click()
    assert.ok(controlInDesk('Link disks'))
    assert.match(el('gluingLab').querySelector('[data-local]').textContent, /Gap +0\n/)
    chooseDesk('[aria-label="Choose layout"]', 0, 'Guided')
    const initialSource = el('benchSource').value
    chooseDesk('[aria-label="Linked object"]', 0, 'Pin · S')
    assert.deepEqual(names(), ['S', 'M', 'M'])
    chooseDesk('[aria-label="Editor"]', 1, 'Expression')
    assert.match(queryDesk('.sdFormula')[0].textContent, /compose/)
    arrange('Split right')
    assert.equal(queryDesk('.sdPane').length, 4)
    arrange('Float')
    assert.equal(queryDesk('.sdFloat').length, 1)
    queryDesk('[aria-label="Layout name"]')[0].value = 'Compare'
    queryDesk('.sdBar button')
      .find((b) => b.textContent === 'Save layout')
      .click()
    chooseDesk('[aria-label="Choose layout"]', 0, 'Proof')
    assert.equal(queryDesk('.sdFloat').length, 0)
    chooseDesk('[aria-label="Choose layout"]', 0, '◆ Compare')
    assert.equal(queryDesk('.sdFloat').length, 1)
    queryDesk('.sdBar button')
      .find((b) => b.textContent === 'Reset')
      .click()
    queryDesk('.sdObject button')
      .find((b) => b.title === 'out')
      .click()
    assert.deepEqual(names(), ['out', 'out', 'out'])
    queryDesk('.sdObject button')
      .find((b) => b.title === 'M')
      .click()
    queryDesk('.sdBar button')[0].click()
    assert.equal(desk.hidden, true)
    assert.equal(el('benchSource').value, initialSource)
    card('S').querySelector('.nodeHead').click()
    const tools = el('nodeInfo').querySelector('.contextTools')
    const op = tools.querySelector('select')
    assert.ok(!Array.from(op.options).some((o) => o.value === 'Add vectors'))
    op.value = 'Subtract maps'
    op.dispatchEvent(new w.Event('change'))
    assert.match(tools.querySelector('code').textContent, /minus\(S, R\)/)
    tools.querySelector('[title="Swap order"]').click()
    tools.querySelector('[title="Insert result"]').click()
    assert.match(el('benchSource').value, /Wire1 = minus\(R, S\)/)
    el('benchUndo').click()
    assert.equal(el('benchSource').value, initialSource)
    const pinLab = Array.from(el('nodeInfo').querySelectorAll('button')).find(
      (b) => b.textContent === 'Pin for labs',
    )
    pinLab.click()
    w.prompt = () => 'RenamedMap'
    key('F2')
    assert.ok(card('RenamedMap'))
    for (const lab of ['diagramLab', 'discoveryLab']) {
      assert.match(el(lab).textContent, /Target · RenamedMap/)
    }
    el('launchDesk').click()
    chooseDesk('[aria-label="Choose layout"]', 0, '◆ Compare')
    assert.ok(queryDesk('[aria-label="Linked object"]').some((s) => s.value === 'Pin · RenamedMap'))
    queryDesk('.sdBar button')[0].click()
    el('workshopStrip').querySelector('[title="World"]').click()
    assert.ok(worldButton('RenamedMap · 1'))
    worldButton('← Workbench').click()
    el('benchUndo').click()
    assert.ok(card('S'))
    card('M').querySelector('.nodeHead').click()
    Array.from(el('diagramLab').querySelectorAll('button'))
      .find((b) => b.textContent === 'Release')
      .click()
    el('spatialToggle').click()
    assert.ok(el('benchGraph').classList.contains('spatial'))
    assert.ok(card('M').style.transform.includes('scale'))
    const control = (label) =>
      [...w.document.querySelectorAll('.boardControls button')].find((b) => b.textContent === label)
    assert.equal(card('M').querySelectorAll('.blockWall').length, 5)
    const pose = card('M').style.transform
    assert.ok(pose.includes('matrix3d'))
    control('Front').click()
    assert.notEqual(card('M').style.transform, pose)
    control('Orbit view').click()
    assert.ok(el('cables').querySelector('[data-from="R"][data-to="M"]'))
    assert.ok(el('cables').textContent.includes('R → M · input 1'))
    control('Wires').click()
    assert.ok(el('benchGraph').classList.contains('wireFocus'))
    control('Wires').click()
    control('Trace').click()
    assert.equal(card('v').style.getPropertyValue('--face-opacity'), '.24')
    control('Show all').click()
    const z = () => w.document.querySelector('.boardControls output').textContent
    const original = z()
    control('Z +').click()
    assert.notEqual(z(), original)
    el('benchUndo').click()
    assert.equal(z(), original)
    assert.ok(!el('probePane').hidden)
    assert.ok(!el('cables').innerHTML.includes('NaN'))
    card('S').querySelector('.sendPort').click()
    card('M').querySelector('.inPort').click()
    assert.match(el('benchSource').value, /compose\(S, S\)/)
    el('benchUndo').click()
    assert.match(el('benchSource').value, /compose\(R, S\)/)
    card('M').querySelector('.nodeHead').click()
    key('d', true)
    assert.ok(card('MCopy'))
    w.prompt = () => 'DuplicateMap'
    key('F2')
    assert.ok(card('DuplicateMap'))
    key('Delete')
    assert.equal(card('DuplicateMap'), null)
    key('z', true)
    assert.ok(card('DuplicateMap'))
    card('M').dispatchEvent(new w.MouseEvent('contextmenu', { bubbles: true, cancelable: true }))
    const branch = [...w.document.querySelectorAll('.viewActions button')].find(
      (b) => b.textContent === 'Delete branch…',
    )
    assert.ok(branch)
    w.confirm = () => true
    branch.click()
    assert.equal(card('out'), null)
    assert.ok(card('DuplicateMap'))
    el('benchUndo').click()
    el('spatialToggle').click()
    assert.equal(card('M').style.transform, '')
    assert.ok(card('out'))
    assert.equal(card('out').querySelector('.blockFront'), null)
    el('newBlank').click()
    assert.equal(el('benchSource').value, '')
    assert.equal(el('benchCards').childElementCount, 0)
    let saved
    w.Blob = Blob
    w.URL.revokeObjectURL = (url) => assert.equal(url, 'blob:local')
    w.URL.createObjectURL = (b) => {
      saved = b
      return 'blob:local'
    }
    w.HTMLAnchorElement.prototype.click = () => {}
    const project = el('projectDialog')
    project.querySelector('[data-write]').click()
    assert.ok(saved, project.querySelector('[role=status]').textContent)
    assert.equal(JSON.parse(await saved.text()).sections.schematic.scene.source, '')
    el('benchUndo').click()
    assert.ok(card('out'))
    el('benchRedo').click()
    el('spatialToggle').click()
    const starter = w.document.querySelector('.blankStart')
    assert.ok(!starter.hidden)
    starter.querySelector('button').click()
    assert.ok(card('Zero'))
    assert.equal(el('benchSource').value, 'Zero = matrix(0,0,0,0,0,0,0,0,0)')
    card('Zero')
      .querySelector('.nodeHead')
      .dispatchEvent(new w.MouseEvent('dblclick', { bubbles: true }))
    assert.equal(el('matrixEditor').hidden, false)
    assert.equal(el('matrixEditor').querySelectorAll('.matrixGrid input').length, 9)
    key('Delete')
    assert.ok(!starter.hidden)
    ;[...starter.querySelectorAll('button')].find((b) => b.textContent === 'Vector').click()
    assert.ok(card('v'))
    key('Delete')
    assert.equal(card('v'), null)
    assert.ok(!starter.hidden)
    el('spaces').click()
    el('benchTab').click()
    assert.ok(!starter.hidden)
    key('z', true)
    assert.ok(card('v'))
    el('spatialToggle').click()
    const file = project.querySelector('input[type=file]')
    Object.defineProperty(file, 'files', { get: () => [saved] })
    project.showModal()
    await file.onchange()
    assert.equal(project.open, false, project.querySelector('[role=status]').textContent)
    assert.ok(!starter.hidden)
    el('bench').dispatchEvent(new w.Event('dynamic-workshop'))
    assert.equal(el('dynamicLab').hidden, false)
    assert.match(el('dynamicLab').querySelector('[data-count]').textContent, /12 arrivals/)
    el('bench').dispatchEvent(new w.Event('shared-workshop'))
    const lab = el('sharedLab')
    assert.equal(lab.hidden, false)
    const get = (k) => lab.querySelector('[data-' + k + ']')
    get('next').click()
    assert.match(get('read').textContent, /Round 1 /)
    get('trio').click()
    assert.equal(get('time').max, '8000')
    get('next').click()
    assert.match(get('read').textContent, /C +0.00000/)
    el('bench').dispatchEvent(new w.Event('flow-workshop'))
    const flowPanel = el('flowLab')
    assert.equal(flowPanel.hidden, false)
    const field = (k) => flowPanel.querySelector('[data-' + k + ']')
    assert.ok(field('cut').disabled)
    field('last').click()
    field('focus').click()
    assert.ok(+field('zoom').value > 8)
    field('cut').click()
    assert.match(field('history').textContent, /right cap/)
    assert.match(field('code').value, /surgery/)
    field('cut').click()
    assert.doesNotMatch(field('code').value, /surgery/)
    field('round').click()
    field('last').click()
    assert.ok(field('cut').disabled)
    field('code').value = 'flow = neckpinch(0.82, 64)\ncaps = surgery(flow)'
    field('run').click()
    assert.match(field('history').textContent, /right cap/)
    field('read').click()
    assert.equal(field('export').disabled, false)
    field('lean').value = field('lean').value.replace('[[2', '[[3')
    field('read').click()
    assert.match(field('report').textContent, /failed/)
    assert.equal(field('export').disabled, true)
    field('continue').click()
    const step = (i) => flowPanel.querySelector('[data-node="' + i + '"]')
    assert.match(field('code').value, /continueFlow/)
    assert.match(field('history').textContent, /left/)
    field('last').click()
    assert.match(field('metrics').textContent, /0.012/)
    step(4).click()
    assert.match(field('history').textContent, /right/)
    step(5).click()
    assert.match(field('step').textContent, /FINITE AGREEMENT/)
    step(6).click()
    assert.match(field('step').textContent, /CONDITIONAL/)
    step(2).click()
    field('cut').click()
    assert.ok(field('proof').hidden)
    el('bench').dispatchEvent(new w.Event('surgery-workshop'))
    assert.ok(!field('proof').hidden)
    const proof = el('proofCanvasLab')
    const pc = (k) => proof.querySelector('[data-' + k + ']')
    field('proof-open').click()
    assert.ok(!proof.hidden)
    assert.match(pc('summary').textContent, /CONDITIONAL/)
    el('bench').dispatchEvent(new w.Event('proof-workshop'))
    assert.match(pc('summary').textContent, /glue.2/)
    const port = (attr, v) => proof.querySelector('[data-' + attr + '="' + v + '"]').click()
    port('output', 'left')
    port('port', 'glue.2')
    assert.match(pc('tip').textContent, /needs/)
    port('output', 'right')
    port('port', 'glue.2')
    assert.match(pc('preview').textContent, /rule_glue/)
    port('port', 'glue.2')
    assert.ok(pc('lean').disabled)
    pc('undo').click()
    assert.ok(!pc('lean').disabled)
    pc('source').value = 'goal test : P'
    pc('run').click()
    pc('new').value = 'h : P'
    pc('add').click()
    port('output', 'h')
    port('port', 'test.1')
    assert.match(pc('source').value, /link h -> test.1/)
    const originalSource = el('benchSource').value
    const transfer = (id, expected) => {
      const panel = el(id)
      panel.querySelector('[data-transfer]').click()
      assert.ok(
        el('benchSource').value.includes(expected),
        id +
          ' · ' +
          panel.querySelector('.kit small').textContent +
          ' · ' +
          el('benchStatus').textContent,
      )
      el('benchUndo').click()
      assert.equal(el('benchSource').value, originalSource)
    }
    transfer('flowLab', 'EulerMetric = plus(')
    field('replay').checked = true
    transfer('flowLab', 'curveSample(FlowData,Row,1)')
    transfer('filmLab', 'AreaSquared = det(')
    transfer('sheetLab', 'Diffusion = sheet(')
    transfer('stokesLab', 'StokesGap = scalarMinus(')
    transfer('sharedLab', 'Length0 = norm(')
    transfer('dynamicLab', 'Traveller = ')
    transfer('diagramLab', 'LeftSample = ')
    for (const [id, pattern] of [
      ['paperXIV', /LiveHeading = feedbackLab/],
      ['reliefLab', /LiveHill = reliefLab/],
    ]) {
      el('labMenu').value = id
      el('labMenu').dispatchEvent(new w.Event('change'))
      await Promise.resolve()
      el(id).querySelector('[data-live-transfer]').click()
      assert.match(el('benchSource').value, pattern, el(id).querySelector('.kit small').textContent)
      el('benchUndo').click()
    }
    field('live-transfer').click()
    assert.match(el('benchSource').value, /LiveRicci = (flow|left|right)Lab/)
    el('benchUndo').click()
    const choose = (id, key) => {
      el(id).value = key
      el(id).dispatchEvent(new w.Event('change'))
    }
    choose('benchExamples', 'liveFlow')
    const volume = () => card('Volume').querySelector('.nodeValue').textContent
    const start = volume()
    el('benchT').value = '0'
    el('benchT').dispatchEvent(new w.Event('input'))
    assert.notEqual(volume(), start)
    const before = volume()
    choose('liveMenu', 'reliefLab')
    card('Hill').querySelector('.sendPort').click()
    card('Cloud').querySelector('.inPort').click()
    assert.notEqual(volume(), before)
    card('Cloud').querySelector('.nodeHead').click()
    const controls = el('bench').querySelector('.liveControls')
    controls.querySelector('input').value = '0'
    controls.querySelector('button').click()
    assert.equal(+volume(), 1)
    el('benchUndo').click()
    assert.notEqual(+volume(), 1)
    choose('benchExamples', 'liveLoop')
    assert.equal(el('tickCount').textContent, 'Tick 0 / 24')
    assert.ok(el('cables').querySelector('.tickWire'))
    const output = (name) => card(name).querySelector('.nodeValue').textContent
    const initialState = output('State'),
      next = output('Response')
    el('tickNext').click()
    assert.equal(output('State'), next)
    el('tickBack').click()
    assert.equal(output('State'), initialState)
    choose('benchExamples', 'liveLag')
    assert.equal(el('cables').querySelectorAll('.tickWire').length, 2)
    card('Metric').querySelector('.sendPort').click()
    card('Response').querySelector('.inPort').click()
    assert.match(el('benchSource').value, /raiseLab\(Metric,/)
    el('benchUndo').click()
    assert.match(el('benchSource').value, /raiseLab\(Lag,/)
    el('openNotebook').click()
    const book = el('metricNotebook')
    const part = (k) => book.querySelector('[data-' + k + ']')
    assert.equal(book.hidden, false)
    assert.equal(part('balls').querySelectorAll('svg').length, 4)
    part('next').click()
    assert.equal(part('tick').textContent, 'Tick 1 / 24')
    part('draft').value = 'Control <b>at one</b>'
    part('pin').click()
    assert.equal(part('notes').querySelector('b'), null)
    part('gains').value = '1,3'
    part('apply').click()
    assert.equal(part('balls').children.length, 2)
    part('gains').value = '1,1'
    part('apply').click()
    assert.match(part('message').textContent, /distinct/)
    part('gains').value = '1,3'
    part('apply').click()
    part('next').click()
    part('notes').querySelector('button').click()
    assert.equal(part('balls').children.length, 4)
    assert.equal(part('tick').textContent, 'Tick 1 / 24')
    part('save').click()
    const notebookFile = saved
    assert.equal(JSON.parse(await notebookFile.text()).notes.length, 1)
    part('rewind').click()
    Object.defineProperty(part('file'), 'files', { value: [notebookFile] })
    await part('file').onchange()
    assert.equal(part('tick').textContent, 'Tick 1 / 24')
    part('csv').click()
    assert.equal((await saved.text()).trim().split('\n').length, 101)
    part('run').selectedIndex = 3
    part('transfer').click()
    assert.match(el('benchSource').value, /metricLab\(\w+,4\)/)
    el('benchUndo').click()
    const scanPanel = el('discoveryLab')
    const scanField = (k) => scanPanel.querySelector('[data-' + k + ']')
    async function scanned() {
      for (let i = 0; i < 300 && scanField('result').hidden; i++)
        await new Promise((resolve) => setTimeout(resolve, 10))
      assert.ok(!scanField('result').hidden, scanField('status').textContent)
    }
    const beforeScan = el('benchSource').value
    el('bench').dispatchEvent(new w.Event('phase-workshop'))
    await scanned()
    assert.match(scanField('reading').textContent, /rank +1/i)
    const phaseCanvas = scanField('map').querySelector('canvas')
    phaseCanvas.dispatchEvent(new w.KeyboardEvent('keydown', { key: 'ArrowUp', bubbles: true }))
    assert.match(scanField('reading').textContent, /rank +3/i)
    scanField('map').querySelectorAll('.sampleList button')[17].click()
    assert.match(scanField('reading').textContent, /rank +2/i)
    scanField('csv').click()
    const gridCsv = (await saved.text()).trim().split('\n')
    assert.equal(gridCsv.length, 1090)
    assert.match(gridCsv[0], /^q\.1,p\.1,/)
    scanField('name').value = 'Diagonal'
    scanField('branch').click()
    await scanned()
    assert.match(scanField('source').textContent, /q = scalar\(0.125\)/)
    assert.match(scanField('source').textContent, /p = scalar\(0.125\)/)
    scanField('keep').click()
    assert.match(scanField('entries').textContent, /← #1/)
    el('metricNotebook').querySelector('.experimentBook button').click()
    await scanned()
    assert.match(scanField('status').textContent, /Replay matched/)
    assert.equal(scanField('index').value, '17')
    assert.equal(el('benchSource').value, beforeScan)
    el('bench').dispatchEvent(new w.Event('discovery-workshop'))
    await scanned()
    assert.match(scanField('events').textContent, /Rank 3 → 2/)
    assert.match(scanField('events').textContent, /Symmetry gained/)
    scanField('events').querySelector('[data-row="120"]').click()
    assert.match(scanField('reading').textContent, /Symmetric +yes/)
    assert.equal(scanField('cells').children.length, 9)
    scanField('save').click()
    const savedScan = saved
    scanField('csv').click()
    assert.equal((await saved.text()).trim().split('\n').length, 162)
    Object.defineProperty(scanField('file'), 'files', { value: [savedScan] })
    await scanField('file').onchange()
    await scanned()
    scanField('events').querySelector('[data-row="120"]').click()
    scanField('focus').click()
    await scanned()
    assert.equal(scanField('count').value, '101')
    scanField('back').click()
    await scanned()
    scanField('events').querySelector('[data-row="120"]').click()
    scanField('apply').click()
    assert.match(el('benchSource').value, /p = scalar\(1\)/)
    el('openDiscovery').click()
    await scanned()
    scanField('parameter').value = 'p.1'
    scanField('scan').click()
    await scanned()
    assert.match(scanField('events').textContent, /Rank 3 → 2/)
    scanField('apply').click()
    assert.match(el('benchSource').value, /p = scalar\(0\)/)
    el('benchUndo').click()
    el('benchUndo').click()
    assert.equal(el('benchSource').value, beforeScan)
    part('discover').click()
    await scanned()
    assert.equal(scanField('parameter').value, 'Metric.2')
    assert.equal(scanField('target').value, 'Metric')
    assert.match(scanField('reading').textContent, /Rank|rank/)
    el('bench').dispatchEvent(new w.Event('algebra-workshop'))
    const algebraField = (k) => el('algebraLab').querySelector('[data-' + k + ']')
    assert.match(algebraField('result').textContent, /Zero residual/)
    algebraField('chain').children[1].click()
    algebraField('grid').children[3].click()
    assert.equal(algebraField('poly').textContent, '-F[1,2]')
    for (const [i, count] of [6, 12, 72].entries()) {
      algebraField('case').selectedIndex = i
      algebraField('case').dispatchEvent(new w.Event('change'))
      assert.match(algebraField('result').textContent, /Zero residual/)
      algebraField('change').click()
      assert.ok(algebraField('result').textContent.includes(count + ' residual terms'))
    }
    algebraField('script').value = 'broken'
    algebraField('run').click()
    assert.ok(algebraField('export').disabled)
    assert.equal(algebraField('terms').children.length, 0)
    el('bench').dispatchEvent(new w.Event('bianchi-workshop'))
    const bf = (k) => el('bianchiLab').querySelector('[data-' + k + ']')
    for (const [i, count] of [6, 2, 6, 2].entries()) {
      bf('case').selectedIndex = i
      bf('case').dispatchEvent(new w.Event('change'))
      assert.match(bf('status').textContent, /Closed · exact zero/)
      bf('steps').firstChild.click()
      assert.match(bf('summary').textContent, /Step 1/)
      assert.notEqual(bf('partial').textContent, '0')
      bf('all').click()
      assert.equal(bf('partial').textContent, '0')
      bf('drop').click()
      assert.ok(bf('status').textContent.includes(count + ' residual products'))
      const gap = bf('partial').textContent
      bf('turn').click()
      assert.equal(bf('partial').textContent, gap)
      assert.ok(bf('picture').querySelector('path[stroke-dasharray]'))
      bf('reset').click()
      assert.equal(bf('partial').textContent, '0')
    }
    bf('save').click()
    const abstractSource = await saved.text()
    assert.equal(abstractSource, bf('source').value)
    const tsr = el('tsrLab')
    tsr.querySelector('textarea').value = abstractSource
    tsr.querySelector('.prep').click()
    assert.match(tsr.querySelector('.score').textContent, /Closed · exact zero/)
    tsr.querySelector('.json').click()
    assert.equal(JSON.parse(await saved.text()).mode, 'abstract')
    el('bench').dispatchEvent(new w.Event('connection-workshop'))
    assert.equal(bf('case').selectedIndex, 5)
    for (const [i, n] of [12, 6, 24, 1].entries()) {
      bf('case').selectedIndex = i + 4
      bf('case').dispatchEvent(new w.Event('change'))
      assert.match(bf('status').textContent, /Closed · exact zero/)
      bf('steps').firstChild.click()
      assert.equal(bf('path').children.length, [1, 4, 6, 3][i])
      bf('advance').click()
      if (i === 1 || i === 2) {
        assert.match(bf('caption').textContent, /product rule/)
        assert.equal(bf('products').children.length, 6)
      }
      bf('expanded').click()
      assert.match(await saved.text(), /symbol A/)
      bf('lean').click()
      assert.match(await saved.text(), /theorem tensorCancellation/)
      bf('drop').click()
      assert.ok(bf('status').textContent.includes(n + ' residual products'))
      assert.ok(bf('lean').disabled)
      bf('reset').click()
    }
    tsr.querySelector('textarea').value = bf('source').value
    tsr.querySelector('.prep').click()
    tsr.querySelector('.lean').click()
    assert.match(await saved.text(), /theorem tensorCancellation/)
    el('bench').dispatchEvent(new w.Event('metric-einstein-workshop'))
    const mf = (k) => el('einsteinStudio').querySelector('[data-' + k + ']')
    assert.match(mf('status').textContent, /div G = 0/)
    assert.match(mf('list').textContent, /6\/t\^3/)
    assert.equal(mf('sheet').children.length, 16)
    mf('chain').children[4].click()
    assert.equal(mf('slice').options.length, 16)
    assert.equal(mf('grid').children.length, 16)
    const time = mf('probe').querySelector('input')
    time.value = '0'
    time.dispatchEvent(new w.Event('change'))
    assert.match(mf('sample').textContent, /det g = 0/)
    assert.ok(!mf('plot').querySelector('svg'))
    time.value = '3'
    time.dispatchEvent(new w.Event('change'))
    mf('compare').click()
    assert.match(mf('balance').textContent, /Sum = -6\/t\^3/)
    assert.equal(mf('probe').querySelector('input').value, '3')
    mf('compare').click()
    assert.match(mf('balance').textContent, /Sum = 0/)
    for (const i of [1, 2, 3]) {
      mf('case').selectedIndex = i
      mf('case').dispatchEvent(new w.Event('change'))
      assert.match(mf('status').textContent, /div G = 0/)
    }
    mf('sheet').children[1].value = '1'
    mf('sheet').children[1].dispatchEvent(new w.Event('input'))
    assert.equal(mf('sheet').children[3].value, '1')
    assert.equal(mf('trace').children.length, 0)
    mf('run').click()
    assert.match(mf('status').textContent, /div G = 0/)
    tsr.querySelector('textarea').value = mf('code').value
    tsr.querySelector('.prep').click()
    assert.match(tsr.querySelector('.score').textContent, /div G = 0/)
    tsr.querySelector('.json').click()
    assert.equal(JSON.parse(await saved.text()).mode, 'metric')

    el('bench').dispatchEvent(new w.Event('spacetime-workshop'))
    const st = (k) => el('spacetimeLab').querySelector('[data-' + k + ']')
    assert.match(st('curvature').textContent, /div G = 0/)
    assert.equal(st('cones').querySelectorAll('polygon').length, 5)
    st('chart').selectedIndex = 1
    st('chart').dispatchEvent(new w.Event('change'))
    assert.equal(st('cones').querySelectorAll('polygon').length, 3)
    st('case').selectedIndex = 1
    st('case').dispatchEvent(new w.Event('change'))
    assert.match(st('info').textContent, /cutoff/)
    st('mass').value = '0'
    st('mass').dispatchEvent(new w.Event('input'))
    assert.match(st('info').textContent, /Duration reached/)
    st('time').value = '500'
    st('time').dispatchEvent(new w.Event('input'))
    assert.match(st('read').textContent, /λ 12.5/)
    tsr.querySelector('textarea').value = st('code').value
    tsr.querySelector('.prep').click()
    tsr.querySelector('.json').click()
    assert.equal(JSON.parse(await saved.text()).mode, 'spacetime')

    const menu = el('labMenu')
    el('findCommand').click()
    const evTitle = Array.from(menu.options).find((o) => o.value === 'eversionLab').text
    assert.equal(findText(evTitle), evTitle)
    palette.querySelector('.cmdList .current').click()
    assert.equal(el('eversionLab').hidden, false)
    const ev = (k) => el('eversionLab').querySelector('[data-' + k + ']')
    assert.match(ev('area').textContent, /det g = 1 /)
    assert.match(ev('position').textContent, /X · n = 1/)
    const square = ev('dyad').textContent
    ev('end').click()
    assert.match(ev('position').textContent, /X · n = -1/)
    assert.equal(ev('dyad').textContent, square)
    ev('cross').click()
    assert.match(ev('phase').textContent, /Four sheets/)
    tsr.querySelector('textarea').value = ev('code').value
    tsr.querySelector('.prep').click()
    assert.match(tsr.querySelector('.score').textContent, /Gram determinant/)
    tsr.querySelector('.json').click()
    assert.equal(JSON.parse(await saved.text()).mode, 'topology')
    ev('code').value = 'topology Bad'
    ev('code').dispatchEvent(new w.Event('input'))
    ev('run').click()
    assert.match(ev('note').textContent, /Error/)
    ev('reset').click()
    assert.equal(ev('time').disabled, false)
    el('bench').dispatchEvent(new w.Event('intersection-workshop'))
    assert.match(ev('phase').textContent, /Four sheets/)
    assert.match(ev('rank').textContent, /Rank 2/)
    const globe = ev('globe')
    globe.getBoundingClientRect = () => ({ left: 0, top: 0, width: 800, height: 600 })
    globe.setPointerCapture = () => {}
    const clickPoint = { clientX: 220, clientY: 160, pointerId: 1 }
    globe.onpointerdown(clickPoint)
    globe.onpointerup(clickPoint)
    assert.match(ev('gap').textContent, /Sheet A/)
    const first = ev('position').textContent.split('\n')
    ev('switch').click()
    assert.match(ev('gap').textContent, /Sheet B/)
    const second = ev('position').textContent.split('\n')
    assert.equal(first[0], second[0])
    assert.notEqual(first[1], second[1])
    ev('pop').click()
    const lens = (k) => el('localLab').querySelector('[data-' + k + ']')
    assert.match(lens('code').value, /eversion\(0.5\)/)
    lens('radius').value = '-2'
    lens('radius').dispatchEvent(new w.Event('input'))
    assert.equal(ev('radius').value, '-2')
    assert.match(lens('code').value, /radius = 0.01/)
    lens('fold').click()
    assert.match(lens('rank').textContent, /Rank 1/)
    lens('saddle').click()
    assert.match(lens('rank').textContent, /Rank 2/)
    lens('follow').click()
    ev('end').click()
    assert.match(lens('code').value, /eversion\(1\)/)
    tsr.querySelector('textarea').value = lens('code').value
    tsr.querySelector('.prep').click()
    assert.match(tsr.querySelector('.score').textContent, /Jacobian rank 2/)
    tsr.querySelector('.json').click()
    assert.equal(JSON.parse(await saved.text()).mode, 'local')
    el('bench').dispatchEvent(new w.Event('inspector-workshop'))
    const ig = (k) => el('geometryInspector').querySelector('[data-' + k + ']')
    assert.equal(ig('cards').children.length, 3)
    ig('add').click()
    assert.equal(ig('cards').querySelectorAll('canvas').length, 12)
    ig('half').click()
    assert.equal(ig('radius').value, '0.375')
    ig('order').selectedIndex = 6
    ig('order').dispatchEvent(new w.Event('change'))
    assert.equal(ig('cards').querySelector('.orders').children.length, 7)
    ig('x').selectedIndex = 1
    ig('x').dispatchEvent(new w.Event('change'))
    assert.match(ig('source').value, /axes = y,x/)
    ig('component').selectedIndex = 3
    ig('component').dispatchEvent(new w.Event('change'))
    assert.match(ig('formula').textContent, /cos/)
    tsr.querySelector('textarea').value = ig('source').value
    tsr.querySelector('.prep').click()
    assert.match(tsr.querySelector('.score').textContent, /4 probes/)
    tsr.querySelector('.json').click()
    assert.equal(JSON.parse(await saved.text()).mode, 'inspection')
    tsr.querySelector('textarea').value = 'chart Plane(x,y)\nf = scalar(x^2+y^3)\nH = hessian(f)'
    tsr.querySelector('.prep').click()
    tsr.querySelector('.compareTaylor').click()
    assert.equal(ig('cards').children.length, 2)
    ig('source').value = 'bad'
    ig('run').click()
    assert.match(ig('message').textContent, /last valid/)
    ig('revert').click()
    assert.equal(ig('message').textContent, '')
    el('bench').dispatchEvent(new w.Event('covariant-workshop'))
    const ct = (k) => el('covariantLab').querySelector('[data-' + k + ']')
    assert.match(ct('gap').textContent, /0.85298/)
    ct('start').click()
    assert.equal(ct('clock').value, '0')
    ct('end').click()
    ct('order').selectedIndex = 6
    ct('order').dispatchEvent(new w.Event('change'))
    assert.match(ct('terms').textContent, /D\^6/)
    assert.match(ct('gap').textContent, /0.85298/)
    ct('bend').value = '0'
    ct('bend').dispatchEvent(new w.Event('change'))
    assert.match(ct('gap').textContent, /Single route/)
    for (const i of [1, 2, 3, 4, 5]) {
      ct('example').selectedIndex = i
      ct('example').dispatchEvent(new w.Event('change'))
      assert.match(ct('status').textContent, /96 steps/)
    }
    tsr.querySelector('textarea').value = ct('code').value
    tsr.querySelector('.prep').click()
    assert.match(tsr.querySelector('.score').textContent, /Covariant order 4/)
    tsr.querySelector('.json').click()
    assert.equal(JSON.parse(await saved.text()).mode, 'covariantTaylor')
    ct('code').value = 'bad'
    ct('run').click()
    assert.match(ct('status').textContent, /last valid/)
    ct('revert').click()
    assert.match(ct('code').value, /covariantTaylor Wave/)
    el('bench').dispatchEvent(new w.Event('neighborhood-workshop'))
    const ng = (k) => el('neighborhoodLab').querySelector('[data-' + k + ']')
    ng('focus').click()
    assert.equal(ng('clock').value, '40')
    ng('log').click()
    assert.match(ng('inverse').textContent, /antipode/)
    ng('example').selectedIndex = 3
    ng('example').dispatchEvent(new w.Event('change'))
    assert.match(ng('gap').textContent, /13.699/)
    ng('order').value = '3'
    ng('order').dispatchEvent(new w.Event('change'))
    assert.match(ng('gap').textContent, /Center estimate +9.4248/)
    tsr.querySelector('textarea').value = ng('code').value
    tsr.querySelector('.prep').click()
    assert.match(tsr.querySelector('.score').textContent, /geodesics/)
    tsr.querySelector('.json').click()
    assert.equal(JSON.parse(await saved.text()).mode, 'neighborhood')
    ng('code').value = 'bad'
    ng('run').click()
    assert.match(ng('status').textContent, /last valid/)
    ng('revert').click()
    assert.match(ng('code').value, /Quartic/)
    el('bench').dispatchEvent(new w.Event('geodesic-atlas-workshop'))
    const ga = (k) => el('geodesicAtlasLab').querySelector('[data-' + k + ']')
    assert.match(ga('verdict').textContent, /Compatible/)
    const tips = ga('columns')
    tips.getBoundingClientRect = () => ({ left: 0, top: 0, width: 640, height: 200 })
    tips.setPointerCapture = () => {}
    tips.onpointerdown({ clientX: 223, clientY: 111 })
    tips.onpointermove({ clientX: 160, clientY: 111 })
    tips.onpointerup()
    assert.match(ga('code').value, /tensor = 0,1,0,1/)
    ga('undo').click()
    assert.match(ga('code').value, /tensor = 2,1,0,1/)
    ga('ac').click()
    assert.match(ga('verdict').textContent, /A → B → C/)
    ga('bc').click()
    assert.match(ga('verdict').textContent, /Disconnected/)
    ga('undo').click()
    ga('cut').click()
    assert.match(ga('paths').textContent, /infinite/)
    ga('example').selectedIndex = 1
    ga('example').dispatchEvent(new w.Event('change'))
    ga('corner').click()
    assert.match(ga('paths').textContent, /4 shortest/)
    ga('example').selectedIndex = 2
    ga('example').dispatchEvent(new w.Event('change'))
    assert.match(ga('verdict').textContent, /Conflict/)
    ga('report').click()
    assert.equal(JSON.parse(await saved.text()).result.compatible, false)
    tsr.querySelector('textarea').value = ga('code').value
    tsr.querySelector('.prep').click()
    assert.match(tsr.querySelector('.score').textContent, /conflict/)
    tsr.querySelector('.json').click()
    assert.equal(JSON.parse(await saved.text()).mode, 'geodesicAtlas')
    ga('example').selectedIndex = 0
    ga('example').dispatchEvent(new w.Event('change'))
    el('geodesicAtlasLab').querySelector('[data-transfer]').click()
    assert.match(el('benchStatus').textContent, /Inserted/)
    el('bench').dispatchEvent(new w.Event('gluing-workshop'))
    const fg = (k) => el('gluingLab').querySelector('[data-' + k + ']')
    assert.match(fg('state').textContent, /conflict/)
    assert.match(fg('local').textContent, /Gap +0\n/)
    const sweepBox = fg('overlap-scan')
    const overlapButton = (title) => sweepBox.querySelector('button[title="' + title + '"]').click()
    overlapButton('Scan current disks')
    assert.match(sweepBox.querySelector('pre').textContent, /AC .*rad/)
    overlapButton('Keep preview')
    const oldRadius = fg('radius').value
    overlapButton('Apply geometry')
    assert.notEqual(fg('radius').value, oldRadius)
    fg('undo').click()
    assert.equal(fg('radius').value, oldRadius)
    fg('max').click()
    assert.doesNotMatch(fg('local').textContent, /Gap +0\n/)
    fg('fix').click()
    assert.match(fg('state').textContent, /compatible/)
    fg('undo').click()
    fg('blend').click()
    assert.match(fg('state').textContent, /conflict.*blended/)
    fg('report').click()
    const derivation = JSON.parse(await saved.text())
    assert.equal(derivation.steps.length, 2)
    assert.equal(derivation.value.length, 4)
    tsr.querySelector('textarea').value = fg('code').value
    tsr.querySelector('.prep').click()
    assert.match(tsr.querySelector('.score').textContent, /Region check/)
    tsr.querySelector('.json').click()
    assert.equal(JSON.parse(await saved.text()).mode, 'glueFields')
    fg('code').value = 'oops'
    fg('run').click()
    assert.match(fg('note').textContent, /Last valid/)
    fg('revert').click()
    el('gluingLab').querySelector('[data-transfer]').click()
    assert.match(el('benchStatus').textContent, /Inserted/)
    ga('region').click()
    assert.match(fg('code').value, /glueFields FromAtlas/)
    assert.match(fg('state').textContent, /compatible/)
    ga('link').click()
    assert.match(fg('link-state').textContent, /Linked/)
    ga('tile').click()
    fg('probe').click()
    assert.match(fg('local').textContent, /0\.15, 0\.12/)
    const beforeCut = fg('code').value
    ga('ac').click()
    assert.equal(fg('code').value, beforeCut)
    ga('undo').click()
    const radius = (ui, n) => {
      ui('radius').value = String(n)
      ui('radius').dispatchEvent(new w.Event('input'))
    }
    radius(ga, 1.31)
    assert.match(fg('code').value, /radius = 1.31/)
    radius(fg, 1.42)
    assert.equal(ga('radius').value, '1.42')
    ga('undo').click()
    assert.equal(fg('radius').value, '1.31')
    fg('redo').click()
    assert.equal(ga('radius').value, '1.42')
    fg('pin').click()
    radius(ga, 1.8)
    assert.equal(fg('radius').value, '1.42')
    fg('detach').click()
    radius(fg, 1.54)
    assert.equal(ga('radius').value, '1.8')
    fg('link').click()
    fg('code').value = 'draft'
    fg('code').dispatchEvent(new w.Event('input'))
    radius(ga, 1.77)
    assert.equal(fg('code').value, 'draft')
    assert.equal(ga('radius').value, '1.8')
    fg('revert').click()
    project.querySelector('[data-write]').click()
    const studio = JSON.parse(await saved.text())
    assert.equal(studio.sections.gluingExperiments.length, 1)
    assert.equal(studio.sections.discoveryExperiments[1].parent, 1)
    assert.equal(studio.sections.explorerWorld.items[1].position[0], 4)
    assert.equal(studio.sections.studioDesk.saved[0].name, 'Compare')
    assert.equal(studio.sections.diskRegistry.mode, 'linked')
    assert.equal(
      studio.sections.diskRegistry.atlas.input.revision,
      studio.sections.diskRegistry.gluing.input.revision,
    )
    fg('detach').click()
    radius(fg, 1.12)
    project.showModal()
    await file.onchange()
    assert.equal(project.open, false, project.querySelector('[role=status]').textContent)
    assert.match(fg('link-state').textContent, /Linked/)
    const atlasMap = el('geodesicAtlasLab').querySelector('canvas')
    atlasMap.getBoundingClientRect = () => ({ left: 0, top: 0, width: 640, height: 510 })
    atlasMap.setPointerCapture = () => {}
    const moveAtlas = (event, x, y) =>
      atlasMap.dispatchEvent(new w.MouseEvent(event, { clientX: x, clientY: y }))
    const beforeDrag = fg('code').value
    moveAtlas('pointerdown', 329, 98)
    moveAtlas('pointermove', 370, 102)
    moveAtlas('pointermove', 395, 108)
    moveAtlas('pointerup', 395, 108)
    assert.notEqual(fg('code').value, beforeDrag)
    assert.equal(fg('code').value.split('\n')[3], ga('code').value.split('\n')[3])
    fg('undo').click()
    assert.equal(fg('code').value, beforeDrag)
    overlapButton('Scan current disks')
    overlapButton('Apply geometry')
    assert.equal(fg('radius').value, ga('radius').value)
    fg('undo').click()
    assert.equal(fg('code').value, beforeDrag)
    scanField('entries').querySelector('button').click()
    await scanned()
    assert.match(scanField('status').textContent, /Replay matched/)
    assert.equal(scanField('index').value, '17')
    assert.deepEqual(errors, [])
  } finally {
    w.close()
  }
})

test('observation lab compares indistinguishable matrices, prices and linked imports', async () => {
  const { w, el, errors } = syntheticWorkbench('observe-112.html')
  try {
    w.HTMLElement.prototype.scrollTo = () => {}
    w.eval(w.document.querySelector('script').textContent)
    const panel = el('observerLab'),
      q = (k) => panel.querySelector('[data-' + k + ']')
    assert.equal(panel.hidden, false)
    assert.equal(q('pair').children.length, 2)
    const cells = q('grid').children
    cells[1].click()
    cells[3].click()
    assert.match(q('result').textContent, /false/)
    assert.equal(q('step').disabled, true)
    q('hide').click()
    function change(field, value) {
      field.value = value
      field.dispatchEvent(new w.Event('change'))
    }
    change(q('quantity'), 'trace')
    assert.match(q('step').textContent, /1,1/)
    change(q('prices').querySelector('input'), '8')
    assert.match(q('step').textContent, /2,2/)
    q('step').click()
    const source = el('benchSource')
    source.value = 'X = stretch(2,3,4)'
    source.dispatchEvent(new w.Event('input'))
    el('runBench').click()
    el('benchCards').querySelector('[title^="X ="]').click()
    q('import').click()
    assert.match(q('source').textContent, /X ·/)
    for (let i = 0; i < 3; i++) q('step').click()
    assert.match(q('result').textContent, /Determined · 9/)
    assert.equal(q('meter').querySelector('b').textContent, '10')
    let saved
    w.Blob = Blob
    w.URL.createObjectURL = (b) => {
      saved = b
      return 'blob:local'
    }
    w.URL.revokeObjectURL = () => {}
    w.HTMLAnchorElement.prototype.click = () => {}
    q('export').click()
    assert.deepEqual(JSON.parse(await saved.text()).visible, [4, 8, 0])
    const project = el('projectDialog')
    project.querySelector('[data-write]').click()
    q('hide').click()
    const file = project.querySelector('input[type=file]')
    Object.defineProperty(file, 'files', { get: () => [saved] })
    project.showModal()
    await file.onchange()
    assert.match(q('result').textContent, /Determined · 9/)
    assert.deepEqual(errors, [])
  } finally {
    w.close()
  }
})

test('adaptive instrument wires branches, rejects early stops and restores project', async () => {
  const { w, el, errors } = syntheticWorkbench('instrument-113.html')
  try {
    w.eval(w.document.querySelector('script').textContent)
    const p = el('instrumentLab'),
      q = (k) => p.querySelector('[data-' + k + ']')
    assert.equal(p.hidden, false)
    const solved = () => q('reports').rows[0].cells[4].textContent
    assert.equal(solved(), '512')
    assert.equal(q('reports').rows[0].cells[2].textContent, '3.5')
    q('pin').click()
    const gate = (i) => q('board').querySelectorAll('.instGate')[i]
    gate(0).children[2].click()
    q('stop').click()
    assert.equal(solved(), '256')
    assert.equal(q('reports').rows[4].cells[4].textContent, '512')
    assert.equal(q('failure').querySelectorAll('button').length, 2)
    q('failure').querySelector('button').click()
    assert.match(q('verdict').textContent, /unresolved/)
    gate(0).children[2].click()
    gate(2).children[0].click()
    assert.equal(solved(), '512')
    q('blank').click()
    gate(0).children[2].click()
    q('add').click()
    assert.match(gate(0).children[2].textContent, /#2/)
    q('delete').click()
    assert.match(gate(0).children[2].textContent, /stop/)
    for (const j of [1, 2]) {
      gate(0).children[j].click()
      q('auto').click()
    }
    assert.equal(solved(), '512')
    q('back').click()
    assert.match(q('verdict').textContent, /Next/)
    q('run').click()
    q('copy').click()
    let saved
    w.Blob = Blob
    w.URL.createObjectURL = (b) => {
      saved = b
      return 'blob:local'
    }
    w.URL.revokeObjectURL = () => {}
    w.HTMLAnchorElement.prototype.click = () => {}
    q('save').click()
    assert.equal(JSON.parse(await saved.text()).gates[0].zero, 'auto')
    const project = el('projectDialog')
    project.querySelector('[data-write]').click()
    assert.ok(JSON.parse(await saved.text()).sections.instrument)
    q('reset').click()
    const file = project.querySelector('input[type=file]')
    Object.defineProperty(file, 'files', { get: () => [saved] })
    project.showModal()
    await file.onchange()
    assert.equal(q('board').querySelectorAll('.instGate').length, 1)
    q('recall').click()
    assert.equal(q('board').querySelectorAll('.instGate').length, 9)
    assert.equal(solved(), '512')
    assert.deepEqual(errors, [])
  } finally {
    w.close()
  }
})

test('geometric observer distinguishes obstruction detection from reconstruction and exports descent', async () => {
  const { w, el, errors } = syntheticWorkbench('geometry-observer-114.html')
  try {
    w.eval(w.document.querySelector('script').textContent)
    const p = el('geometricLab'),
      q = (k) => p.querySelector('[data-' + k + ']')
    assert.equal(p.hidden, false)
    assert.match(q('count').textContent, /32 of 128/)
    const pick = (e) =>
      q('world')
        .querySelector('[data-edge="' + e + '"]')
        .dispatchEvent(new w.MouseEvent('click'))
    pick('AB')
    q('next').click()
    q('next').click()
    assert.match(q('answer').textContent, /cannot extend/)
    assert.match(q('spent').textContent, /Spent 3/)
    assert.match(q('certificate').textContent, /A → B → C → A/)
    assert.equal(q('next').disabled, true)
    q('send').click()
    const sheaf = el('descentLab')
    assert.equal(sheaf.hidden, false)
    assert.match(sheaf.querySelector('[data-values]').textContent, /Detector/)
    const code = sheaf.querySelector('[data-code]')
    code.value = 'editing'
    q('send').click()
    assert.equal(code.value, 'editing')
    assert.match(q('message').textContent, /draft/)
    q('demo').selectedIndex = 1
    q('demo').dispatchEvent(new w.Event('change'))
    q('finish').click()
    assert.match(q('spent').textContent, /Spent 9/)
    assert.match(q('answer').textContent, /guaranteed/)
    assert.equal(q('next').disabled, true)
    q('goal').value = 'reconstruct'
    q('goal').dispatchEvent(new w.Event('change'))
    assert.match(q('next').textContent, /CD/)
    pick('CD')
    assert.match(q('certificate').textContent, /F = -1/)
    q('editor').value = 'AB 1 2\nCD 1 1'
    q('apply').click()
    assert.match(q('error').textContent, /Connect/)
    assert.match(q('certificate').textContent, /F = -1/)
    let saved
    w.Blob = Blob
    w.URL.createObjectURL = (b) => {
      saved = b
      return 'blob:local'
    }
    w.URL.revokeObjectURL = () => {}
    w.HTMLAnchorElement.prototype.click = () => {}
    q('export').click()
    assert.equal(JSON.parse(await saved.text()).visible.length, 7)
    sheaf.querySelector('[data-revert]').click()
    const project = el('projectDialog')
    project.querySelector('[data-write]').click()
    assert.equal(JSON.parse(await saved.text()).sections.geometricObserver.goal, 'reconstruct')
    q('hide').click()
    const file = project.querySelector('input[type=file]')
    Object.defineProperty(file, 'files', { get: () => [saved] })
    project.showModal()
    await file.onchange()
    assert.match(q('certificate').textContent, /F = -1/)
    assert.deepEqual(errors, [])
  } finally {
    w.close()
  }
})
