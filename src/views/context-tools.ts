import { wireOperations, wireValues, type WireOp } from '../tensorscript/fields/wires.ts'
import type { NodeResult } from '../schematic/schematic.ts'
import { snapshot, worldEligible, type WorldCommand } from './world-links.ts'
import { tag, menu, button } from './studio-editors.ts'

const catalog = wireOperations()
export function checkedOperation(op: WireOp, a: NodeResult, b: NodeResult) {
  const spec = catalog.operations.find((s) => s.key === op)
  const left = snapshot(a),
    right = snapshot(b)
  if (
    !spec ||
    spec.frame !== left.frame ||
    spec.frame !== right.frame ||
    spec.inputs[0] !== left.kind ||
    spec.inputs[1] !== right.kind
  )
    throw Error('The current operands do not match this operation.')
  const values = wireValues(op, left.values, right.values)
  return { expression: op + '(' + a.name + ', ' + b.name + ')', kind: spec.output, values }
}
export function contextTools(n: NodeResult, nodes: NodeResult[], run: (cmd: WorldCommand) => void) {
  const box = tag('details', 'contextTools')
  box.append(tag('summary', '', 'Compatible operations'))
  if (!worldEligible(n)) {
    box.append(
      tag(
        'p',
        '',
        'This catalog needs a Cartesian 3D vector, map or bilinear map. Choose a compatible object or supply an explicit projection first.',
      ),
    )
    return box
  }
  const kinds = new Set(nodes.filter(worldEligible).map((a) => a.kind))
  const available = (spec: (typeof catalog.operations)[number]) =>
    Number(spec.inputs.every((k) => kinds.has(k)))
  const options = catalog.operations
    .filter((s) => s.inputs.some((k) => k === n.kind))
    .sort((a, b) => available(b) - available(a))
  const form = tag('div')
  function configure(index: number) {
    const spec = options[index]
    let slot = spec.inputs.findIndex((k) => k === n.kind)
    const candidates = nodes.filter((a) => worldEligible(a) && a.kind === spec.inputs[1 - slot])
    let other = candidates.find((a) => a !== n) ?? candidates[0]
    const description = tag('p', '', spec.description)
    form.replaceChildren(description)
    if (!other) {
      form.append(
        tag(
          'p',
          '',
          'Add a ' + spec.inputs[1 - slot] + ' in Workbench to use ' + spec.example + '.',
        ),
      )
      return
    }
    const preview = tag('code'),
      result = tag('small')
    const operands = () => (slot ? ([other, n] as const) : ([n, other] as const))
    const insert = button('Insert result', () => {
      const [a, b] = operands()
      run({ from: a.name, to: b.name, op: spec.key })
    })
    const update = () => {
      const plan = checkedOperation(spec.key, ...operands())
      preview.textContent = plan.expression + ' → ' + plan.kind
      result.textContent =
        'Numerical · ℝ³ · ' + plan.values.map((v) => String(+v.toPrecision(4))).join('  ')
      insert.disabled = plan.values.some((v) => !Number.isFinite(v) || Math.abs(v) > 1e6)
      if (insert.disabled) result.textContent = 'Result exceeds the World component limit of 10⁶.'
    }
    const operand = menu(
      'Other operand',
      candidates.map((a) => a.name),
      other.name,
      (v) => {
        other = candidates.find((a) => a.name === v)!
        operand.value = v
        update()
      },
    )
    form.append(operand, preview, result)
    if (spec.inputs[0] === spec.inputs[1])
      form.append(
        button('Swap order', () => {
          slot = 1 - slot
          update()
        }),
      )
    form.append(insert)
    update()
  }
  const titles = options.map((s) => s.displayName)
  const select = menu('Compatible operation', titles, titles[0], (s) => {
    select.value = s
    configure(titles.indexOf(s))
  })
  box.append(select, form)
  configure(0)
  return box
}
