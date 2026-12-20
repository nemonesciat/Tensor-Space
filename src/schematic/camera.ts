import type { Vector3 } from 'three'
import { apply, product, transpose } from '../algebra/spaces.ts'
import { frame, type measure } from './probe.ts'
import type { NodeResult } from './schematic.ts'

export type CameraState = {
  yaw: number
  pitch: number
  zoom: number
  lockedSize: number
  chain: boolean
  mode: number
  probe: number[]
}

export function aimAlong(v: Vector3) {
  if (!(v.length() >= 1e-10)) throw Error('No stable direction below 10⁻¹⁰.')
  return { yaw: Math.atan2(v.x, v.z), pitch: Math.atan2(v.y, Math.hypot(v.x, v.z)) }
}

const schema = 'tensor-space/projection-1'
// Import only the numerical view. The source in a snapshot is never executed.
export function readCamera(text: string): CameraState {
  const { format, camera: c } = JSON.parse(text) ?? {}
  if (
    format !== schema ||
    !c ||
    ![c.yaw, c.pitch, c.zoom, c.lockedSize].every(Number.isFinite) ||
    Math.abs(c.pitch) > Math.PI / 2 ||
    c.zoom < 1e-12 ||
    c.zoom > 1000 ||
    (c.lockedSize !== 0 && c.lockedSize < 1.35) ||
    typeof c.chain !== 'boolean' ||
    ![0, 1, 2].includes(c.mode) ||
    !Array.isArray(c.probe) ||
    c.probe.length !== 3 ||
    !c.probe.every((x: number) => Number.isFinite(x) && Math.abs(x) <= 2)
  )
    throw Error('Choose a Tensor Space projection JSON file.')
  return c
}

export function captureProjection(
  camera: CameraState,
  viewport: { width: number; height: number; scale: number },
  chosen: NodeResult,
  t: number,
  info: ReturnType<typeof measure>,
) {
  const { right, up, front } = frame(camera.yaw, camera.pitch)
  const Q = [right.toArray(), up.toArray()]
  const f = front.toArray()
  const P = product(transpose(Q), Q)
  const H = product(transpose([f]), [f])
  const split = (v: Vector3) => ({
    world: v.toArray(),
    plane: apply(Q, v.toArray()),
    depth: v.dot(front),
    visible: apply(P, v.toArray()),
    hidden: apply(H, v.toArray()),
  })
  const sum = split(info.total)
  const { width, height, scale } = viewport
  const terms = info.terms.map(({ name, sign, v }) => ({ name, sign, ...split(v) }))
  const map = chosen.kind === 'map' ? [0, 3, 6].map((i) => chosen.value.slice(i, i + 3)) : undefined
  const source = [
    'camera = matrix(' + Q.flat().concat(0, 0, 0).join(',') + ')',
    'back = transpose(camera)',
    'visible = compose(back,camera)',
    'axis = vector(' + f.join(',') + ')',
    'dualAxis = covector(' + f.join(',') + ')',
    'hidden = outer(axis,dualAxis)',
    ...(map
      ? [
          'selected = matrix(' + map.flat().join(',') + ')',
          'visibleMap = compose(visible,selected)',
          'hiddenMap = compose(hidden,selected)',
          'screenMap = compose(camera,selected)',
          'probe = vector(' + camera.probe.join(',') + ')',
          'result = apply(selected,probe)',
        ]
      : ['result = vector(' + sum.world.join(',') + ')']),
    'inPlane = apply(visible,result)',
    'inDepth = apply(hidden,result)',
    'screen = apply(camera,result)',
  ].join('\n')
  const tex = (m: number[][]) =>
    '\\begin{bmatrix}' +
    m
      .map((row) =>
        row
          .map((x) => String(+x.toPrecision(6)).replace(/e([+-]?\d+)/, '\\times 10^{$1}'))
          .join('&'),
      )
      .join('\\\\') +
    '\\end{bmatrix}'
  const latex = [
    'Q \\approx ' + tex(Q) + ',\\quad f \\approx ' + tex(transpose([f])),
    'P=Q^{\\mathsf T}Q=I-ff^{\\mathsf T},\\quad H=ff^{\\mathsf T}',
    ...(map
      ? [
          'M\\approx ' + tex(map) + ',\\quad M=PM+HM',
          'p\\approx ' + tex(transpose([camera.probe])) + ',\\quad r=Mp',
        ]
      : []),
    'r\\approx ' +
      tex(transpose([sum.world])) +
      ',\\quad Qr\\approx ' +
      tex(transpose([sum.plane])),
  ]
    .map((line) => '\\[ ' + line + ' \\]')
    .join('\n')
  return {
    format: schema,
    camera,
    node: chosen.name,
    t,
    Q,
    f,
    P,
    H,
    viewport: {
      ...viewport,
      units: 'CSS pixels',
      origin: [width * 0.5, height * 0.47],
      formula: 'pixel(v) = origin + scale * diag(1,-1) * Q * v',
    },
    terms,
    sum,
    worldGap: info.total.length(),
    planeGap: Math.hypot(...sum.plane),
    maps: map && {
      world: map,
      visible: product(P, map),
      hidden: product(H, map),
      plane: product(Q, map),
    },
    source,
    latex,
  }
}

// Keep the frame fixed while the selected map varies with the project parameter.
// Each projected output lives on one line. The first two lines span the screen.
export function splitMap(
  source: string,
  name: string,
  Q: number[][],
  f: number[],
  degrees: number,
) {
  const axes = twistedAxes(Q, f, degrees)
  const used = new Set(source.match(/\w+/g))
  let id = 1
  const suffixes = ['U', 'V', 'Depth', 'AlongU', 'AlongV', 'Hidden', 'Visible', 'Rebuilt']
  while (suffixes.some((key) => used.has('view' + id + key))) id++
  const [u, v, d, a, b, hidden, visible, rebuilt] = suffixes.map((key) => 'view' + id + key)
  const lines = [u, v, d].map((key, i) => {
    const axis = axes[i]
    const matrix = axis.flatMap((x) => axis.map((y) => x * y))
    return key + ' = matrix(' + matrix.join(',') + ')'
  })
  lines.push(
    a + ' = compose(' + u + ',' + name + ')',
    b + ' = compose(' + v + ',' + name + ')',
    hidden + ' = compose(' + d + ',' + name + ')',
    visible + ' = plus(' + a + ',' + b + ')',
    rebuilt + ' = plus(' + visible + ',' + hidden + ')',
  )
  return { source: source + '\n' + lines.join('\n'), visible, hidden, rebuilt, a, b }
}

export function twistedAxes(Q: number[][], f: number[], degrees: number) {
  const angle = (degrees * Math.PI) / 180
  const c = Math.cos(angle),
    s = Math.sin(angle)
  return [Q[0].map((x, i) => c * x + s * Q[1][i]), Q[0].map((x, i) => -s * x + c * Q[1][i]), f]
}
