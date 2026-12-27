// Move one live panel between same-origin documents. All computation remains in the opener.
export function labWindow(panel: HTMLElement, title: string, head: HTMLElement) {
  const button = document.createElement('button')
  button.textContent = 'Pop out'
  button.title = 'Move this lab to another browser window. Keep the project window open.'
  head.append(button)
  let child: Window | null = null
  let restore: (close?: boolean) => void = () => {}
  button.onclick = () => {
    if (child) {
      restore()
      return
    }
    const back = panel.parentElement
    if (!back) return
    const win = window.open(
      '',
      '_blank',
      'popup,width=' +
        Math.max(520, panel.offsetWidth) +
        ',height=' +
        Math.max(480, panel.offsetHeight),
    )
    if (!win) {
      button.textContent = 'Retry pop out'
      button.title = 'Allow pop-ups for this site, then retry. The lab remains here.'
      return
    }
    const marker = document.createComment('Lab home')
    back.insertBefore(marker, panel)
    const offset = panel.scrollTop
    child = win
    const home = () => {
      if (child !== win) return
      const scroll = panel.scrollTop
      child = null
      if (marker.parentNode) marker.replaceWith(panel)
      else back.append(panel)
      button.textContent = 'Pop out'
      panel.scrollTop = scroll
      window.removeEventListener('pagehide', leave)
      window.dispatchEvent(new Event('resize'))
    }
    const leave = () => restore()
    restore = (close = true) => {
      if (child !== win) return
      home()
      if (close && !win.closed) win.close()
    }
    try {
      const doc = win.document
      win.opener = null
      doc.title = title + ' · Tensor Space'
      for (const style of document.querySelectorAll('head style, head link[rel="stylesheet"]'))
        doc.head.append(style.cloneNode(true))
      const style = doc.createElement('style')
      style.textContent = `#bench .floating{inset:0!important;width:100%!important;height:100%!important;max-width:none;max-height:none;resize:none!important;border:none;border-radius:0}
      #bench .floatHead{flex-wrap:wrap}#bench .floatHead span{cursor:default}#bench .floatHead [data-maximize]{display:none}`
      doc.head.append(style)
      const host = doc.createElement('div')
      host.id = 'bench'
      doc.body.replaceChildren(host)
      host.append(panel)
      panel.scrollTop = offset
      button.textContent = 'Return to studio'
      button.title = 'Keep the project window open. Click to move back.'
      win.addEventListener('pagehide', home, { once: true })
      window.addEventListener('pagehide', leave)
      window.dispatchEvent(new Event('resize'))
    } catch {
      restore()
      button.textContent = 'Retry pop out'
    }
  }
  return { away: () => !!child, focus: () => child?.focus(), restore: () => restore() }
}
