import { JSDOM } from 'jsdom'
import fs from 'node:fs'
import assert from 'node:assert/strict'
import test from 'node:test'
// Boot the self-contained bundle in a synthetic DOM. Stub drawing and layout only.
test('the release bundle loads a map, binds Workbench and opens geometry labs', () => {
  const s = fs.readFileSync('Tensor Space.html', 'utf8')
  const { window: w } = new JSDOM(s, {
    runScripts: 'outside-only',
    url: 'https://example.invalid/',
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
    el('spatialToggle').click()
    assert.ok(el('benchGraph').classList.contains('spatial'))
    assert.ok(card('M').style.transform.includes('scale'))
    const control = (label) =>
      [...w.document.querySelectorAll('.boardControls button')].find((b) => b.textContent === label)
    control('Trace').click()
    assert.equal(card('v').style.opacity, '0.24')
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
    assert.deepEqual(errors, [])
  } finally {
    w.close()
  }
})
