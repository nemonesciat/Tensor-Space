import { Vector3 as V } from 'three'

export const defaultWalk = {
  format: 'tensor-space.walk/1',
  surface: 'sphere',
  radius: 1,
  b: 90,
  c: 90,
  opening: 90,
  reverse: false,
  progress: 0,
}
export type Walk = typeof defaultWalk
export function readWalk(raw: unknown): Walk {
  const a = raw as Walk
  const between = (n: number, min: number, max: number) =>
    Number.isFinite(n) && n >= min && n <= max
  if (
    !a ||
    a.format !== defaultWalk.format ||
    !['sphere', 'plane'].includes(a.surface) ||
    !between(a.radius, 0.5, 5) ||
    !between(a.opening, 30, 105) ||
    !between(a.b, 35, 90) ||
    !between(a.c, 35, 90) ||
    typeof a.reverse !== 'boolean' ||
    !between(a.progress, 0, 1)
  )
    throw Error('Expected a valid Tensor Space walk with three distinct flags.')
  return Object.fromEntries(Object.keys(defaultWalk).map((k) => [k, a[k as keyof Walk]])) as Walk
}
const rad = Math.PI / 180
const up = new V(0, 0, 1),
  east = new V(1, 0, 0)
function axis(a: V, b: V) {
  return new V().crossVectors(a, b).normalize()
}
function signed(u: V, v: V, n: V) {
  return Math.atan2(new V().crossVectors(u, v).dot(n), u.dot(v))
}
// Positions use radius-one units. Length and area are rescaled only at the boundary.
export function journey(input: Walk) {
  const w = readWalk(input),
    sphere = w.surface === 'sphere'
  function flag(r: number, theta: number) {
    const d = sphere ? Math.sin(r * rad) : r * rad
    return new V(
      d * Math.cos(theta * rad),
      d * Math.sin(theta * rad),
      sphere ? Math.cos(r * rad) : 0,
    )
  }
  const flags = [flag(0, 0), flag(w.b, 0), flag(w.c, w.opening)]
  const order = w.reverse ? [0, 2, 1, 0] : [0, 1, 2, 0]
  const normal = (p: V) => (sphere ? p : up)
  const distance = (a: V, b: V) => (sphere ? a.angleTo(b) : a.distanceTo(b))
  const tangent = (a: V, b: V) => b.clone().sub(a).projectOnPlane(normal(a)).normalize()
  const angles = flags.map((p, i) =>
    tangent(p, flags[(i + 1) % 3]).angleTo(tangent(p, flags[(i + 2) % 3])),
  )
  const [a, b, c] = flags
  const solid = sphere
    ? 2 * Math.atan2(a.dot(new V().crossVectors(b, c)), 1 + a.dot(b) + b.dot(c) + c.dot(a))
    : 0
  const area = w.radius ** 2 * (sphere ? solid : new V().crossVectors(b, c).length() / 2)
  const curvature = sphere ? 1 / w.radius ** 2 : 0
  const sign = w.reverse ? -1 : 1
  let length = 0,
    arrow = east.clone()
  const legs = order.slice(0, 3).map((id, i) => {
    const from = flags[id],
      to = flags[order[i + 1]],
      n = axis(from, to),
      angle = distance(from, to)
    const start = length,
      initial = arrow.clone()
    length += angle
    // Along a great circle, rotation about its fixed normal transports every tangent vector.
    function at(t: number) {
      const point = sphere ? from.clone().applyAxisAngle(n, angle * t) : from.clone().lerp(to, t)
      const vector = sphere ? initial.clone().applyAxisAngle(n, angle * t) : initial.clone()
      return { point, vector }
    }
    arrow = at(1).vector
    return { name: 'ABC'[id] + ' → ' + 'ABC'[order[i + 1]], start, end: length, at }
  })
  const stops = [0, ...legs.map((l) => l.end / length)]
  const legIndex = w.progress >= stops[2] ? 2 : w.progress >= stops[1] ? 1 : 0
  const leg = legs[legIndex]
  const { point, vector } = leg.at(
    Math.max(0, Math.min(1, (w.progress * length - leg.start) / (leg.end - leg.start))),
  )
  // Independent reference frame from A to the probe along the shortest geodesic.
  const direct =
    sphere && point.distanceTo(a) > 1e-10
      ? east.clone().applyAxisAngle(axis(a, point), a.angleTo(point))
      : east.clone()
  const side = new V().crossVectors(normal(point), direct)
  function local(target: V) {
    const offset = target.clone().sub(point)
    const d = sphere
      ? Math.atan2(new V().crossVectors(point, target).length(), point.dot(target))
      : offset.length()
    return new V(offset.dot(direct), offset.dot(side), 0).normalize().multiplyScalar(d)
  }
  return {
    flags,
    legs,
    stops,
    angles,
    area,
    curvature,
    perimeter: length * w.radius,
    legIndex,
    point,
    vector,
    direct,
    local,
    bearing: signed(direct, vector, normal(point)),
    rotation: signed(east, arrow, up),
    excess: angles.reduce((x, y) => x + y) - Math.PI,
    predicted: sign * curvature * area,
  }
}
