import { Vector3 as V, Box3 } from 'three'
import { fold } from '../geometry/fold.ts'
import { lerp, type Animation } from '../geometry/living.ts'
import { names } from '../geometry/atlas.ts'
import { paintScale, edges } from '../tensorscript/fields/atlas.ts'
import { surfaceSample } from '../tensorscript/fields/sculpt.ts'
import type { UV } from '../tensorscript/fields/paths.ts'

const teal = '#6df6dc',
  gold = '#ffd273',
  white = '#edf9ff',
  violet = '#cfabff'
type C = CanvasRenderingContext2D
export function line(c: C, pts: UV[], color: string, width: number) {
  c.beginPath()
  c.strokeStyle = color
  c.lineWidth = width
  pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)))
  c.stroke()
}
export function dot(c: C, [x, y]: UV, r: number, color: string) {
  c.fillStyle = color
  c.beginPath()
  c.arc(x, y, r, 0, Math.PI * 2)
  c.fill()
}
export function label(c: C, [x, y]: UV, str: string, color: string, size = 14) {
  c.font = 'bold ' + size + 'px monospace'
  c.textAlign = 'center'
  c.fillStyle = color
  c.strokeStyle = '#081420'
  c.lineWidth = 5
  c.strokeText(str, x, y)
  c.fillText(str, x, y)
}
export const camera = () => ({ yaw: -0.24, tilt: 0.88, zoom: 1, fold: 0.48 })
export type SurfaceScene = {
  p: Animation['p']
  s: Pick<Animation['s'], 'left' | 'right' | 'points'>
  side: Animation['side']
  wires: { e: { id: string }; legs: { tile: number; from: UV; to: UV }[] }[]
}
export function mesh(a: SurfaceScene, angle: number) {
  const atlas = a.p.atlas,
    flat = a.s[a.side] === 8
  const model = fold(atlas, angle, flat),
    box = new Box3()
  const nx = model.loop ? 96 : 22,
    ny = 22
  const tiles = atlas.tiles.map((marks, i) => {
    const h = atlas.shapes?.[names[i]]
    return Array.from({ length: ny + 1 }, (_, j) =>
      Array.from({ length: nx + 1 }, (_, k) => {
        const uv: UV = [(2 * k) / nx - 1, (2 * j) / ny - 1]
        const p = model.point(i, uv)
        box.expandByPoint(p)
        const z = flat ? 0 : h ? surfaceSample(h, uv).z : Math.log(paintScale(uv, marks))
        return { p, z }
      }),
    )
  })
  const center = box.getCenter(new V())
  const points = tiles.flat(2)
  const radius = Math.max(...points.map((q) => q.p.distanceTo(center)))
  return { model, tiles, center, radius }
}
export function scene(
  a: SurfaceScene,
  m: ReturnType<typeof mesh>,
  cam: ReturnType<typeof camera>,
  c: C,
  selected: string,
) {
  const { model, tiles, center, radius } = m
  const rotation = (p: V) =>
    p
      .clone()
      .sub(center)
      .applyAxisAngle(new V(0, 0, 1), cam.yaw)
      .applyAxisAngle(new V(1, 0, 0), -cam.tilt)
  const rotated = tiles.map((tile) =>
    tile.map((row) => row.map(({ p, z }) => ({ r: rotation(p), z }))),
  )
  const box = new Box3().setFromPoints(rotated.flat(2).map((q) => q.r)),
    size = box.getSize(new V()),
    origin = box.getCenter(new V())
  const scale = cam.zoom * Math.min(900 / (size.x + 0.18), 444 / (size.y + 0.18), 460 / radius)
  const project = (p: V): UV => [510 + scale * (p.x - origin.x), 270 - scale * (p.y - origin.y)]
  const xy = (p: V) => project(rotation(p))
  const at = (i: number, p: UV) => xy(model.point(i, p))
  const faces: { d: number; pts: UV[]; fill: string }[] = []
  const light = new V(-0.35, 0.45, 1).normalize()
  rotated.forEach((tile, i) =>
    tile.slice(1).forEach((row, j) =>
      row.slice(1).forEach((q, k) => {
        const quad = [tile[j][k], tile[j][k + 1], q, row[k]]
        const normal = quad[1].r
          .clone()
          .sub(quad[0].r)
          .cross(quad[3].r.clone().sub(quad[0].r))
          .normalize()
        const lit = 0.52 + 0.48 * Math.abs(normal.dot(light))
        const z = Math.tanh(quad.reduce((s, v) => s + v.z, 0) * 0.75)
        const base = i % 2 ? [61, 71, 135] : [28, 103, 131]
        const tint = z >= 0 ? [50, 241, 186] : [249, 116, 57]
        const rgb = base.map((v, k) => Math.round(lit * (v + (tint[k] - v) * Math.abs(z))))
        faces.push({
          d: quad.reduce((s, v) => s + v.r.z, 0),
          pts: quad.map((v) => project(v.r)),
          fill: 'rgb(' + rgb.join(',') + ')',
        })
      }),
    ),
  )
  c.clearRect(0, 0, 1020, 540)
  c.lineJoin = 'round'
  c.lineCap = 'round'
  for (const face of faces.sort((a, b) => a.d - b.d)) {
    line(c, face.pts, face.fill, 1.2)
    c.closePath()
    c.fillStyle = face.fill
    c.fill()
    c.strokeStyle = '#abe5ff32'
    c.lineWidth = 0.65
    c.stroke()
  }
  const atlas = a.p.atlas
  atlas.tiles.forEach((_, i) => {
    for (const e of edges) {
      const key = names[i] + e,
        j = atlas.joins.findIndex((x) => x.a === key || x.b === key)
      const rim = Array.from({ length: 97 }, (_, k) => {
        const t = k / 48 - 1
        return at(i, e === 'E' ? [1, t] : e === 'W' ? [-1, t] : e === 'N' ? [t, 1] : [t, -1])
      })
      if (j >= 0 && !model.tree.has(j) && !model.loop) c.setLineDash([6, 5])
      line(c, rim, j < 0 ? '#91d2f599' : gold, j < 0 ? 1 : 2)
      c.setLineDash([])
      if (j >= 0) label(c, rim[8], String(j + 1), gold, 12)
    }
    label(c, at(i, [-0.84, 0.78]), names[i], '#cde9ff', 17)
  })
  const nodes = a.s.points.map((p, i) => at(a.p.tiles[i], p))
  const paths = a.wires.map((w) =>
    w.legs.map((l) => Array.from({ length: 81 }, (_, i) => at(l.tile, lerp(l.from, l.to, i / 80)))),
  )
  for (const i of paths
    .map((_, i) => i)
    .sort((i, j) => Number(a.wires[i].e.id === selected) - Number(a.wires[j].e.id === selected))) {
    const active = a.wires[i].e.id === selected
    for (const path of paths[i]) {
      line(c, path, '#02111aa1', active ? 6 : 4)
      line(c, path, active ? gold : '#b4eaffaa', active ? 3 : 1.8)
      const [x, y] = path[48],
        [u, v] = path[46],
        r = Math.atan2(y - v, x - u)
      if (Math.hypot(x - u, y - v) > 0.01)
        for (const d of [-0.54, 0.54])
          line(
            c,
            [
              [x, y],
              [x - 8 * Math.cos(r + d), y - 8 * Math.sin(r + d)],
            ],
            active ? gold : white,
            1.6,
          )
    }
  }
  return { nodes, paths, at, xy, scale, model }
}
export function overlay(
  a: Animation,
  view: ReturnType<typeof scene>,
  c: C,
  time: number,
  selected: string,
) {
  const { nodes, model, xy, scale } = view
  const stage = Math.min(a.depth - 1, Math.floor(time * a.depth))
  a.wires.forEach((w, i) => {
    if (stage !== w.stage) return
    const sample = w.sample(time),
      { leg, site, value } = sample
    const p = model.point(leg.tile, site.point),
      start = xy(p),
      color = w.e.id === selected ? gold : teal
    const d = value.data,
      [x, y] = start
    const trail = view.paths[i][sample.part].slice(
      0,
      Math.floor((80 * sample.index) / a.s.steps) + 1,
    )
    line(c, trail, color, 3)
    c.shadowColor = color
    c.shadowBlur = 12
    dot(c, start, 6, color)
    c.shadowBlur = 0
    if (value.slots.length === 1) {
      const { u, v } = model.tangent(leg.tile, site.point)
      const k = 44 / (scale * Math.max(1e-9, Math.hypot(...d)))
      const end = xy(
        p
          .clone()
          .addScaledVector(u, k * d[0])
          .addScaledVector(v, k * d[1]),
      )
      const angle = Math.atan2(end[1] - y, end[0] - x)
      line(c, [start, end], color, 3.4)
      if (Math.hypot(end[1] - y, end[0] - x) > 5)
        for (const t of [-0.48, 0.48])
          line(
            c,
            [end, [end[0] - 10 * Math.cos(angle + t), end[1] - 10 * Math.sin(angle + t)]],
            color,
            3,
          )
    } else if (value.slots.length) {
      const peak = Math.max(1e-9, ...d.map(Math.abs))
      c.fillStyle = '#061828'
      c.fillRect(x - 13, y - 13, 26, 26)
      d.slice(0, 16).forEach((z, j) => {
        c.globalAlpha = 0.15 + (0.85 * Math.abs(z)) / peak
        c.fillStyle = z < 0 ? '#ff966e' : teal
        c.fillRect(x - 11 + 6 * (j % 4), y - 11 + 6 * Math.floor(j / 4), 5, 5)
      })
      c.globalAlpha = 1
    }
  })
  nodes.forEach(([x, y], i) => {
    const node = a.c.nodes[i],
      color = node.kind === 'scalar' ? violet : node.depth <= time * a.depth ? teal : '#9fbdda'
    dot(c, [x, y], 7, '#081420')
    dot(c, [x, y], 4, color)
    label(c, [x, y + 22], node.name.slice(0, 16), color)
  })
}
