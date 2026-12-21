import { studioFile } from '../project/archive.ts'
import { type Experiment, coordinate, validateExperiments } from '../project/experiments.ts'
import { button, tag } from './studio-editors.ts'
import { fmtScan } from './discovery-plot.ts'

export function experimentBook(
  host: HTMLElement,
  replay: (x: Experiment, id: number) => void,
  clear: () => void,
) {
  let items: Experiment[] = []
  const notebook = document.getElementById('metricNotebook')!.querySelector('.kit')!
  const mirror = tag('details'),
    summary = tag('summary', '', 'Discovery experiments'),
    list = tag('div')
  mirror.append(summary, list)
  notebook.prepend(mirror)
  const render = () => {
    summary.textContent = 'Discovery experiments · ' + items.length + ' · saved with Project'
    for (const target of [host, list]) {
      target.classList.add('experimentBook')
      target.replaceChildren()
      if (!items.length)
        target.append(tag('small', '', 'Keep a sample in Discovery to replay it here.'))
      items.forEach((item, i) => {
        const entry = tag('div', 'controls')
        const name = '#' + (i + 1) + ' ' + item.name + (item.parent ? ' ← #' + item.parent : '')
        const x = item.scan
        const location =
          x.target +
          ' · ' +
          x.parameter +
          ' = ' +
          fmtScan(coordinate(x, item.index)) +
          (item.y ? ' · ' + item.y.parameter + ' = ' + fmtScan(coordinate(item.y, item.row)) : '')
        const details = tag('details'),
          label = tag('summary', '', location)
        details.append(
          label,
          tag(
            'pre',
            '',
            item.evidence +
              '\nTolerance ' +
              x.tolerance +
              ' · ' +
              x.count +
              ' × ' +
              (item.y?.count ?? 1) +
              '\n' +
              x.source,
          ),
        )
        entry.append(
          button('Replay ' + name, () => replay(item, i + 1)),
          details,
        )
        target.append(entry)
      })
    }
  }
  studioFile.register(
    'discoveryExperiments',
    () => items,
    (raw) => {
      const saved = validateExperiments(raw)
      return () => {
        items = saved
        clear()
        render()
      }
    },
    () => [] as Experiment[],
  )
  render()
  return (item: Experiment) => {
    items = validateExperiments([...items, item])
    render()
    return items.length
  }
}
