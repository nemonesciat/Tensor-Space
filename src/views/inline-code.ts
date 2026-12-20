import { geometry } from '../tensorscript/fields/geometry.ts'
import { compileFields, isFieldSource } from '../tensorscript/fields/calculus.ts'
import { studioFile, text } from '../project/archive.ts'
export function runDraft(source: string) {
  if (isFieldSource(source)) {
    const p = compileFields(source),
      r = p.integral ?? p.film
    return [
      ...p.nodes.map((n) => n.name + ' = ' + n.components.join(', ')),
      ...p.checks.map((c) => (c.pass ? 'PASS ' : 'FAIL ') + c.left + ' = ' + c.right),
      ...(r ? ['Numerical ∮ ' + r.circulation + ' · flux ' + r.surface + ' · gap ' + r.gap] : []),
      ...(p.film ? ['Area ' + p.film.area] : []),
    ].join('\n')
  }
  return geometry(source)
    .nodes.map((n) => n.name + ' = [' + n.data.map((x) => +x.toPrecision(9)).join(', ') + ']')
    .join('\n')
}
// Only literal component edits round-trip to sliders. Don't silently ignore
// a new equation, a changed transition, or a stale parameter.
export function literalEdits(source: string, base: string, names: string[]) {
  const values = new Map(geometry(source).nodes.map((n) => [n.name, n.data]))
  const mask = (s: string) =>
    s
      .split(/\r?\n/)
      .map((line) => {
        const match = line.match(/^\s*(\w+)\s*=\s*tensor\(([^;]+);([^;]+);([^;]+)\)\s*$/)
        return (match && names.includes(match[1]) ? match.slice(1, 4).join(';') : line).replace(
          /\s+/g,
          '',
        )
      })
      .filter(Boolean)
      .join('\n')
  if (mask(source) !== mask(base))
    throw Error(
      'Only edit the component lists for ' +
        names.join(', ') +
        '. Run other changes as a separate draft. Reload the current lab to start over.',
    )
  return names.map((n) => values.get(n)!)
}
export function inlineEditor(
  root: HTMLElement,
  id: string,
  source: () => string,
  stop: () => void,
  apply?: (code: string) => void,
) {
  const box = document.createElement('section')
  box.className = 'inlineCode'
  box.hidden = true
  box.innerHTML = `<div class="controls"><b>TensorScript draft</b><button data-run>Run · Ctrl+Enter</button>${apply ? '<button data-use>Apply inputs to scene</button>' : ''}<button data-reload>Reload from lab</button><button data-file>Save draft .tsr</button><button data-hide>Hide</button></div>
 <small>Run evaluates this draft separately. Lab controls leave it intact. ${apply ? 'Apply sends the original tensor input rows back to the scene.' : ''}</small>
 <textarea rows="11" spellcheck="false" aria-label="Editable TensorScript draft"></textarea><pre role="status"></pre>`
  root.append(box)
  const area = box.querySelector('textarea')!,
    log = box.querySelector('pre')!
  const btn = (key: string) => box.querySelector<HTMLButtonElement>('[data-' + key + ']')!
  let base: string | undefined
  function load() {
    base = source()
    area.value = base
    log.textContent = ''
  }
  function open() {
    stop()
    if (base === undefined) load()
    box.hidden = false
    area.focus({ preventScroll: true })
    box.scrollIntoView({ block: 'nearest' })
  }
  for (const b of root.querySelectorAll<HTMLButtonElement>('[data-inline]')) b.onclick = open
  area.oninput = () => {
    log.textContent = 'Edited · run to update results.'
  }
  area.onkeydown = (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault()
      e.stopPropagation()
      btn('run').click()
    }
  }
  btn('run').onclick = () => {
    try {
      log.textContent = runDraft(area.value)
      log.scrollTop = 0
    } catch (e) {
      log.textContent = (e as Error).message
    }
  }
  if (apply)
    btn('use').onclick = () => {
      try {
        stop()
        apply(area.value)
        base = source()
        log.textContent = 'Inputs applied. The generated lab source reflects your values.'
      } catch (e) {
        log.textContent = (e as Error).message
      }
    }
  btn('reload').onclick = () => {
    if (area.value !== base && btn('reload').textContent !== 'Discard draft and reload') {
      btn('reload').textContent = 'Discard draft and reload'
      setTimeout(() => (btn('reload').textContent = 'Reload from lab'), 3500)
      return
    }
    load()
    btn('reload').textContent = 'Reload from lab'
  }
  btn('file').onclick = () => {
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([area.value], { type: 'text/plain' }))
    a.download = id + '-draft.tsr'
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 4000)
  }
  btn('hide').onclick = () => (box.hidden = true)
  studioFile.register(
    id + 'Draft',
    () => (base === undefined ? null : { base, code: area.value }),
    (raw) => {
      if (raw !== null) {
        text(raw.base)
        text(raw.code)
      }
      return () => {
        base = raw?.base
        area.value = raw?.code ?? ''
        box.hidden = true
        log.textContent = ''
      }
    },
    () => null,
  )
}
