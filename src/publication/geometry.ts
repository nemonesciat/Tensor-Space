import { zeroPairs } from '../schematic/compounds.ts'
import { experiments } from '../motion/experiments.ts'
import { runProgram } from '../schematic/schematic.ts'
import { readings, type Track } from '../motion/track.ts'
import { Vector3 as V } from 'three'
import { measure, frame, action } from '../schematic/probe.ts'
import { iterateMatrix } from '../geometry/iteration.ts'
import { determinant } from '../algebra/spaces.ts'
import type { NodeResult } from '../schematic/schematic.ts'
import { Plate } from './vector.ts'
import type { Options } from './figure.ts'

type Point = [number, number]
const seq = (n: number) => Array.from({ length: n }, (_, i) => i)
const rounded = (x: number) => Math.round(x * 100) / 100
const xy = (a: Point) => a.map(rounded).join(' ')
const stroke = (pts: Point[]) => 'M ' + pts.map(xy).join(' L ')
const fmt = (x: number) => String(+x.toPrecision(3))
function tint(color: string, weight: number) {
  return color
    .match(/../g)!
    .map((c) =>
      Math.round(255 - (255 - parseInt(c, 16)) * weight)
        .toString(16)
        .padStart(2, '0'),
    )
    .join('')
}
function rect(p: Plate, x: number, y: number, w: number, h: number, c: string) {
  p.line(
    stroke([
      [x, y],
      [x + w, y],
      [x + w, y + h],
      [x, y + h],
    ]) + ' Z',
    c,
    0.2,
    c,
  )
}
function disk(p: Plate, x: number, y: number, r: number, c: string) {
  p.line(
    stroke(
      seq(20).map((i) => [
        x + r * Math.cos((i * Math.PI) / 10),
        y + r * Math.sin((i * Math.PI) / 10),
      ]),
    ) + ' Z',
    c,
    0.3,
    c,
  )
}
function arrow(p: Plate, [x, y]: Point, [u, v]: Point, c: string, width = 3) {
  const len = Math.hypot(u - x, v - y)
  if (len < 0.4) return
  const dx = (u - x) / len,
    dy = (v - y) / len,
    h = Math.min(4 * width, len * 0.42)
  const a = u - dx * h,
    b = v - dy * h
  p.line(
    stroke([
      [x, y],
      [a, b],
    ]),
    'FFFFFF',
    width + 2.4,
  )
  p.line(
    stroke([
      [x, y],
      [a, b],
    ]),
    c,
    width,
  )
  p.line(
    stroke([
      [u, v],
      [a + 0.38 * h * dy, b - 0.38 * h * dx],
      [a - 0.38 * h * dy, b + 0.38 * h * dx],
    ]) + ' Z',
    c,
    0.6,
    c,
  )
}
function tiles(
  p: Plate,
  a: number[],
  x: number,
  y: number,
  w: number,
  h: number,
  max: number,
  c = p.a,
) {
  a.forEach((v, i) => {
    const weight = max ? Math.sqrt(Math.abs(v) / max) : 0
    const left = x + (i % 3) * w,
      top = y + Math.floor(i / 3) * h
    const fill = tint(c, 0.045 + 0.83 * weight)
    rect(p, left, top, w - 1.5, h - 1.5, fill)
    p.label(
      left + w / 2,
      top + h / 2 + 3,
      fmt(v),
      Math.min(13, h * 0.53),
      weight > 0.75 ? 'FFFFFF' : p.ink,
      'sans',
      w - 3,
    )
  })
}
function magnitude(values: number[]) {
  if (values.some((v) => !Number.isFinite(v) || Math.abs(v) > 1e12))
    throw Error('Outside figure range. Reduce map values.')
  return Math.max(...values.map(Math.abs))
}
// Orthographic projection of actual transformed meridians and parallels.
function camera(options: Options) {
  const { yaw = 30, pitch = 22 } = options
  if (![yaw, pitch].every((v) => Number.isFinite(v) && Math.abs(v) <= 360))
    throw Error('Use camera angles between -360 and 360 degrees.')
  const { right, up } = frame((yaw * Math.PI) / 180, (pitch * Math.PI) / 180)
  const project = (v: V): Point => [v.dot(right), -v.dot(up)]
  return {
    project,
    at:
      (x: number, y: number, scale: number) =>
      (v: V): Point => {
        const [a, b] = project(v)
        return [x + a * scale, y + b * scale]
      },
  }
}
function mesh(p: Plate, m: number[], project: (v: V) => Point, c: string, dense = false) {
  const draw = (fn: (u: number) => V, strong = false) => {
    const points = seq(49).map((j) => project(action(m, fn((j * Math.PI) / 24))))
    p.line(stroke(points), tint(c, strong ? 0.76 : dense ? 0.4 : 0.24), strong ? 1.25 : 0.58)
  }
  for (const i of seq(9)) {
    const a = (i * Math.PI) / 9
    draw((u) => new V(Math.cos(u) * Math.cos(a), Math.sin(u), Math.cos(u) * Math.sin(a)))
  }
  for (const k of [-0.8, -0.55, -0.3, 0.3, 0.55, 0.8, 0]) {
    const r = Math.sqrt(1 - k * k)
    draw((u) => new V(r * Math.cos(u), k, r * Math.sin(u)), k === 0)
  }
}
function basis(p: Plate, project: (v: V) => Point) {
  const grid = tint(p.muted, 0.14)
  for (let i = -4; i <= 4; i++) {
    const a = i / 4
    for (const pair of [
      [new V(a, 0, -1), new V(a, 0, 1)],
      [new V(-1, 0, a), new V(1, 0, a)],
    ])
      p.line(stroke(pair.map(project)), grid, 0.6)
  }
  for (const i of seq(3)) {
    const unit = new V().setComponent(i, 1.15)
    p.line(stroke([project(unit.clone().negate()), project(unit)]), tint(p.muted, 0.52), 0.8)
    const [x, y] = project(unit.multiplyScalar(1.1))
    p.label(x, y + (i === 0 ? 17 : 4), 'xyz'[i], 12, p.muted, 'italic')
  }
}
export function geometric(
  p: Plate,
  n: NodeResult,
  nodes: NodeResult[],
  options: Options,
  special: string,
  exactZero: boolean,
) {
  if (n.kind !== 'map') throw Error('Geometry needs a linear map or a sum of maps.')
  const probe = options.probe ?? [special === 'memory' ? 1.1 : 1, 0.8, 0.5]
  if (
    !Array.isArray(probe) ||
    probe.length !== 3 ||
    !probe.every((v) => Number.isFinite(v) && Math.abs(v) <= 1000)
  )
    throw Error('Use three finite probe coordinates in [-1000,1000].')
  const point = new V(...probe),
    { terms, total } = measure(nodes, n.name, point)
  if (terms.length > 4) throw Error('Select up to four signed terms for a geometric plate.')
  const cam = camera(options),
    origin = new V(),
    sum = new V()
  const ends = terms.map((t) => sum.add(t.v).clone())
  const matrices = terms.map((t) => t.matrix.map((v) => v * t.sign))
  const max = magnitude(matrices.flat())
  const palette =
    p.a === '191919' ? ['191919', '525252', '363636', '606060'] : [p.a, p.b, '7641AA', '007557']
  const projected = [origin, point, ...ends].map(cam.project)
  const bounds = matrices.map((m) =>
    seq(3).map((i) => cam.project(action(m, new V().setComponent(i, 1)))),
  )
  const span = (i: number) => {
    const r = Math.max(1.5, ...bounds.map((cols) => Math.hypot(...cols.map((v) => v[i]))))
    const vals = projected.map((a) => a[i])
    return [Math.min(-r, ...vals), Math.max(r, ...vals)]
  }
  const [l, r] = span(0),
    [top, bottom] = span(1),
    k = Math.min(432 / (r - l), 360 / (bottom - top))
  const project = cam.at(686 - (k * (l + r)) / 2, 292 - (k * (top + bottom)) / 2, k)
  p.w = 960
  const rule = tint(p.muted, 0.27)
  p.label(222, 78, '01    Signed maps acting on p', 16)
  p.label(686, 78, '02    Head-to-tail sum in three dimensions', 16)
  p.line('M 434 68 L 434 534', rule, 1)
  basis(p, project)
  matrices.forEach((m, i) => mesh(p, m, project, palette[i]))
  const start = project(origin),
    end = project(total)
  const probeXY = project(point)
  p.line(stroke([start, probeXY]), p.muted, 1)
  const jac = ['[A,[B,C]]', '[B,[C,A]]', '[C,[A,B]]']
  const names = terms.map((t, i) =>
    special === 'jacobi' ? jac[i] : (t.sign < 0 ? '-' : '') + t.name,
  )
  const row = 362 / terms.length
  terms.forEach((t, i) => {
    const y = 98 + (i + 0.5) * row,
      c = palette[i]
    if (i) p.line('M 26 ' + (y - row / 2) + ' L 412 ' + (y - row / 2), rule, 0.65)
    disk(p, 41, y, 11, c)
    p.label(41, y + 4, String(i + 1), 12, 'FFFFFF')
    p.label(102, y + 6, names[i], 17, c, 'italic', 94)
    tiles(p, matrices[i], 156, y - 36, 47, 24, max, c)
    p.label(314, y + 4, 'p', 16, p.ink, 'italic')
    arrow(p, [325, y], [345, y], c, 1.7)
    t.v.toArray().forEach((v, j) => p.label(380, y - 20 + 24 * j, fmt(v), 13, c, 'sans', 61))
    const a = i ? project(ends[i - 1]) : start,
      b = project(ends[i])
    arrow(p, a, b, c, 3.6)
  })
  const gap = total.length()
  const residual = p.a === '191919' ? p.ink : 'BD204B'
  if (!exactZero && gap > 1e-10) arrow(p, start, end, residual, 3.3)
  const labels: Point[] = [start, probeXY, [probeXY[0] + 9, probeXY[1] - 6], end]
  terms.forEach((_, i) => {
    const a = i ? project(ends[i - 1]) : start,
      b = project(ends[i])
    if (Math.hypot(b[0] - a[0], b[1] - a[1]) < 4) return
    const angle = Math.atan2(b[1] - a[1], b[0] - a[0])
    const candidates = [1, -1, 1.7, -1.7].map(
      (d) =>
        [
          (a[0] + b[0]) / 2 - 16 * d * Math.sin(angle),
          (a[1] + b[1]) / 2 + 16 * d * Math.cos(angle),
        ] as Point,
    )
    const pos =
      candidates.find((q) => labels.every((v) => Math.hypot(q[0] - v[0], q[1] - v[1]) > 23)) ??
      candidates[0]
    labels.push(pos)
    disk(p, ...pos, 11, 'FFFFFF')
    disk(p, ...pos, 9, palette[i])
    p.label(pos[0], pos[1] + 4, String(i + 1), 11, 'FFFFFF')
  })
  disk(p, ...start, 4, p.ink)
  disk(p, ...probeXY, 5, p.ink)
  disk(p, ...probeXY, 3, 'FFFFFF')
  p.label(probeXY[0] + 9, probeXY[1] - 6, 'p', 15, p.ink, 'italic')
  rect(p, 24, 475, 389, 54, tint(p.a, 0.065))
  p.label(218, 497, 'p = (' + probe.map(fmt).join(', ') + ')', 15, p.ink, 'roman')
  p.label(
    218,
    518,
    exactZero ? 'Exact sum = (0, 0, 0)' : 'Sum = (' + total.toArray().map(fmt).join(', ') + ')',
    14,
    p.ink,
    'roman',
  )
  if (exactZero) {
    p.label(686, 504, n.name + ' = 0   /   exactly zero', 19, p.a, 'roman')
    p.label(686, 525, 'Floating-point residual ' + fmt(gap), 13, p.muted)
  } else
    p.label(
      686,
      517,
      (gap <= 1e-10 ? 'Closed to tolerance' : 'Resultant') +
        '     |' +
        n.name +
        ' p| = ' +
        fmt(gap),
      18,
      gap <= 1e-10 ? p.a : residual,
      'roman',
      430,
    )
  const eq =
    special === 'jacobi' && exactZero
      ? '[A,[B,C]] + [B,[C,A]] + [C,[A,B]] = 0'
      : special === 'memory'
        ? 'AC + BD - AD - BC = (A - B)(C - D)'
        : n.name + ' = ' + names.join(' + ').replaceAll('+ -', '- ')
  p.line('M 24 548 L 936 548', rule, 0.9)
  p.label(480, 581, eq, 23, p.ink, 'italic', 810)
  return {
    title:
      special === 'jacobi'
        ? 'The Jacobi identity'
        : special === 'memory'
          ? 'The price of switching partners'
          : 'Geometric action of ' + n.name,
    caption:
      'Each numbered arrow is a signed map applied to p. Wireframes show images of the unit sphere. The gap is measured in 3D before projection.',
    equation: 581,
    data: {
      probe,
      terms: terms.map((t, i) => ({ name: names[i], matrix: matrices[i], vector: t.v.toArray() })),
      sum: total.toArray(),
      gap,
    },
  }
}
export function dynamics(p: Plate, n: NodeResult, options: Options) {
  if (n.kind !== 'map') throw Error('Dynamics needs a linear map.')
  p.w = 960
  const frames = seq(4).map((i) => iterateMatrix(n.value, 1, i))
  const peak = magnitude(frames.flat())
  const cam = camera(options)
  const radius = Math.max(
    1.45,
    ...frames.map((m) => {
      const cols = seq(3).map((i) => cam.project(action(m, new V().setComponent(i, 1))))
      return Math.max(...[0, 1].map((i) => Math.hypot(...cols.map((v) => v[i]))))
    }),
  )
  const scale = 96 / radius
  const data = frames.map((m, i) => {
    const x = 120 + i * 240,
      project = cam.at(x, 203, scale)
    const volume = determinant([m.slice(0, 3), m.slice(3, 6), m.slice(6)])
    if (i) p.line('M ' + (x - 120) + ' 70 L ' + (x - 120) + ' 464', tint(p.muted, 0.2), 0.75)
    p.label(x, 82, i ? 'Step ' + i : 'Input', 16)
    basis(p, project)
    mesh(p, m, project, p.a, true)
    arrow(p, project(new V()), project(action(m, new V(1, 0, 0))), p.b, 2.5)
    tiles(p, m, x - 85.5, 326, 57, 29, peak)
    p.label(x, 445, 'det = ' + fmt(volume), 17, p.ink, 'roman')
    return { matrix: m, volume }
  })
  p.label(480, 493, 'M = ' + n.name + '     /     v(k + 1) = M v(k)', 21, p.ink, 'italic')
  return {
    title: 'Repeated action of ' + n.name,
    caption:
      'One fixed projection and scale. The arrow tracks the first basis vector. Each matrix shows the cumulative map and its determinant gives signed volume relative to the input.',
    equation: 493,
    data,
  }
}
export function components(p: Plate, n: NodeResult, nodes: NodeResult[]) {
  const rank3 = n.op === 'contract'
  if (n.inner || !['contract', 'compose', 'apply'].includes(n.op))
    throw Error('Select a matrix product, matrix action or rank-three contraction.')
  const [a, b, c] = n.args.map((name) => nodes.find((v) => v.name === name)!.value)
  const cols = n.op === 'compose' ? 3 : 1
  const pieces = seq(3).map((i) =>
    seq(9).map((z) => {
      const j = Math.floor(z / 3),
        k = z % 3
      if (rank3) return a[9 * i + z] * b[j] * c[k]
      if (cols === 1) return a[z] * b[k]
      return a[3 * j + i] * b[3 * i + k]
    }),
  )
  const maps = rank3 ? pieces : cols === 1 ? [pieces[0]] : pieces
  const peak = magnitude([...maps.flat(), ...n.value])
  p.w = 900
  if (cols === 3) {
    const inputMax = magnitude([...a, ...b])
    for (const [i, v] of [a, b].entries()) {
      tiles(p, v, 160 + 380 * i, 107, 66, 33, inputMax)
      p.label(259 + 380 * i, 87, n.args[i], 19, p.ink, 'italic', 200)
    }
    p.label(450, 164, 'x', 22, p.ink, 'italic')
    p.line('M 25 229 L 875 229', tint(p.muted, 0.35), 1)
    for (const [i, m] of [...pieces, n.value].entries()) {
      const x = 114 + i * 224
      p.label(x, 263, i === 3 ? n.name : 'Inner index ' + (i + 1), 16, p.ink, 'sans', 180)
      tiles(p, m, x - 84, 282, 56, 32, peak, i === 3 ? p.b : p.a)
      if (i) p.label(x - 112, 336, i === 3 ? '=' : '+', 25)
    }
  } else {
    for (const [i, m] of maps.entries()) {
      const x = rank3 ? 158 + i * 292 : 450
      p.label(x, 87, rank3 ? 'Output ' + (i + 1) : 'Row contributions', 16)
      tiles(p, rank3 ? a.slice(i * 9, i * 9 + 9) : a, x - 99, 104, 66, 33, magnitude(a))
      p.label(x, 229, rank3 ? 'weighted by x[j] y[k]' : 'weighted by x[k]', 15, p.muted, 'roman')
      tiles(p, m, x - 99, 245, 66, 33, peak, p.b)
      p.label(
        x,
        378,
        rank3 ? 'Sum = ' + fmt(n.value[i]) : 'Row sums = (' + n.value.map(fmt).join(', ') + ')',
        17,
        p.ink,
        'roman',
      )
    }
    p.label(
      450,
      410,
      'x = (' +
        b.map(fmt).join(', ') +
        ')' +
        (rank3 ? '     y = (' + c.map(fmt).join(', ') + ')' : ''),
      15,
    )
  }
  p.label(
    450,
    452,
    rank3
      ? 'v[i] = sum over j,k of T[i,j,k] x[j] y[k]'
      : cols === 1
        ? 'v[i] = sum over k of A[i,k] x[k]'
        : 'C[i,k] = sum over j of A[i,j] B[j,k]',
    21,
    p.ink,
    'italic',
  )
  return {
    title: 'Inside the contraction for ' + n.name,
    caption:
      cols === 3
        ? 'Each lower tile multiplies one column of the left matrix by the matching row of the right. Sum corresponding cells to recover the output. Darker cells have larger magnitude.'
        : 'Original entries above, weighted contributions below. Darker cells have larger magnitude. Read signs from the numbers. Values are rounded after evaluation.',
    equation: 452,
    data: { contributions: maps, output: n.value },
  }
}

export function keyframes(p: Plate, name: string, source: string, tr: Track, options: Options) {
  const point = options.probe ?? [1, 0.8, 0.5]
  if (
    !Array.isArray(point) ||
    point.length !== 3 ||
    !point.every((x) => Number.isFinite(x) && Math.abs(x) <= 1000)
  )
    throw Error('Use three finite probe coordinates in [-1000,1000].')
  const cam = camera(options)
  const frames = tr.keys.map((t) => {
    const graph = runProgram(source, t)
    const n = graph.find((a) => a.name === name)
    if (n?.kind !== 'map') throw Error('Select a linear map to export a keyframe sequence.')
    const { terms, total } = measure(graph, name, new V(...point))
    const end = new V()
    const ends = terms.map((a) => end.add(a.v).clone())
    magnitude(n.value)
    const axes = seq(3).map((i) => cam.project(action(n.value, new V().setComponent(i, 1))))
    const extent = Math.max(
      1.5,
      ...[0, 1].map((i) => Math.hypot(...axes.map((a) => a[i]))),
      ...ends.flatMap((v) => cam.project(v).map(Math.abs)),
    )
    return {
      t,
      extent,
      ends,
      matrix: n.value,
      cancellations: zeroPairs(graph, name, t),
      values: readings(graph, tr.pins),
      length: total.length(),
    }
  })
  const scale = 108 / Math.max(...frames.map((f) => f.extent))
  const columns = frames.length < 5 ? frames.length : Math.ceil(frames.length / 2)
  const rowHeight = 340 + tr.pins.length * 21
  p.w = columns * 312
  const colors = p.a === '191919' ? [p.ink, p.muted] : [p.a, p.b, '7545AE', '007557']
  frames.forEach((f, i) => {
    const left = (i % columns) * 312,
      top = 58 + Math.floor(i / columns) * rowHeight,
      x = left + 156
    if (i % columns)
      p.line(
        'M ' + left + ' ' + top + ' L ' + left + ' ' + (top + rowHeight - 5),
        tint(p.muted, 0.25),
        0.8,
      )
    p.label(x, top + 25, 't = ' + f.t, 19, p.ink, 'italic', 280)
    const project = cam.at(x, top + 153, scale)
    basis(p, project)
    mesh(p, f.matrix, project, p.a, true)
    let prev = project(new V())
    f.ends.forEach((v, j) => {
      arrow(p, prev, project(v), colors[j % colors.length], 2.8)
      prev = project(v)
    })
    disk(p, ...project(new V()), 3, p.ink)
    p.label(
      x,
      top + 292,
      f.cancellations ? name + ' = 0 exactly at this t' : '|' + name + ' p| = ' + fmt(f.length),
      16,
      p.a,
      'roman',
      278,
    )
    f.values.forEach((v, j) =>
      p.label(
        x,
        top + 320 + j * 21,
        (f.cancellations && tr.pins[j] === name + '.Norm' ? 'Norm roundoff' : tr.pins[j]) +
          '   ' +
          (v === undefined
            ? 'unavailable'
            : typeof v === 'number'
              ? fmt(v)
              : v.replaceAll('±', '+/-')),
        14,
        p.ink,
        'sans',
        280,
      ),
    )
  })
  const equation = 70 + Math.ceil(frames.length / columns) * rowHeight
  p.label(p.w / 2, equation, 'p = (' + point.map(fmt).join(', ') + ')', 17, p.ink, 'roman')
  return {
    title:
      source === experiments.deform.source && name === 'J'
        ? 'Deforming the Jacobi identity'
        : 'Parameter sweep of ' + name,
    equation,
    caption:
      'One camera and scale across all frames. The wireframe shows the image of the unit sphere under the total map. Arrows add the signed contributions at p.',
    data: frames,
  }
}
