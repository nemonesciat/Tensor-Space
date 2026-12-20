import { library, type Entry } from '../tensorscript/language/catalog.ts'
import {
  definition,
  exampleFor,
  parameters,
  resolveImport,
} from '../tensorscript/language/imports.ts'

export function insertLibrary(
  source: string,
  entry: Entry,
  spaces: string,
  alias: string,
  inline: boolean,
) {
  const rows = source.split('\n')
  let at = 0
  const declared = []
  for (const [i, row] of rows.entries()) {
    const code = row.split('#')[0].trim()
    if (!code) continue
    const m = /^space\s+(\w+)\s*=\s*([1-8])$/.exec(code)
    if (!m) break
    declared.push({ name: m[1], dimension: Number(m[2]), line: i + 1 })
    at = i + 1
  }
  if (!declared.length)
    throw Error('Declare a space first, for example space V = 3, or try the example.')
  const name = alias.trim() || entry.id.split('.')[1]
  if (!/^[A-Za-z]\w{0,31}$/.test(name)) throw Error('Use a short name starting with a letter.')
  const statement =
    'import ' + entry.id + '(' + spaces.trim() + ')' + (alias.trim() ? ' as ' + name : '')
  const resolved = resolveImport(statement, declared, at + 1)
  for (const row of rows) {
    const code = row.split('#')[0].trim()
    const used =
      /^(?:def|space)\s+(\w+)/.exec(code)?.[1] ??
      /^(\w+)\s*[:=]/.exec(code)?.[1] ??
      /^import\s+\w+\.(\w+)(?:\s*\([^)]*\))?(?:\s+as\s+(\w+))?$/
        .exec(code)
        ?.slice(1)
        .reverse()
        .find(Boolean)
    if (used === name) throw Error(name + ' is already defined. Choose a different alias.')
  }
  const addition = inline ? resolved.source : statement
  rows.splice(at, 0, addition)
  return {
    text: rows.join('\n'),
    start: rows.slice(0, at).join('\n').length + 1,
    length: addition.length,
  }
}

export function libraryPanel(root: HTMLElement, source: HTMLTextAreaElement, run: () => void) {
  root.innerHTML =
    '<details class="shelf"><summary>Library · ' +
    library.length +
    ' mathematical functions</summary>' +
    '<div class="controls"><input type="search" aria-label="Search library" placeholder="Search by name or formula"><select aria-label="Choose function"></select></div>' +
    '<strong></strong><p></p><details><summary>View definition</summary><pre></pre></details>' +
    '<div class="controls"><label>Spaces <input class="spaces" size="7"></label><label>Alias <input class="alias" size="12"></label></div>' +
    '<div class="controls"><button class="use">Insert import</button><button class="edit">Insert definition</button><button class="try">Try example</button><button class="restore" disabled>Restore draft</button></div>' +
    '<small aria-live="polite"></small></details>'
  const find = <T extends HTMLElement = HTMLButtonElement>(s: string) => root.querySelector<T>(s)!
  const menu = find<HTMLSelectElement>('select'),
    search = find<HTMLInputElement>('input[type=search]'),
    spaces = find<HTMLInputElement>('.spaces'),
    alias = find<HTMLInputElement>('.alias'),
    notice = find<HTMLElement>('small'),
    restore = find('.restore')
  let entry = library[0]
  let draft: string | undefined
  function show() {
    const match = library.find((e) => e.id === menu.value)
    for (const selector of ['.use', '.edit', '.try']) find(selector).disabled = !match
    notice.textContent = ''
    find('strong').textContent = match?.formula ?? 'No match. Try metric or forms.'
    find('p').textContent = match?.assumptions ?? ''
    find('pre').textContent = match ? definition(match) : ''
    if (!match) return
    entry = match
    alias.value = ''
    alias.placeholder = entry.id.split('.')[1]
    const declared = Array.from(source.value.matchAll(/^\s*space\s+(\w+)\s*=\s*\d+/gm), (m) => m[1])
    spaces.value = parameters(entry)
      .map((s, i) => declared[i] ?? s)
      .join(',')
  }
  function list() {
    const query = search.value.toLowerCase().trim()
    menu.replaceChildren(
      ...library
        .filter((e) =>
          [e.id, e.formula, e.title, e.assumptions].join(' ').toLowerCase().includes(query),
        )
        .map((e) => new Option(e.title + ' · ' + e.id, e.id)),
    )
    show()
  }
  function insert(inline: boolean) {
    try {
      const addition = insertLibrary(source.value, entry, spaces.value, alias.value, inline)
      source.value = addition.text
      source.dispatchEvent(new Event('input'))
      source.focus()
      source.setSelectionRange(addition.start, addition.start + addition.length)
      source.scrollTop = 0
      notice.textContent =
        'Inserted. Call ' +
        (alias.value.trim() || entry.id.split('.')[1]) +
        ' with named inputs, then run.'
    } catch (e) {
      notice.textContent = (e as Error).message
    }
  }
  search.oninput = list
  search.onkeydown = (e) => {
    if (e.key === 'Enter') e.preventDefault()
  }
  menu.onchange = show
  find('.use').onclick = () => insert(false)
  find('.edit').onclick = () => insert(true)
  find('.try').onclick = () => {
    draft ??= source.value
    restore.disabled = false
    source.value = exampleFor(entry)
    source.scrollTop = 0
    run()
    show()
    notice.textContent =
      'Restore draft returns to the source before your first example. Save any edits you want to keep.'
  }
  restore.onclick = () => {
    if (draft === undefined) return
    source.value = draft
    draft = undefined
    restore.disabled = true
    run()
    show()
  }
  find<HTMLDetailsElement>('.shelf').ontoggle = () => {
    if (find<HTMLDetailsElement>('.shelf').open) show()
  }
  list()
}
