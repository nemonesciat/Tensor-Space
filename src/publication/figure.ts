import { zeroPairs } from '../schematic/compounds.ts'
import { geometric, dynamics, components, keyframes } from './geometry.ts'
import jacobi from '../../examples/jacobi.proof.json' with { type: 'json' }
export { jacobi }
import sample from '../../examples/aligned-crossed.proof.json' with { type: 'json' }
import checked from '../../formal/checked.json' with { type: 'json' }
import { project, runProgram, type NodeResult } from '../schematic/schematic.ts'
import { indexSource } from '../schematic/indices.ts'
import { readProof } from '../proofs/timeline.ts'
import { verdict } from '../library/catalog.ts'
import { prove } from '../proofs/statements.ts'
import { matchReport } from '../proofs/lean-export.ts'
import { Plate, pdf, svg, tikz } from './vector.ts'
export { sample }
export type Options = {
  yaw?: number
  pitch?: number
  probe?: number[]
  node?: string
  style?: string
  number?: number
  title?: string
  caption?: string
  view?: string
  link?: string
}
function pairing(p: Plate) {
  for (const offset of [0, 320]) {
    const x = offset + 78,
      y = offset + 242
    p.label(offset + 160, 80, offset ? '(b)  Crossed' : '(a)  Aligned', 16)
    const one = 'M ' + x + ' 125 L ' + y + (offset ? ' 203' : ' 125')
    const two = 'M ' + x + ' 203 L ' + y + (offset ? ' 125' : ' 203')
    p.line(one, p.a, 3)
    p.line(two, 'FFFFFF', 10)
    p.line(two, p.b, 3)
    for (const [i, name] of Array.from('ABCD').entries()) {
      const u = i < 2 ? x : y,
        v = i % 2 ? 203 : 125
      p.box(u - 21, v - 21, 42, 42, (i < 2 ? i % 2 : (i + Number(!!offset)) % 2) ? p.b : p.a)
      p.label(u, v + 8, name, 24, p.ink, 'italic')
    }
    p.label(offset + 160, 260, offset ? 'AD + BC' : 'AC + BD', 22, p.ink, 'italic')
  }
  p.line('M 320 70 L 320 266', p.muted, 0.6)
  p.line('M 32 283 L 608 283', p.muted, 0.6)
  p.label(320, 321, '(AC + BD) - (AD + BC) = (A - B)(C - D)', 22, p.ink, 'italic')
  return 321
}
function indices(p: Plate, n: NodeResult) {
  const f = n.indices!
  const ends = new Map<string, number[]>()
  f.slots.forEach((slot, i) => {
    const x = (p.w * (i + 0.5)) / f.slots.length
    p.box(x - 66, 116, 132, 50)
    p.label(x, 148, f.args[i], 22, p.ink, 'italic', 120)
    slot.forEach((k, j) => {
      const u = x + 42 * (j - (slot.length - 1) / 2)
      if (f.free.includes(k)) {
        p.line('M ' + u + ' 116 L ' + u + ' 86', p.a, 2)
        p.label(u, 79, k, 19, p.a, 'italic')
      } else ends.set(k, [...(ends.get(k) ?? []), u])
    })
  })
  let bottom = 188
  for (const [k, [u, v]] of [...ends].sort((a, b) => a[1][1] - a[1][0] - (b[1][1] - b[1][0]))) {
    bottom += 30
    const d = 'M ' + u + ' 166 L ' + u + ' ' + bottom + ' L ' + v + ' ' + bottom
    p.line(d, 'FFFFFF', 7)
    p.line(d, p.b, 2)
    p.line('M ' + v + ' ' + bottom + ' L ' + v + ' 166', p.b, 2)
    p.label(u - 12, 191, k, 18, p.b, 'italic')
    p.label(v + 12, 191, k, 18, p.b, 'italic')
  }
  p.label(p.w / 2, bottom + 49, indexSource(n, f.args), 21, p.ink, 'italic', p.w - 125)
  return bottom + 49
}
function tree(p: Plate, n: NodeResult, nodes: NodeResult[]) {
  const byName = new Map(nodes.map((a) => [a.name, a]))
  let count = 0,
    leaves = 0
  function visit(a: NodeResult, d: number): { x: number; y: number } {
    if (++count > 56 || d > 10) throw Error('Large dependency tree. Select an intermediate node.')
    const names = a.args.filter((k) => a.deps.includes(k))
    const children = names
      .concat(a.deps.filter((k) => !names.includes(k)))
      .map((k) => visit(byName.get(k)!, d + 1))
    const x = 96 + (n.depth - d) * 184,
      y = children.length ? (children[0].y + children.at(-1)!.y) / 2 : 99 + 76 * leaves++
    for (const child of children) {
      p.line(
        'M ' +
          (child.x + 68) +
          ' ' +
          child.y +
          ' C ' +
          (child.x + 96) +
          ' ' +
          child.y +
          ' ' +
          (x - 96) +
          ' ' +
          y +
          ' ' +
          (x - 68) +
          ' ' +
          y,
        p.muted,
      )
    }
    p.box(x - 68, y - 28, 136, 56, d ? p.a : p.b)
    p.label(x, y - 3, a.name, 17, p.ink, 'italic', 125)
    p.label(x, y + 17, a.op, 12, p.muted, 'sans', 125)
    return { x, y }
  }
  p.w = Math.max(640, 192 + 184 * n.depth)
  visit(n, 0)
  const y = 90 + 76 * leaves
  p.label(
    p.w / 2,
    y,
    n.name + ' = ' + (n.body.length < 65 ? n.body : n.op + '(...)'),
    17,
    p.ink,
    'roman',
    p.w - 120,
  )
  return y
}
function rational(v: number) {
  for (let d = 1; d <= 1000; d++)
    if (Number.isSafeInteger(v * d) && (v * d) / d === v) return v * d + (d === 1 ? '' : '/' + d)
  return String(v)
}
export function figure(input: unknown, options: Options = {}) {
  const { style = 'color', number = 1, view = 'auto', link = '' } = options
  if (
    !['color', 'mono'].includes(style) ||
    ![
      'auto',
      'tree',
      'indices',
      'pairing',
      'geometry',
      'dynamics',
      'components',
      'keyframes',
    ].includes(view) ||
    !Number.isInteger(number) ||
    number < 1 ||
    number > 9999
  )
    throw Error('Expected color or mono, a supported view and a number from 1 to 9999.')
  if (link && (!/^https:\/\/[!-~]+$/.test(link) || new URL(link).protocol !== 'https:'))
    throw Error('Use an HTTPS replay link.')
  const p = new Plate(style === 'mono')
  let data: unknown
  let title = '',
    caption = '',
    evidence = '',
    mode = '',
    equation = 0,
    selected = ''
  const raw = input as { format: string; source: string }
  if (raw.format === 'tensor-space.lemmas/1') {
    if (options.node || view !== 'auto') throw Error('Use auto without a node for a notebook.')
    const { results } = prove(raw.source)
    const lean = matchReport(raw.source, checked.examples)
    mode = 'notebook'
    title = 'Lemma notebook'
    caption =
      'Read from top to bottom. Each use rewrites a previous result or an explicit assumption.'
    evidence =
      (lean ? 'Recorded Lean check' : 'Symbolic check') +
      (results.some((r) => r.conditions.length) ? ' / conditional statements' : ' / unconditional')
    const rows = raw.source
      .split('\n')
      .map((v) => v.trim())
      .filter(Boolean)
    if (rows.length > 50) throw Error('Use a notebook with up to 50 lines.')
    rows.forEach((s, i) =>
      p.label(
        320,
        84 + i * 27,
        s,
        s.startsWith('lemma ') ? 17 : 14,
        s.startsWith('assume ') ? p.b : s === 'check' ? p.a : p.ink,
        'roman',
        530,
      ),
    )
    equation = 84 + (rows.length - 1) * 27
  } else {
    const proof = raw.format === 'tensor-space.proof/1' ? readProof(raw) : null
    const scene = proof?.scene ?? project(raw)
    let nodes = runProgram(scene.source, scene.t)
    for (const key of proof?.path ?? []) nodes = nodes.find((a) => a.name === key)!.inner!
    selected =
      options.node ??
      proof?.c.left ??
      (view === 'keyframes' ? scene.timeline?.focus : undefined) ??
      nodes.at(-1)!.name
    const n = nodes.find((a) => a.name === selected)
    if (!n) throw Error('Unknown figure node ' + selected)
    const match =
      !proof?.path.length &&
      scene.source.trim() === sample.scene.source &&
      selected === 'difference'
    mode = view === 'auto' ? (match ? 'pairing' : n.indices ? 'indices' : 'tree') : view
    evidence = 'Schematic / t = ' + rational(scene.t)
    if (proof && selected === proof.c.left) {
      const v = verdict(raw),
        route = v.branches.find((b) => b.established)
      evidence = route
        ? 'Symbolic / ' + v.claim + ' / ' + route.cancellations + ' exact cancellations'
        : 'Unfinished proof / ' + v.claim
    }
    if (mode === 'keyframes') {
      if (!scene.timeline || proof?.path.length)
        throw Error('Open Timeline and select a project map first.')
      ;({ title, caption, equation, data } = keyframes(
        p,
        n.name,
        scene.source,
        scene.timeline,
        options,
      ))
      evidence = 'Numerical sweep / ' + scene.timeline.keys.length + ' keyframes'
    } else if (['geometry', 'dynamics', 'components'].includes(mode)) {
      const jac =
        !proof?.path.length && scene.source.trim() === jacobi.scene.source && selected === 'J'
      const cancellations = mode === 'geometry' ? zeroPairs(nodes, n.name, scene.t) : 0
      const exactZero = cancellations > 0
      const result =
        mode === 'geometry'
          ? geometric(p, n, nodes, options, jac ? 'jacobi' : match ? 'memory' : '', exactZero)
          : mode === 'dynamics'
            ? dynamics(p, n, options)
            : components(p, n, nodes)
      ;({ title, caption, equation, data } = result)
      if (!proof || selected !== proof.c.left || mode !== 'geometry')
        evidence =
          mode === 'geometry' && exactZero
            ? 'Symbolic / ' + n.name + ' = 0 / ' + cancellations + ' exact cancellations'
            : 'Numerical illustration'
      evidence += '   /   t = ' + rational(scene.t)
    } else if (mode === 'pairing') {
      if (!match || (proof && proof.c.right !== 'factored'))
        throw Error('Use the aligned-crossed example with difference selected.')
      title = 'What changes when the partners switch?'
      caption = 'Lines pair factors in left-to-right product order. The crossing is not a junction.'
      equation = pairing(p)
    } else if (mode === 'indices') {
      if (!n.indices) throw Error('Select an indexed result.')
      title = 'Index diagram for ' + n.name
      caption =
        'Free indices rise above the factors. Each joined pair below sums over one repeated index.'
      equation = indices(p, n)
    } else {
      title = 'Dependencies of ' + n.name
      caption =
        'Read from inputs at left to the result at right. Repeated names refer to the same input.'
      equation = tree(p, n, nodes)
    }
  }
  title = options.title?.trim() || title
  caption = options.caption?.trim() || caption
  if (title.length > 60 || caption.length > 180)
    throw Error('Limit title to 60 and caption to 180 characters.')
  p.label(p.w / 2, 34, title, 24, p.ink, 'roman')
  p.line('M 24 50 L ' + (p.w - 24) + ' 50', p.muted, 0.7)
  p.label(p.w - 33, equation, '(' + number + ')', 14, p.muted, 'roman')
  let y = equation + 35
  for (const row of caption.match(/.{1,83}(?:\s|$)|\S{1,83}/g) ?? []) {
    p.label(p.w / 2, y, row.trim(), 13, p.muted, 'roman')
    y += 18
  }
  p.label(p.w / 2, y + 10, evidence, 12, p.a)
  p.h = y + 32
  const manifest = {
    format: 'tensor-space.figure/1',
    mode,
    selected,
    data,
    title,
    caption,
    evidence,
    width: p.w,
    height: p.h,
    options: { ...options, style, number, view, link },
    input,
  }
  return {
    svg: svg(p, title, caption + ' ' + evidence + (link ? ' Replay ' + link : '')),
    tex: tikz(p),
    pdf: pdf(p),
    json: JSON.stringify(manifest, null, 2),
    manifest,
  }
}
