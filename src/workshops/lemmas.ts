import { prove, scripts } from '../proofs/statements.ts'
import { el, button, choose, download } from './ui.ts'
export function lemmas(box: HTMLElement) {
  const editor = document.createElement('textarea'),
    report = el('pre')
  editor.rows = 10
  editor.style.width = '98%'
  editor.spellcheck = false
  editor.setAttribute('aria-label', 'Lemma program')
  const menu = choose(Object.keys(scripts), load)
  function load() {
    editor.value = scripts[menu.value as keyof typeof scripts]
    run()
  }
  function run() {
    try {
      report.textContent = prove(editor.value).log.join('\n')
    } catch (e) {
      report.textContent = (e as Error).message
    }
  }
  editor.oninput = run
  box.append(
    el('h2', 'Lemma notebook'),
    el(
      'p',
      'Variables are endomorphisms of one space. Use * for composition and [A,B] for AB − BA. Each use rewrites the first matching subtree on the left. A check expands the remaining difference. Only unconditional results become rules.',
    ),
    menu,
    button('Check', run),
    button('Save notebook', () => download('lemmas.txt', editor.value)),
    editor,
    report,
  )
  load()
}
