// The source editor owns the live schematic. The .tsr program has a separate draft.
// Borrow its actual panel only while the TensorScript tab is selected.
export function codeTabs(dock: HTMLElement, script: HTMLElement) {
  const doc = dock.ownerDocument
  const bar = doc.createElement('div')
  bar.className = 'codeTabs'
  const source = doc.createElement('button'),
    lab = doc.createElement('button')
  source.textContent = 'Schematic source'
  lab.textContent = 'TensorScript'
  const selection = doc.createElement('small')
  const info = dock.querySelector<HTMLElement>('#nodeInfo')!
  const update = () => {
    const name = info.querySelector('strong')?.textContent ?? 'No selection'
    const value = info.querySelector('pre')?.textContent?.replace(/\s+/g, ' ') ?? ''
    selection.textContent = 'Live · ' + name + '   ' + value.slice(0, 82)
  }
  const observer = new MutationObserver(update)
  observer.observe(info, { childList: true, subtree: true })
  update()
  bar.append(source, lab, selection)
  dock.querySelector('.floatHead')!.after(bar)
  const placeholder = document.createComment('TensorScript home')
  function release() {
    if (placeholder.parentNode) {
      placeholder.replaceWith(script)
      script.hidden = true
    }
    dock.classList.remove('showScript')
    source.classList.add('on')
    lab.classList.remove('on')
  }
  release()
  source.onclick = release
  lab.onclick = () => {
    if (placeholder.parentNode) return
    if (script.ownerDocument !== document || !script.hidden) {
      script.ownerDocument.defaultView?.focus()
      script.querySelector('textarea')?.focus()
      selection.textContent = 'TensorScript is already open. Close its panel to use it here.'
      return
    }
    script.before(placeholder)
    dock.append(script)
    script.hidden = false
    dock.classList.add('showScript')
    source.classList.remove('on')
    lab.classList.add('on')
    dock.scrollTop = 0
  }
  dock.addEventListener('show-live-source', release)
  return () => {
    observer.disconnect()
    dock.removeEventListener('show-live-source', release)
    release()
    bar.remove()
  }
}
