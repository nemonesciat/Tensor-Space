import {
  basis,
  evaluateShape,
  surfaceSample,
  validateShape,
} from '../tensorscript/fields/sculpt.ts'
import { geometry } from '../tensorscript/fields/geometry.ts'
import { geometrySheet } from '../schematic/typed.ts'
import type { UV } from '../tensorscript/fields/paths.ts'
export const styles = ['Gaussian K', 'Mean H', 'Height', 'Area stretch']
export const presets = ['Dome', 'Saddle', 'Twin peaks', 'Flat']
export function net(id: number) {
  const sq = [1, 0, -1 / 3, 0, 1]
  return Array.from({ length: 25 }, (_, i) => {
    const x = i % 5,
      y = Math.floor(i / 5)
    return id === 0
      ? 0.48
      : id === 1
        ? 1.75 * (sq[x] - sq[y])
        : id === 2
          ? [2.5, 1, -2, 1, 2.5][x]
          : 0
  })
}
export const home = { yaw: -0.58, tilt: 0.58, zoom: 1 }
export function newSculpt() {
  return {
    ...home,
    h: net(0),
    uv: [0, 0] as UV,
    style: 0,
    grid: true,
    axes: true,
    radius: 0.45,
    contrast: 5,
  }
}
export type Sculpt = ReturnType<typeof newSculpt>
export function validateSculpt(s: Sculpt) {
  validateShape(s.h)
  const valid = (x: number, a: number, b: number) => Number.isFinite(x) && x >= a && x <= b
  if (
    !Array.isArray(s.uv) ||
    s.uv.length !== 2 ||
    s.uv.some((x) => !valid(x, -1, 1)) ||
    !valid(s.zoom, 0.35, 3) ||
    !valid(s.tilt, -1.57, 1.57) ||
    !valid(s.yaw, -1e6, 1e6) ||
    !valid(s.radius, 0.15, 1) ||
    !valid(s.contrast, 0.25, 40) ||
    ![0, 1, 2, 3].includes(s.style) ||
    typeof s.grid !== 'boolean' ||
    typeof s.axes !== 'boolean'
  )
    throw Error('Invalid surface view or brush.')
}
// A smooth edit to nearby Bernstein coefficients, evaluated from the drag start.
export function pull(h: number[], [u, v]: UV, radius: number, amount: number) {
  const weights = h.map((_, i) =>
    Math.exp(
      (-0.5 * ((((i % 5) - 2) / 2 - u) ** 2 + ((Math.floor(i / 5) - 2) / 2 - v) ** 2)) /
        radius ** 2,
    ),
  )
  const gain = Math.max(0.12, surfaceSample(weights, [u, v]).z)
  return h.map((x, i) => Math.min(3, Math.max(-3, x + (amount * weights[i]) / gain)))
}
export function inspectSurface(s: Sculpt) {
  validateSculpt(s)
  const source = [
    'frame A(u,v) +',
    'g = sculpt(A; ' + s.uv + '; ' + s.h + ')',
    'z = height(g)',
    'B = secondForm(g)',
    'S = shapeOperator(g)',
    'H = meanCurvature(g)',
    'K = gaussian(g)',
    'C = connection(g)',
    'R = riemann(C)',
  ].join('\n')
  const nodes = new Map(geometry(source).nodes.map((x) => [x.name, x]))
  const local = surfaceSample(s.h, s.uv)
  const schematic = ['g', 'B', 'S']
    .map((n) => geometrySheet(nodes.get(n)!).replace('Sample =', n + ' ='))
    .join('\n')
  return { source, local, schematic, K: nodes.get('K')!.data[0] }
}
export function mesh(h: number[], n: number) {
  const axis = Array.from({ length: n + 1 }, (_, i) => basis((i * 2) / n - 1))
  return axis.flatMap((v, j) =>
    axis.map((u, i) => {
      const { z, p, q, K, H, w } = evaluateShape(h, u, v)
      return { u: (i * 2) / n - 1, v: (j * 2) / n - 1, z, p, q, K, H, w }
    }),
  )
}
export function sampleCSV(s: Sculpt) {
  return [
    'u,v,z,Gaussian_K,mean_H,area_scale',
    ...mesh(s.h, 48).map((m) => [m.u, m.v, m.z, m.K, m.H, m.w].join(',')),
  ].join('\n')
}
export function surfaceOBJ(s: Sculpt) {
  const n = 64,
    m = mesh(s.h, n),
    rows = m.map((t) => 'v ' + [t.u, t.v, t.z].join(' '))
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const a = 1 + j * (n + 1) + i,
        b = a + n + 1
      rows.push('f ' + [a, a + 1, b + 1].join(' '), 'f ' + [a, b + 1, b].join(' '))
    }
  return rows.join('\n')
}
