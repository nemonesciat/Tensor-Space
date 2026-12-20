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
