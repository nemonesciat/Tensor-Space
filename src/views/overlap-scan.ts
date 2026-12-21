import { check, studioFile, text } from '../project/archive.ts'
import { coordinate } from '../project/experiments.ts'
import { chartDistance, wrapAngle } from '../tensorscript/fields/geodesic-atlas.ts'
import { glueFields, gluingPlan, gluingSource } from '../tensorscript/fields/gluing.ts'
import { registry } from './geometry-link.ts'
import { phaseMap } from './phase-map.ts'
import { fmtScan } from './discovery-plot.ts'
import { tag, button } from './studio-editors.ts'
import { showWindow } from './toolboxes.ts'

const horizontal = { parameter: 'AC (rad)', start: 0, end: Math.PI, count: 41 }
const vertical = { parameter: 'r (rad)', start: Math.PI / 80, end: Math.PI / 2, count: 40 }
type Mark = { source: string; row: number; index: number; evidence: string }
function sample(source: string, row: number, index: number, base = gluingPlan(source)) {
  const plan = { ...base, centers: base.centers.slice() },
    d = coordinate(horizontal, index)
  const [x, y] = plan.centers[0]
  // Unit-speed eastward geodesic from A. On the sphere its position
  // vector is cos(d) A + sin(d) east(A).
  plan.centers[2] =
    plan.surface === 'torus'
      ? [wrapAngle(x + d), y]
      : [
          wrapAngle(x + Math.atan2(Math.sin(d), Math.cos(d) * Math.cos(y))),
          Math.asin(Math.cos(d) * Math.sin(y)),
        ]
  plan.radius = coordinate(vertical, row)
  return plan
}
export function overlapScan(panel: HTMLElement, ready: () => boolean) {
  const box = tag('details'),
    label = tag('summary', '', 'Explore radius and chart separation'),
    plot = tag('div', 'phaseMap'),
    note = tag('pre'),
    tools = tag('div', 'controls'),
    status = tag('small')
  const book = tag('details'),
    list = tag('div', 'experimentBook')
  book.append(tag('summary', '', 'Gluing experiments · saved with Project'), list)
  document.getElementById('metricNotebook')!.querySelector('.kit')!.prepend(book)
  let records: Mark[] = [],
    current: Mark | undefined,
    origin = ''
  const view = phaseMap(plot, select)
  function select(row: number, index: number) {
    const plan = sample(origin, row, index),
      run = glueFields(gluingSource(plan))
    const evidence = [
      run.status +
        ' · ' +
        (run.output ?? 'no strict output') +
        ' · grid ' +
        run.width +
        ' × ' +
        run.height,
      ...run.pairs.map(
        (p) =>
          p.edge +
          ' · ' +
          (p.equal ? 'same coefficients' : 'different coefficients') +
          ' · ' +
          p.relation +
          ' · ' +
          (p.samples ? 'sampled max ' + fmtScan(p.maximum) : 'no samples'),
      ),
    ].join('\n')
    current = { source: origin, row, index, evidence }
    note.textContent =
      'AC ' +
      fmtScan(coordinate(horizontal, index)) +
      ' rad · radius ' +
      fmtScan(plan.radius) +
      ' rad\n' +
      evidence
    status.textContent = 'Preview only'
    view.show(row, index, 'scalar')
  }
  function scan(source: string, row = 14, index = 20) {
    const initial = glueFields(source)
    const pairs = [
      [0, 1],
      [0, 2],
      [1, 2],
    ].filter((_, i) => !initial.pairs[i].equal)
    origin = source
    const grid = Array.from({ length: vertical.count }, (_, j) =>
      Array.from({ length: horizontal.count }, (_, i) => {
        const p = sample(source, j, i, initial.plan)
        const margin = pairs.length
          ? Math.max(
              ...pairs.map(
                ([a, b]) => 2 * p.radius - chartDistance(p.surface, p.centers[a], p.centers[b]),
              ),
            )
          : 0
        return {
          x: coordinate(horizontal, i),
          reading: { norm: Math.abs(margin), scalar: Math.abs(margin) < 1e-12 ? 0 : margin },
          events: [],
        }
      }),
    )
    view.setup(horizontal, vertical, grid)
    select(row, index)
  }
  function render() {
    list.replaceChildren(
      ...records.map((m, i) =>
        button(
          'Replay #' +
            (i + 1) +
            ' · ' +
            gluingPlan(m.source).name +
            ' · r ' +
            fmtScan(coordinate(vertical, m.row)),
          () => {
            showWindow('gluingLab')
            box.open = true
            scan(m.source, m.row, m.index)
            status.textContent =
              current?.evidence === m.evidence
                ? 'Replay matched displayed evidence'
                : 'Displayed evidence changed'
          },
        ),
      ),
    )
  }
  const reload = button('Scan current disks', () => {
    if (ready()) scan(registry.current.gluing)
  })
  const save = button('Keep preview', () => {
    if (!current) return
    if (records.length >= 32) {
      status.textContent = 'Project limit of 32 gluing previews reached.'
      return
    }
    records.push(current)
    render()
    status.textContent = 'Kept in Notebook · save the project to retain it'
  })
  const apply = button('Apply geometry', () => {
    if (!current || !ready()) return
    if (origin !== registry.current.gluing) {
      status.textContent = 'Gluing changed. Scan the current disks before applying.'
      return
    }
    try {
      registry.edit(
        'gluing',
        gluingSource(sample(origin, current.row, current.index)),
        'Apply overlap sample',
      )
      status.textContent = 'Applied · Undo in Gluing to restore the previous disks'
    } catch (e) {
      status.textContent = (e as Error).message
    }
  })
  tools.append(reload, save, apply, status)
  box.append(
    label,
    tag(
      'p',
      '',
      'C moves east along a geodesic from A. B stays fixed. Each cell shows the largest 2r − distance among pairs with different coefficients. Positive means conflict. Navy marks a numerical boundary, or zero everywhere when all coefficients agree. Select a cell for the full overlap check. Applying updates Atlas too when linked.',
    ),
    tools,
    plot,
    note,
  )
  box.ontoggle = () => {
    if (box.open && !current) scan(registry.current.gluing)
  }
  box.dataset.overlapScan = ''
  panel.querySelector('[data-example]')!.parentElement!.after(box)
  studioFile.register(
    'gluingExperiments',
    () => records,
    (raw) => {
      check(Array.isArray(raw) && raw.length <= 32)
      for (const m of raw) {
        check(
          m &&
            Number.isInteger(m.row) &&
            m.row >= 0 &&
            m.row < vertical.count &&
            Number.isInteger(m.index) &&
            m.index >= 0 &&
            m.index < horizontal.count,
        )
        gluingPlan(text(m.source, 131072))
        text(m.evidence, 4096)
      }
      return () => {
        records = structuredClone(raw)
        current = undefined
        box.open = false
        render()
      }
    },
    () => [] as Mark[],
  )
}
