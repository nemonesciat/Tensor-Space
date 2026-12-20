import { collection, describeSource, title } from '../library/registry.ts'
import { button, el, download, type Session } from './ui.ts'
export function registry(box: HTMLElement, session: Session) {
  const shelf = collection()
  const records = [
    {
      id: 'Current project',
      record: { format: 'tensor-space.schematic/1', source: session.source, t: session.t },
    },
    ...shelf.entries,
  ]
  const query = document.createElement('input')
  query.type = 'search'
  query.placeholder = 'Search titles, symbols and formulas'
  const duo = el('div'),
    list = el('div'),
    detail = el('div')
  duo.className = 'duo'
  list.style.maxHeight = '54vh'
  list.style.overflow = 'auto'
  function inspect(i: number) {
    const { record, id } = records[i],
      isLemma = record.format === 'tensor-space.lemmas/1'
    const graph = describeSource(record.source, isLemma, 't' in record ? record.t : 0.5)
    const card = el('div'),
      links = el('div')
    detail.replaceChildren(el('h3', title(id)), links, card)
    function focus(key: string) {
      const node = graph.find((x) => x.key === key)!
      const follow = (label: string, names: string[]) => {
        const row = el('div', label + '  ')
        if (!names.length) row.append('—')
        for (const name of names) row.append(button(name, () => focus(name)))
        return row
      }
      card.replaceChildren(
        el('pre', key + ' · ' + node.kind + '\n' + node.detail),
        follow('Uses', node.deps),
        follow(
          'Used by',
          graph.filter((x) => x.deps.includes(key)).map((x) => x.key),
        ),
      )
    }
    for (const node of graph) links.append(button(node.key, () => focus(node.key)))
    focus(graph.at(-1)!.key)
    if (i)
      detail.append(
        button(isLemma ? 'Open in Lemmas' : 'Open diagram', () => session.open(record)),
        button('Download', () => download(id, JSON.stringify(record, null, 2))),
      )
    detail.append(el('pre', record.source))
  }
  function filter() {
    list.replaceChildren()
    records.forEach(({ id, record }, i) => {
      if (!(title(id) + ' ' + record.source).toLowerCase().includes(query.value.toLowerCase()))
        return
      const item = button(title(id), () => inspect(i))
      item.style.display = 'block'
      list.append(item)
    })
    if (!list.children.length) {
      list.textContent = 'No matches.'
      detail.replaceChildren()
    } else (list.firstChild as HTMLButtonElement).click()
  }
  query.oninput = filter
  duo.append(list, detail)
  box.append(
    el('h2', 'Library and dependencies'),
    el(
      'p',
      'Explore the active project or open an example. Follow Uses toward assumptions and Used by toward consequences. Downloads include the complete source.',
    ),
    query,
    button('Download built-ins', () =>
      download('atlas.catalog.json', JSON.stringify(shelf, null, 2)),
    ),
    duo,
  )
  filter()
}
