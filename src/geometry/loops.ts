import { geometry } from '../tensorscript/fields/geometry.ts'
import { loopTransport, product2 } from '../tensorscript/fields/holonomy.ts'
import { reframe } from '../tensorscript/fields/charts.ts'
import { geometrySheet } from '../schematic/typed.ts'
export const tau = 2 * Math.PI
export const models = ['Möbius band', 'Cylinder', 'Sphere', 'Torus']
export function initialLoop() {
  return {
    model: 0,
    latitude: 30,
    steps: 128,
    x: [0, 1],
    T: [1, 0.5, 0.25, 2],
    phase: 0,
    yaw: 0.48,
    tilt: 0.72,
    zoom: 1,
  }
}
export type Loop = ReturnType<typeof initialLoop>
export function loopSource(s: Loop) {
  if (
    ![0, 1, 2, 3].includes(s.model) ||
    ![64, 128, 256, 512].includes(s.steps) ||
    ![s.latitude, s.phase, s.yaw, s.tilt, s.zoom].every(Number.isFinite) ||
    Math.abs(s.latitude) > 70 ||
    Math.abs(s.tilt) > 1.55 ||
    s.zoom < 0.3 ||
    s.zoom > 4 ||
    s.phase < 0 ||
    s.phase > 2 ||
    [s.x, s.T].some(
      (v, i) =>
        !Array.isArray(v) ||
        v.length !== (i ? 4 : 2) ||
        v.some((t) => !Number.isFinite(t) || Math.abs(t) > 20),
    )
  )
    throw Error('Check the loop settings and use finite components between −20 and 20.')
  const metric = [
    '(1+v*cos(u/2))^2+v^2/4,0,0,1',
    '1,0,0,1',
    'cos(v)^2,0,0,1',
    '(1+0.4*cos(v))^2,0,0,0.16',
  ][s.model]
  const v = s.model < 2 ? 0 : (s.latitude * Math.PI) / 180
  const args = tau + ',' + (s.model === 0 ? -1 : 1) + ',' + s.steps
  return [
    '# ' + models[s.model],
    'frame Band(u,v) +',
    'g = metric(Band; 0,' + v + '; ' + metric + ')',
    'x = tensor(Band; 1; ' + s.x + ')',
    'T = tensor(Band Band*; 1; ' + s.T + ')',
    'P = transport(g; ' + tau + ',' + s.steps + ')',
    'H = holonomy(g; ' + args + ',1)',
    'Htwo = holonomy(g; ' + args + ',2)',
    'once = reframe(x,H)',
    'twice = reframe(x,Htwo)',
    'after = reframe(T,H)',
    'back = reframe(T,Htwo)',
    'orientation = det(H)',
  ].join('\n')
}
export function studyLoop(s: Loop) {
  const source = loopSource(s),
    nodes = new Map(geometry(source).nodes.map((n) => [n.name, n]))
  const get = (name: string) => nodes.get(name)!
  const field = get('g').field!,
    result = loopTransport(field, tau, s.model === 0 ? -1 : 1, s.steps)
  const sheet = (n: string) => geometrySheet(get(n)).replace('Sample =', n + ' =')
  const schematic = [
    sheet('T'),
    sheet('H'),
    'after = reframe(T,H)',
    'back = reframe(after,H)',
  ].join('\n')
  return { source, schematic, ...result, get }
}
export type LoopStudy = ReturnType<typeof studyLoop>
export function moving(s: Loop, study: LoopStudy) {
  const i = Math.round(s.phase * s.steps),
    lap = Math.floor(i / s.steps),
    step = i % s.steps
  const H = study.once,
    returnMap = lap === 0 ? [1, 0, 0, 1] : lap === 1 ? H : product2(H, H)
  const data = product2(study.path[step], returnMap),
    map = { ...study.transport, data }
  const v = reframe(study.get('x'), map).data,
    T = reframe(study.get('T'), map).data
  return { v, T, data, lap, angle: (step * tau) / s.steps }
}
export function surface(model: number, u: number, v: number) {
  const c = Math.cos(u),
    s = Math.sin(u),
    b = Math.cos(v),
    d = Math.sin(v),
    a = Math.cos(u / 2),
    h = Math.sin(u / 2)
  const r = [1 + v * a, 1, b, 1 + 0.4 * b][model],
    z = [v * h, v, d, 0.4 * d][model]
  const dr = [a, 0, -d, -0.4 * d][model],
    dz = [h, 1, b, 0.4 * b][model]
  // u tangent used only on the central path of the band.
  return { p: [r * c, r * s, z], du: [-r * s, r * c, 0], dv: [dr * c, dr * s, dz] }
}
