import { compile, type Module, type Point } from '../algebra/model.ts'
import { maps, compose, determinant } from '../algebra/spaces.ts'
import type { Tensor } from '../algebra/math.ts'

export type Field = (p: Point) => Point
export function networkField(nodes: Tensor[], id: string) {
  const list = maps(nodes, id)
  if (!list.length) throw Error('Select an open chain containing real 3 × 3 maps in Network.')
  const stages = Array.from({ length: list.length + 1 }, (_, i) => {
    const prefix = list.slice(0, i)
    const matrix = compose(prefix)
    if (!matrix.flat().every(Number.isFinite)) throw Error('The map product is too large.')
    return {
      tensor: matrix.flat().map(String),
      path: prefix.map((t) => t.id).join(' → ') || 'Input',
    }
  })
  return { ...stages.at(-1)!, stages }
}

// Only spatial fields extend canonically. Discard unused chart variables, but
// never silently supply arbitrary u,v or record values to a dependent entry.
export function ambientField(m: Module): Field {
  const defs = new Map<string, string>()
  for (const line of m.vars.split(/[;\n]/).filter((s) => s.trim())) {
    const [key, value] = line.split('=').map((s) => s.trim())
    defs.set(key, value)
  }
  const needed = new Set<string>()
  function visit(source: string) {
    for (const name of source.match(/[A-Za-z]\w*/g) ?? []) {
      if (name === 'u' || name === 'v' || (name.startsWith('col_') && !defs.has(name)))
        throw Error(
          'The field depends on ' +
            name +
            '. Use x, y, z and t for ambient space, or return to Surface.',
        )
      if (defs.has(name) && !needed.has(name)) {
        needed.add(name)
        visit(defs.get(name)!)
      }
    }
  }
  m.tensor.forEach(visit)
  const vars = [...defs]
    .filter(([k]) => needed.has(k))
    .map(([k, v]) => k + '=' + v)
    .join('\n')
  const fn = compile({ ...m, vars, density: '1', surface: ['0', '0', '0'] })
  return (p) => fn(0, 0, p).q
}
export function interpolate(field: Field, s: number): Field {
  return (p) => {
    if (s === 0) return [...p] as Point
    const q = field(p)
    return p.map((x, i) => (1 - s) * x + s * q[i]) as Point
  }
}
export function localProbe(f: Field, p: Point) {
  const h = 1e-4
  const columns = p.map((_, i) => {
    const left = [...p] as Point,
      right = [...p] as Point
    left[i] -= h
    right[i] += h
    const a = f(left),
      b = f(right)
    return b.map((v, j) => (v - a[j]) / (2 * h))
  })
  return {
    position: f(p),
    lengths: columns.map((c) => Math.hypot(...c)),
    signedVolume: determinant(columns),
  }
}

// Grid lines carry their original axis colour through the deformation.
// A separate set of circular gates gives perspective cues along the z axis.
export function lattice() {
  const points: Point[] = [],
    indices: number[] = [],
    kinds: number[] = []
  function line(kind: number, n: number, at: (t: number) => Point) {
    for (let i = 0; i <= n; i++) {
      if (i) indices.push(points.length - 1, points.length)
      points.push(at(i / n))
      kinds.push(kind)
    }
  }
  for (let a = -3; a <= 3; a++)
    for (let b = -3; b <= 3; b++) {
      line(0, 36, (t) => [6 * t - 3, a, b])
      line(1, 36, (t) => [a, 6 * t - 3, b])
      line(2, 36, (t) => [a, b, 6 * t - 3])
    }
  for (let z = -3; z <= 3; z++) {
    line(3, 72, (t) => [1.24 * Math.cos(2 * Math.PI * t), 1.24 * Math.sin(2 * Math.PI * t), z])
    line(3, 2, (t) => [0, 1.24 + t * 0.26, z])
  }
  return { points, indices, kinds }
}
