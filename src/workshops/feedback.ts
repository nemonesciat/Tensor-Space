import { journeys } from '../library/journeys.ts'
import { el, button, type Tool } from './ui.ts'
export function launchJourney(preset: number) {
  document
    .getElementById('bench')!
    .dispatchEvent(new CustomEvent('feedback-workshop', { detail: preset }))
}
export const feedback: Tool = (pane) => {
  journeys.forEach(([, name, question, task], i) => {
    pane.append(
      el('h3', question),
      el('p', task),
      button(name, () => {
        ;(document.getElementById('workshops') as HTMLDialogElement).close()
        launchJourney(i)
      }),
    )
  })
}
