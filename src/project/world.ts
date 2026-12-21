import { check, text } from './archive.ts'
import {
  worldResults,
  worldSample,
  type WorldTensor,
  type WorldInputs,
} from '../tensorscript/fields/world.ts'

export const colors = ['#5fe5ca', '#b19aff', '#ffb76e', '#78caff', '#ff8caa', '#c1ed80']
import { validId } from '../schematic/identity.ts'
export type Instance = {
  objectId?: string
  id: number
  tensor: WorldTensor
  position: number[]
  rotation: number[]
  scale: number
  color: number
  live?: boolean
  hidden: boolean
}
export type Camera = { yaw: number; pitch: number; center: number[]; span: number }
export type World = {
  open: boolean
  items: Instance[]
  next: number
  selected: number
  input: number[]
  camera: Camera
}
export function freshWorld(): World {
  return {
    open: false,
    items: [],
    next: 1,
    selected: 0,
    input: [0, 1, 0],
    camera: { yaw: -0.38, pitch: 0.26, center: [0, 0, 0], span: 9 },
  }
}
export function inputs(w: World): WorldInputs {
  return {
    format: 'tensorscript/world/1',
    input: w.input.slice(),
    objects: w.items.map(({ tensor: t }) => ({
      name: t.name,
      frame: t.frame,
      kind: t.kind,
      values: t.values.slice(),
      bindAxis: t.bindAxis,
    })),
  }
}
export function validateWorld(w: World) {
  const scalar = (x: number, max: number) => Number.isFinite(x) && Math.abs(x) <= max
  const triple = (p: number[], max: number) =>
    Array.isArray(p) && p.length === 3 && p.every((x) => scalar(x, max))
  check(
    typeof w.open === 'boolean' &&
      Array.isArray(w.items) &&
      w.items.length <= 24 &&
      Number.isSafeInteger(w.next) &&
      w.next > 0 &&
      w.next < 1e12,
  )
  const ids = new Set()
  for (const a of w.items) {
    check(Number.isSafeInteger(a.id) && a.id > 0 && a.id < w.next && !ids.has(a.id))
    ids.add(a.id)
    check(
      triple(a.position, 1e6) &&
        triple(a.rotation, 360) &&
        a.scale >= 0.05 &&
        scalar(a.scale, 20) &&
        (a.objectId === undefined || validId(a.objectId)) &&
        (a.live === undefined || typeof a.live === 'boolean') &&
        typeof a.hidden === 'boolean' &&
        Number.isInteger(a.color) &&
        colors[a.color],
    )
    text(a.tensor.name, 256)
    check(
      Array.isArray(a.tensor.values) && a.tensor.values.every((v) => scalar(v, 1e6)),
      'World supports components up to 10⁶.',
    )
  }
  const c = w.camera
  check(
    (ids.size ? ids.has(w.selected) : w.selected === 0) &&
      triple(w.input, 100) &&
      triple(c.center, 1e8) &&
      scalar(c.yaw, Math.PI * 2) &&
      scalar(c.pitch, Math.PI / 2) &&
      scalar(c.span, 1e10) &&
      c.span >= 0.01,
  )
  worldResults(inputs(w))
  return w
}
export function addInstance(w: World, t: WorldTensor, position?: number[]) {
  check(w.items.length < 24, 'The scene holds 24 objects. Remove one to add another.')
  worldSample(t, w.input)
  check(
    t.values.every((x) => Math.abs(x) <= 1e6),
    'World supports components up to 10⁶.',
  )
  const i = w.items.length
  let x = 0
  while (
    !position &&
    w.items.some((a) => Math.hypot(a.position[0] - x, a.position[1], a.position[2]) < 0.1)
  )
    x += 3
  const item: Instance = {
    id: w.next,
    tensor: { ...t, values: t.values.slice() },
    position: position?.slice() ?? [x, 0, 0],
    rotation: [0, 0, 0],
    scale: 1,
    color: i % colors.length,
    hidden: false,
  }
  w.items.push(item)
  w.selected = w.next++
  return item
}
const rad = Math.PI / 180
export function rotate(p: number[], angles: number[]) {
  let [x, y, z] = p
  const turn = (a: number, b: number, d: number) => [
    a * Math.cos(d * rad) - b * Math.sin(d * rad),
    a * Math.sin(d * rad) + b * Math.cos(d * rad),
  ]
  ;[y, z] = turn(y, z, angles[0])
  ;[z, x] = turn(z, x, angles[1])
  ;[x, y] = turn(x, y, angles[2])
  return [x, y, z]
}
export function cameraBasis(c: Camera) {
  const a = Math.cos(c.yaw),
    b = Math.sin(c.yaw),
    p = Math.cos(c.pitch),
    q = Math.sin(c.pitch)
  return [
    [a, 0, b],
    [q * b, p, -q * a],
    [-p * b, q, p * a],
  ]
}
// Bound the projected ellipsoid by its support along each screen axis.
// Include the probe arrow, which may extend beyond the unit sphere.
export function fit(w: World, only?: Instance, aspect = 1) {
  const items = only ? [only] : w.items.filter((o) => !o.hidden)
  if (!items.length) {
    w.camera = freshWorld().camera
    return
  }
  const basis = cameraBasis(w.camera)
  const lo = [Infinity, Infinity, Infinity],
    hi = lo.map((x) => -x)
  for (const o of items) {
    const { matrix: m, output } = worldSample(o.tensor, w.input)
    const columns = m ? [0, 1, 2].map((i) => rotate([m[i], m[i + 3], m[i + 6]], o.rotation)) : []
    const arrow = rotate(output, o.rotation)
    basis.forEach((axis, i) => {
      const dot = (v: number[]) => axis[0] * v[0] + axis[1] * v[1] + axis[2] * v[2]
      const center = dot(o.position),
        r = Math.max(0.16, o.scale * Math.hypot(...columns.map(dot))),
        tip = center + o.scale * dot(arrow)
      lo[i] = Math.min(lo[i], center - r, tip)
      hi[i] = Math.max(hi[i], center + r, tip)
    })
  }
  const mid = lo.map((x, i) => (x + hi[i]) / 2)
  // Keep the camera anchored in the scene, even for large probe values.
  w.camera.center = [0, 1, 2].map((i) =>
    Math.max(
      -1e8,
      Math.min(
        1e8,
        basis.reduce((v, b, j) => v + mid[j] * b[i], 0),
      ),
    ),
  )
  const span = basis.map((axis, i) => {
    const origin = axis.reduce((v, x, k) => v + w.camera.center[k] * x, 0)
    return 2 * Math.max(hi[i] - origin, origin - lo[i])
  })
  w.camera.span = Math.max(
    (1.35 * span[0]) / Math.max(1, aspect),
    1.56 * span[1] * Math.min(1, aspect),
    0.5,
  )
}
