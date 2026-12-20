import {
  compatible,
  slotName,
  tensor,
  type Slot,
  type Tensor,
} from '../tensorscript/fields/slots.ts'
import { coords, parseSheet, type Axes } from './sheets.ts'
import type { Result } from '../tensorscript/fields/geometry.ts'

export type Annotation = Pick<Tensor, 'slots' | 'unit'>
export const signature = (a: Annotation) =>
  a.slots
    .map(
      (s) =>
        slotName(s) +
        '(' +
        s.frame.coordinates.join(',') +
        ')' +
        (s.frame.orientation === 1 ? '+' : '-'),
    )
    .join(' ') +
  '; ' +
  a.unit +
  '; '
export function typedLiteral(body: string) {
  const [raw, unit, ...rest] = body.split(';').map((x) => x.trim())
  const sheet = parseSheet(rest.join(';'))
  const slots = raw.split(/\s+/).map((s, i): Slot => {
    const match = s.match(/^([A-Za-z]\w*)(\*?)\(([A-Za-z]\w*(?:,[A-Za-z]\w*)+)\)([+-])$/)
    if (!match) throw Error('Use a frame on each slot, e.g. V*(x,y)+.')
    const coordinates = match[3].split(',')
    if (
      coordinates.length !== sheet.sizes[i] ||
      coordinates.length > 4 ||
      new Set(coordinates).size !== coordinates.length
    )
      throw Error('Match each axis to 2–4 distinct frame coordinates.')
    return {
      frame: { name: match[1], coordinates, orientation: match[4] === '+' ? 1 : -1 },
      dual: !!match[2],
    }
  })
  if (slots.length !== sheet.sizes.length) throw Error('Declare one frame per axis.')
  tensor(slots, Array(sheet.sizes.reduce((p, n) => p * n)).fill(0), unit)
  return { sheet, annotation: { slots, unit } }
}
export function matchAnnotations(a?: Annotation, b?: Annotation) {
  if (!a && !b) return
  if (!a || !b) throw Error('Declare both sheets with typedSheet before combining.')
  compatible({ ...a, data: [] }, { ...b, data: [] })
}
export function geometrySheet(node: Result) {
  if (node.slots.length < 2 || ['connection', 'transformConnection'].includes(node.op))
    throw Error(
      'Choose a tensor with at least two slots. Connection coefficients stay in the chart.',
    )
  const axes: Axes = {
    sizes: node.slots.map((s) => s.frame.coordinates.length),
    labels: node.slots.map((_, i) => 'ijklmnop'[i]),
  }
  const parts = [axes.labels.map((x, i) => x + ':' + axes.sizes[i]).join(','), '0']
  node.data.forEach((x, i) => {
    if (x !== 0) parts.push(coords(axes, i).join(',') + '=' + x)
  })
  return 'Sample = typedSheet(' + signature(node) + parts.join('; ') + ')'
}
