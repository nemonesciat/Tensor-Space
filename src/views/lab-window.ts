import { codeTabs } from './code-tabs.ts'
// Each companion owns the original DOM subtree. The project and callbacks stay in the opener.
export type Placement = { id: string; x: number; y: number; w: number; h: number; script?: boolean }
export const corePanels = ['diagramWindow', 'probePane', 'benchDock']
type Display = {
  panel: HTMLElement
  title: string
  away: () => boolean
  focus: () => void
  restore: () => void
  detach: (box?: Placement) => boolean
  placement: () => Placement | undefined
}
export const displays = new Map<string, Display>()
export const layoutChanged = () => window.dispatchEvent(new Event('display-layout'))
export function studioElement(id: string): HTMLElement {
  const local = document.getElementById(id)
  if (local) return local
  for (const d of displays.values()) {
    if (!d.away()) continue
    const node = d.panel.ownerDocument.getElementById(id)
    if (node && d.panel.contains(node)) return node
  }
  return null!
}
export function labWindow(panel: HTMLElement, title: string, head: HTMLElement) {
  const id = panel.id
  const core = corePanels.includes(id)
  const button = document.createElement('button')
  const help = 'Move this panel to another browser window. Keep the project window open.'
  button.textContent = 'Pop out'
  button.title = help
  head.append(button)
  let child: Window | null = null
  let restore = () => {}
  function detach(box?: Placement) {
    if (child) {
      child.focus()
      return true
    }
    const back = panel.parentElement
    if (!back) return false
    const width = box?.w ?? Math.max(560, panel.offsetWidth)
    const height = box?.h ?? Math.max(520, panel.offsetHeight)
    const win = window.open(
      '',
      '_blank',
      `popup,width=${width},height=${height}` + (box ? `,left=${box.x},top=${box.y}` : ''),
    )
    if (!win) {
      button.textContent = 'Retry pop out'
      button.title = 'Allow pop-ups for this site, then retry. The panel remains here.'
      return false
    }
    const marker = document.createComment('Display home')
    back.insertBefore(marker, panel)
    const offset = panel.scrollTop
    child = win
    const refresh = () => {
      layoutChanged()
      window.dispatchEvent(new Event('resize'))
    }
    let cleanup = () => {}
    const home = () => {
      if (child !== win) return
      cleanup()
      const scroll = panel.scrollTop
      child = null
      if (marker.parentNode) marker.replaceWith(panel)
      else back.append(panel)
      button.textContent = 'Pop out'
      button.title = help
      panel.scrollTop = scroll
      window.removeEventListener('pagehide', leave)
      win.removeEventListener('resize', resize)
      restore = () => {}
      refresh()
    }
    const leave = () => restore()
    const resize = () => window.dispatchEvent(new Event('resize'))
    restore = () => {
      if (child !== win) return
      home()
      if (!win.closed) win.close()
    }
    try {
      const doc = win.document
      win.opener = null
      doc.title = title + ' · Tensor Space'
      for (const style of document.querySelectorAll('head style, head link[rel="stylesheet"]'))
        doc.head.append(style.cloneNode(true))
      const style = doc.createElement('style')
      style.textContent = `#bench > :first-child{position:fixed!important;inset:0!important;width:100%!important;height:100%!important;max-width:none;max-height:none;resize:none!important;border:none;border-radius:0}
      #bench .floatHead{display:flex;position:sticky;top:0;z-index:20;background:#193048;color:#8bf1df;padding:6px 10px;align-items:center;gap:8px;flex-wrap:wrap}
      #bench .floatHead span{cursor:default}#bench .floatHead [data-maximize],#bench .floatLaunch,#bench #dockBench{display:none}
      #bench #benchSource{height:51vh;font-size:16px}
      #bench .codeTabs{display:flex;align-items:center;gap:8px;flex-wrap:wrap;padding:12px 0}
      #bench .codeTabs small{color:#85ebdc;font:13px monospace;overflow-wrap:anywhere}
      #bench #benchDock.showScript > :not(.floatHead,.codeTabs,#tsrLab),#bench #benchDock #tsrLab > .floatHead{display:none!important}
      #bench #benchDock #tsrLab .experiment{padding:0}
      #bench #benchDock #tsrLab textarea{min-height:38vh}
      #bench #benchDock #tsrLab pre{overflow:auto}
      #bench #probePane #probeWorld{flex:1;min-height:0}
      #bench #diagramWindow #benchGraph{flex:1;min-height:0}`
      doc.head.append(style)
      const host = doc.createElement('div')
      host.id = 'bench'
      doc.body.replaceChildren(host)
      host.append(panel)
      if (id === 'benchDock') {
        const script = displays.get('tsrLab')?.panel
        if (script) cleanup = codeTabs(panel, script)
        if (box?.script)
          panel.querySelector<HTMLButtonElement>('.codeTabs button:last-of-type')?.click()
        doc.title = 'Source & TensorScript · Tensor Space'
      }
      panel.scrollTop = offset
      button.textContent = 'Return to studio'
      button.title = 'Keep the project window open. Click to move back.'
      if (core && id === 'diagramWindow')
        doc.addEventListener('keydown', (e) => {
          if (e.target === doc.body && !e.defaultPrevented) {
            const event = new KeyboardEvent('keydown', {
              key: e.key,
              ctrlKey: e.ctrlKey,
              shiftKey: e.shiftKey,
              metaKey: e.metaKey,
              altKey: e.altKey,
              cancelable: true,
            })
            panel.dispatchEvent(event)
            if (event.defaultPrevented) e.preventDefault()
          }
        })
      win.addEventListener('pagehide', home, { once: true })
      win.addEventListener('resize', resize)
      window.addEventListener('pagehide', leave)
      refresh()
      return true
    } catch {
      restore()
      button.textContent = 'Retry pop out'
      return false
    }
  }
  button.onclick = () => {
    if (child) restore()
    else detach()
  }
  const entry = {
    panel,
    title,
    away: () => !!child,
    focus: () => child?.focus(),
    restore: () => restore(),
    detach,
    placement: () =>
      child
        ? {
            id,
            x: Math.round(child.screenX),
            y: Math.round(child.screenY),
            w: child.innerWidth,
            h: child.innerHeight,
            ...(id === 'benchDock' && panel.classList.contains('showScript')
              ? { script: true }
              : {}),
          }
        : undefined,
  }
  displays.set(id, entry)
  return entry
}
