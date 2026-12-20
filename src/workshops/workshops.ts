import { feedback } from './feedback.ts'
import { notation } from './transcribe.ts'
import { publication } from './publication.ts'
import { lean } from './lean.ts'
import { registry } from './registry.ts'
import { fields } from './fields.ts'
import { arithmetic } from './arithmetic.ts'
import { el, button, type Tool, type Session } from './ui.ts'
import { sculpt } from './sculpt.ts'
import { lemmas } from './lemmas.ts'
import { debuggerView } from './debug.ts'
const tools: Record<string, Tool> = {
  Notation: notation,
  Publish: publication,
  Lean: lean,
  Library: registry,
  Fields: fields,
  Feedback: feedback,
  Arithmetic: arithmetic,
  Debug: debuggerView,
  Lemmas: lemmas,
  Sculpt: sculpt,
}
export function workshops(session: Session) {
  const dialog = document.getElementById('workshops') as HTMLDialogElement
  const body = el('div'),
    tabs = el('div')
  tabs.className = 'benchBar'
  const panes = new Map<string, HTMLElement>()
  for (const [name, tool] of Object.entries(tools))
    tabs.append(
      button(name, () => {
        Array.from(tabs.children).forEach((b) => b.classList.toggle('on', b.textContent === name))
        const current = panes.get(name)
        if (current && name !== 'Lean' && name !== 'Publish') {
          body.replaceChildren(current)
          return
        }
        const pane = el('div')
        body.replaceChildren(pane)
        try {
          tool(pane, session)
          panes.set(name, pane)
        } catch (e) {
          pane.textContent = (e as Error).message
        }
      }),
    )
  tabs.append(
    el('span'),
    button('Close', () => dialog.close()),
  )
  dialog.replaceChildren(tabs, body)
  dialog.showModal()
  Array.from(tabs.querySelectorAll('button'))
    .find(
      (b) =>
        b.textContent ===
        (session.startPublication ? 'Publish' : session.notebook ? 'Lemmas' : 'Library'),
    )!
    .click()
}
