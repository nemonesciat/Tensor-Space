import { registry } from './geometry-link.ts'
import { atlasPlot } from './geodesic-atlas-plot.ts'
import { gluingPlot } from './gluing-plot.ts'
import { atlasPlan, atlasSource, geodesicAtlas } from '../tensorscript/fields/geodesic-atlas.ts'
import {
  gluingPlan,
  gluingSource,
  glueFields,
  gluingProbe,
  resolvedField,
} from '../tensorscript/fields/gluing.ts'
import { diskCurvature } from '../tensorscript/fields/disk-curvature.ts'
import { labs } from '../tensorscript/fields/live.ts'
import type { NodeResult } from '../schematic/schematic.ts'
import type { Desk, Editor } from '../project/studio.ts'
import { button, tag } from './studio-editors.ts'
import { showWindow } from './toolboxes.ts'

export const isLabView = (view: Editor) =>
  ['Atlas', 'Gluing', 'Curvature', 'Results'].includes(view)
const fmt = (x: number) => String(+x.toPrecision(4))
const values = (a: number[] | null) => (a ? '[' + a.map(fmt).join(', ') + ']' : 'Unavailable')
function cached<T>(evaluate: (s: string) => T) {
  let source: string, result: T
  return (s: string) => {
    if (source !== s) {
      result = evaluate(s)
      source = s
    }
    return result
  }
}
const atlas = cached(geodesicAtlas),
  gluing = cached(glueFields)
const strengthChanged = new EventTarget()

export function labPane(
  body: HTMLElement,
  view: Editor,
  d: Desk,
  nodes: NodeResult[],
  select: (s: string) => void,
) {
  const tools = tag('div', 'sdLine'),
    state = tag('small'),
    note = tag('div', 'sdValue'),
    canvas = tag('canvas'),
    out = tag('div', 'sdReport')
  body.append(tools, note)
  function safely(fn: () => void) {
    try {
      note.textContent = ''
      fn()
    } catch (e) {
      note.textContent = (e as Error).message
    }
  }
  function editAtlas(fn: (p: ReturnType<typeof atlasPlan>) => void) {
    safely(() => {
      if (registry.hasDraft('atlas')) throw Error('Run or revert the Atlas draft first.')
      const p = atlasPlan(registry.current.atlas)
      fn(p)
      registry.edit('atlas', atlasSource(p), 'Studio atlas')
    })
  }
  function move(i: number, point: number[]) {
    editAtlas((p) => {
      if (i === 3) p.probe = point
      else p.centers[i] = point
    })
    if (i === 3 && registry.current.mode === 'linked')
      registry.select(atlasPlan(registry.current.atlas).probe)
  }
  const linked = button('Link disks', () =>
    safely(() => {
      const mode = registry.current.mode
      registry.connect(mode === 'linked' ? 'detached' : 'linked')
      if (mode !== 'linked') registry.select(atlasPlan(registry.current.atlas).probe)
    }),
  )
  linked.title = 'Share Atlas centers and radius with Gluing, or detach to edit independently'
  const slider = tag('input')
  slider.type = 'range'
  slider.min = '-2'
  slider.max = '2'
  slider.step = '.05'
  slider.setAttribute('aria-label', 'Conformal strength')
  slider.oninput = () => {
    d.strength = Number(slider.value)
    strengthChanged.dispatchEvent(new Event('change'))
  }
  if (view === 'Curvature') {
    tools.append(
      tag('small', '', 'Strength'),
      slider,
      button('Zero', () => {
        slider.value = '0'
        slider.dispatchEvent(new Event('input'))
      }),
      state,
    )
    canvas.width = 960
    canvas.height = 480
    canvas.onclick = (e) => {
      const r = canvas.getBoundingClientRect(),
        h = atlas(registry.current.atlas).plan.surface === 'sphere' ? Math.PI / 2 : Math.PI
      move(3, [
        Math.PI * ((2 * (e.clientX - r.left)) / r.width - 1),
        h * (1 - (2 * (e.clientY - r.top)) / r.height),
      ])
    }
  } else if (view !== 'Results') {
    tools.append(
      state,
      linked,
      button('Undo', () => safely(registry.undo), 'Undo last geometry edit'),
      button('Lab ↗', () => showWindow(view === 'Atlas' ? 'geodesicAtlasLab' : 'gluingLab')),
    )
    if (view === 'Atlas')
      for (const delta of [-0.1, 0.1])
        tools.append(
          button(delta < 0 ? 'r −' : 'r +', () =>
            editAtlas((p) => (p.radius = Math.max(0.01, Math.min(Math.PI, p.radius + delta)))),
          ),
        )
  }
  if (view !== 'Results') {
    const frame = tag('div', 'sdFrame')
    frame.append(canvas)
    body.append(frame)
    canvas.style.setProperty(
      '--image-ratio',
      String(view === 'Atlas' ? 640 / 510 : view === 'Gluing' ? 640 / 425 : 2),
    )
    canvas.setAttribute('aria-label', view + ' field')
    body.classList.add('sdLab')
    const id = view === 'Gluing' ? 'gluing' : 'atlas'
    canvas.addEventListener('pointerdown', () => registry.gesture(id, true))
    for (const key of ['pointerup', 'pointercancel', 'lostpointercapture'])
      canvas.addEventListener(key, () => registry.gesture(id, false))
  }
  body.append(out)
  const drawAtlas =
    view === 'Atlas'
      ? atlasPlot(canvas, move, (edge) =>
          editAtlas((p) => {
            p.seams = p.seams.includes(edge)
              ? p.seams.filter((x) => x !== edge)
              : [...p.seams, edge]
          }),
        )
      : null
  const drawGluing =
    view === 'Gluing'
      ? gluingPlot(
          canvas,
          (point) => {
            if (registry.current.mode === 'linked') move(3, point)
            else registry.select(point)
          },
          (i, p) =>
            safely(() => {
              if (registry.hasDraft('gluing')) throw Error('Run or revert the Gluing draft first.')
              const plan = gluingPlan(registry.current.gluing)
              plan.centers[i] = p
              registry.edit('gluing', gluingSource(plan), 'Studio gluing')
            }),
        )
      : null
  function draw() {
    const s = registry.current,
      a = atlas(s.atlas),
      g = gluing(s.gluing)
    state.textContent = s.mode + ' · r ' + fmt(view === 'Gluing' ? g.plan.radius : a.plan.radius)
    linked.textContent = s.mode === 'linked' ? 'Detach' : 'Link disks'
    if (drawAtlas) {
      drawAtlas(a)
      out.textContent =
        a.plan.name +
        ' · ' +
        a.plan.surface +
        ' · ' +
        (a.result
          ? a.result.compatible
            ? 'Compatible at probe'
            : 'Conflict at probe'
          : 'No route') +
        ' · Drag A, B, C or the probe'
    } else if (drawGluing) {
      drawGluing(g, s.point, true)
      out.textContent =
        g.plan.name +
        ' · ' +
        g.plan.surface +
        ' · ' +
        g.status +
        ' · ' +
        (g.output || 'strict output blocked')
    } else if (view === 'Curvature') {
      const f = diskCurvature(s.atlas, d.strength ?? 0.6),
        grid = f.grid(88),
        c = canvas.getContext('2d')!
      slider.value = String(f.strength)
      const w = canvas.width / grid.columns,
        h = canvas.height / grid.rows
      grid.cells.forEach(({ gaussian: k }, i) => {
        const v = Math.tanh(Math.abs(k) * 0.75)
        c.fillStyle = 'hsl(' + (k < 0 ? 22 : 171) + ' 62% ' + (10 + 49 * v) + '%)'
        c.fillRect((i % grid.columns) * w, Math.floor(i / grid.columns) * h, w + 1, h + 1)
      })
      const [x, y] = a.plan.probe
      c.beginPath()
      c.arc(
        (x / Math.PI + 1) * 480,
        (1 - y / (f.base ? Math.PI / 2 : Math.PI)) * 240,
        8,
        0,
        2 * Math.PI,
      )
      c.strokeStyle = 'white'
      c.lineWidth = 3
      c.stroke()
      const sample = f.sample(a.plan.probe)
      state.textContent =
        fmt(f.strength) + ' · K ' + fmt(sample.gaussian) + ' · R ' + fmt(sample.scalar)
      out.textContent =
        'Conformal experiment on Atlas · teal K ≥ 0 · amber K < 0 · click to probe. Reference metric unchanged.'
    } else {
      const gaps = gluingProbe(g.plan, s.point).gaps.filter((x): x is number => x !== null)
      out.replaceChildren()
      const row = (key: string, value: string) => {
        const r = tag('div', 'sdStat')
        r.append(tag('span', '', key), tag('b', '', value))
        out.append(r)
      }
      row(
        'Atlas · ' + values(a.plan.probe),
        a.result?.compatible ? 'Compatible at probe' : a.result ? 'Conflict' : 'No route',
      )
      row('Tensor in C', values(a.result?.tensor ?? null))
      row('Gluing · ' + values(s.point), g.status)
      row('Sampled point gap', gaps.length ? fmt(Math.max(...gaps)) : 'No overlap')
      row('Regional output', g.output || 'Strict output blocked')
      row('Value at field probe', values(resolvedField(g, s.point)))
      for (const n of nodes)
        if (labs.has(n.op)) {
          const b = button(n.name + ' · ' + labs.get(n.op)!.title + ' ' + values(n.value), () =>
            select(n.name),
          )
          out.append(b)
        }
      if (!nodes.some((n) => labs.has(n.op)))
        out.append(tag('small', '', 'Build → Live lab adds Workbench results here.'))
    }
  }
  const update = () => safely(draw)
  const unsubscribe = registry.subscribe(update),
    unwatch = registry.watchPoint(update)
  strengthChanged.addEventListener('change', update)
  update()
  return () => {
    unsubscribe()
    unwatch()
    strengthChanged.removeEventListener('change', update)
  }
}
