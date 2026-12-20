import { delayed } from '../tensorscript/fields/delay.ts'
import { labs } from '../tensorscript/fields/live.ts'
import type { NodeResult } from '../schematic/schematic.ts'

// Use fresh output names so an external wire never becomes a self-reference.
export function liveSnippet(key: string, nodes: NodeResult[], selected: string) {
  const lines: string[] = []
  function add(base: string, body: string) {
    let name = base,
      i = 1
    while (nodes.some((n) => n.name === name)) name = base + ++i
    lines.push(name + ' = ' + body)
    return name
  }
  const ordered = nodes
    .slice()
    .reverse()
    .sort((a, b) => Number(b.name === selected) - Number(a.name === selected))
  const vector = ordered.find((n) => n.kind === 'vector' && Math.hypot(...n.value) > 0)
  if (delayed(key)) {
    const kind = labs.get(key)!.out
    const input =
      ordered.find((n) => n.kind === kind)?.name ??
      add(
        'Initial',
        kind === 'scalar'
          ? 'scalar(t)'
          : kind === 'vector'
            ? 'vector(t,0.3,0.1)'
            : 'flowLab(0.8,t,0.5)',
      )
    add('Previous', key + '(' + input + ',' + input + ')')
  } else if (key === 'metricLab' || key === 'raiseLab') {
    const v = vector?.name ?? add('Seed', 'vector(0.2,0.7,0.1)')
    if (key === 'metricLab') add('Metric', 'metricLab(' + v + ',2)')
    else {
      const g =
        ordered.find((n) => n.op === 'metricLab')?.name ?? add('Metric', 'metricLab(' + v + ',2)')
      add('Response', 'raiseLab(' + g + ',' + v + ')')
    }
  } else if (key === 'feedbackLab') {
    const seed = vector?.name ?? add('Seed', 'vector(t,0.3,0.1)')
    add('Heading', 'feedbackLab(' + seed + ',16,1)')
  } else if (key === 'cloudLab') {
    const map = ordered.find(
      (n) =>
        ['flowLab', 'leftLab', 'rightLab', 'reliefLab'].includes(n.op) ||
        (n.name === selected &&
          n.kind === 'map' &&
          n.value[1] === n.value[3] &&
          n.value[2] === n.value[6] &&
          n.value[5] === n.value[7]),
    )
    const input = map?.name ?? add('Ricci', 'flowLab(0.8,t,0.5)')
    const axis = vector?.name ?? add('Axis', 'vector(0,1,0)')
    add('Cloud', 'cloudLab(' + input + ',' + axis + ',0.08)')
  } else if (key === 'reliefLab') add('Hill', 'reliefLab(0.36,0.9,t)')
  else if (labs.has(key)) add('Ricci', key + '(0.8,t,0.5)')
  return lines.join('\n')
}

export function liveControls(
  n: NodeResult,
  nodes: NodeResult[],
  box: HTMLElement,
  pause: () => void,
  apply: (args: string[]) => void,
) {
  const lab = labs.get(n.op)!
  const form = document.createElement('form')
  form.className = 'liveControls'
  const heading = document.createElement('strong')
  heading.textContent = '◉ ' + lab.title + ' · Live'
  form.append(heading)
  if (delayed(n.op)) {
    const next = nodes.find((m) => m.name === n.args[1])!
    const preview = document.createElement('small')
    preview.textContent =
      'Next ← ' +
      next.name +
      '  [' +
      next.value.map((x) => Number(x.toPrecision(4))).join(', ') +
      ']'
    form.append(preview)
  }
  const fields = new Map<number, HTMLInputElement>()
  n.args.forEach((value, i) => {
    if (n.inputs[i] !== 'scalar' || !Number.isFinite(Number(value))) return
    const label = document.createElement('label'),
      input = document.createElement('input')
    input.type = 'number'
    input.required = true
    input.step = 'any'
    input.value = value
    input.onfocus = pause
    label.append(lab.ports[i], input)
    fields.set(i, input)
    form.append(label)
  })
  if (fields.size) {
    const button = document.createElement('button')
    button.textContent = 'Apply settings'
    form.append(button)
    form.onsubmit = (e) => {
      e.preventDefault()
      apply(n.args.map((a, i) => fields.get(i)?.value ?? a))
    }
  }
  const outputs = nodes.filter((m) => m.deps.includes(n.name)).map((m) => m.name)
  const note = document.createElement('small')
  note.textContent = outputs.length
    ? 'Feeds → ' + outputs.join(', ')
    : 'Wire the output dot to a compatible input.'
  form.append(note)
  box.append(form)
}
