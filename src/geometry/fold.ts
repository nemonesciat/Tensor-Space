import { Vector3 as V } from 'three'
import type { UV } from '../tensorscript/fields/paths.ts'
import { paintScale } from '../tensorscript/fields/atlas.ts'
import { surfaceSample } from '../tensorscript/fields/sculpt.ts'
import { names, type Atlas } from './atlas.ts'

type Face = { o: V; u: V; v: V }
function edge(f: Face, e: string) {
  const east = e === 'E' || e === 'W'
  const n = (east ? f.u : f.v).clone().multiplyScalar(e === 'W' || e === 'S' ? -1 : 1)
  return { n, t: east ? f.v : f.u, mid: f.o.clone().add(n) }
}
// Develop a spanning forest and fold each child around the common edge.
// Non-tree identifications stay explicit, including orientation reversals.
export function fold(a: Atlas, angle: number, flat: boolean) {
  const faces = new Map<number, Face>(),
    tree = new Set<number>()
  let component = 0
  for (const root of a.tiles.keys()) {
    if (faces.has(root)) continue
    faces.set(root, { o: new V(component++ * 4, 0, 0), u: new V(1, 0, 0), v: new V(0, 1, 0) })
    for (const [i, f] of faces)
      a.joins.forEach((j, k) => {
        const [src, dst] = j.a[0] === names[i] ? [j.a, j.b] : [j.b, j.a]
        const next = names.indexOf(dst[0])
        if (src[0] !== names[i] || faces.has(next)) return
        const { mid, n, t } = edge(f, src[1])
        const dir = n.applyAxisAngle(t, angle * (k % 2 ? 1 : -1))
        const ax = dir.clone().multiplyScalar(dst[1] === 'W' || dst[1] === 'S' ? 1 : -1)
        const tangent = t.clone().multiplyScalar(j.sign)
        const east = dst[1] === 'E' || dst[1] === 'W'
        faces.set(next, { o: mid.add(dir), u: east ? ax : tangent, v: east ? tangent : ax })
        tree.add(k)
      })
  }
  const loop =
    a.tiles.length === 1 &&
    a.joins.length === 1 &&
    [a.joins[0].a, a.joins[0].b].sort().join() === 'AE,AW'
  function point(i: number, uv: UV) {
    const [u, v] = uv,
      f = faces.get(i)!,
      shape = a.shapes?.[names[i]]
    const m = !flat && shape ? surfaceSample(shape, uv) : undefined
    const h = flat ? 0 : m ? m.z : Math.log(paintScale(uv, a.tiles[i]))
    if (loop) {
      const theta = Math.PI * (u + 1),
        w = a.joins[0].sign < 0 ? theta / 2 : 0
      const r = 2.1 + 0.78 * v * Math.cos(w) - h * Math.sin(w)
      return new V(
        r * Math.cos(theta),
        r * Math.sin(theta),
        0.78 * v * Math.sin(w) + h * Math.cos(w),
      )
    }
    return f.o
      .clone()
      .addScaledVector(f.u, u)
      .addScaledVector(f.v, v)
      .addScaledVector(new V().crossVectors(f.u, f.v), h)
  }
  function tangent(i: number, p: UV) {
    function diff(k: number) {
      const x: UV = [...p],
        y: UV = [...p]
      x[k] = Math.min(1, x[k] + 0.0001)
      y[k] = Math.max(-1, y[k] - 0.0001)
      return point(i, x).sub(point(i, y)).normalize()
    }
    const u = diff(0),
      v = diff(1)
    v.addScaledVector(u, -u.dot(v)).normalize()
    return { u, v }
  }
  return { point, tangent, tree, loop }
}
