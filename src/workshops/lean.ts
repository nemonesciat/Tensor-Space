import checked from '../../formal/checked.json'
import { matchReport, leanSource } from '../proofs/lean-export.ts'
import { el, button, choose, download, type Session } from './ui.ts'
export function lean(box: HTMLElement, session: Session) {
  const titles = checked.examples.map((e) => e.title)
  const select = choose([...titles, 'ATG · arithmetic'], show)
  const label = el('p'),
    view = el('pre'),
    audit = el('pre')
  if (session.notebook !== undefined) {
    select.prepend(new Option('Current notebook', 'Current notebook'))
    select.selectedIndex = 0
  }
  function show() {
    view.textContent = ''
    audit.textContent = ''
    try {
      if (select.value === 'ATG · arithmetic') {
        label.textContent = 'Bundled Lean run · integer arithmetic'
        view.textContent = checked.arithmetic
        audit.textContent = checked.output
      } else {
        const source =
          select.value === 'Current notebook'
            ? session.notebook!
            : checked.examples.find((e) => e.title === select.value)!.source
        const code = leanSource(source),
          exact = matchReport(source, checked.examples)
        view.textContent = code
        label.textContent = exact
          ? 'Exact match to bundled Lean run · ' + exact.title
          : 'Generated only · run Lean to verify this version.'
        audit.textContent =
          exact?.output ??
          'Save the notebook under Lemmas and run npm run lean -- path/to/lemmas.json'
      }
    } catch (e) {
      label.textContent = (e as Error).message
    }
  }
  box.append(
    el('h2', 'Lean proof reports'),
    el(
      'p',
      'This view compares source and generated declarations to a recorded check. The browser does not run Lean. Edit a notebook in Lemmas and return here to inspect the translation.',
    ),
    select,
    button('Export Lean', () => {
      if (view.textContent) download('TensorSpace.lean', view.textContent)
    }),
    label,
    view,
    audit,
    el('small', checked.version),
  )
  show()
}
