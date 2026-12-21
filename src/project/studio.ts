import { validId } from '../schematic/identity.ts'
import { check, text } from './archive.ts'
export const editors = [
  'Sphere',
  'Chart',
  'Components',
  'Schematic',
  'Expression',
  'Measures',
  'Atlas',
  'Gluing',
  'Curvature',
  'Results',
] as const
export type Editor = (typeof editors)[number]
export type Tab = {
  view: Editor
  pin: string
  objectId?: string
  yaw: number
  pitch: number
  zoom: number
  prefix: number[]
}
export type Group = { tabs: Tab[]; active: number }
export type Tree = Group | { axis: 'row' | 'column'; ratio: number; a: Tree; b: Tree }
export type Floating = Group & { x: number; y: number; w: number; h: number }
export type Layout = { root: Tree; floats: Floating[]; order: string[]; sidebar: boolean }
export type Desk = {
  strength?: number
  open: boolean
  layout: Layout
  saved: { name: string; layout: Layout }[]
  lon: number
  lat: number
}
export const presets = ['Guided', 'Modeling', 'Analysis', 'Proof', 'Geometry']
export const tab = (view: Editor): Tab => ({
  view,
  pin: '',
  yaw: -0.47,
  pitch: 0.32,
  zoom: 1,
  prefix: [],
})
export function preset(name: string): Layout {
  const group = (...v: Editor[]) => ({ tabs: v.map(tab), active: 0 })
  if (name === 'Geometry')
    return {
      root: {
        axis: 'row',
        ratio: 0.5,
        a: { axis: 'column', ratio: 0.56, a: group('Atlas'), b: group('Curvature') },
        b: { axis: 'column', ratio: 0.56, a: group('Gluing'), b: group('Results') },
      },
      floats: [],
      order: [],
      sidebar: false,
    }
  const [left, top, bottom] =
    name === 'Proof'
      ? [group('Schematic'), group('Expression'), group('Measures')]
      : name === 'Analysis'
        ? [group('Components'), group('Measures'), group('Expression')]
        : name === 'Modeling'
          ? [group('Sphere'), group('Schematic'), group('Components')]
          : [
              group('Sphere', 'Expression'),
              group('Chart', 'Schematic'),
              group('Components', 'Measures'),
            ]
  return {
    root: {
      axis: 'row',
      ratio: 0.55,
      a: left,
      b: { axis: 'column', ratio: 0.5, a: top, b: bottom },
    },
    floats: [],
    order: [],
    sidebar: true,
  }
}
export const initialDesk = (): Desk => ({
  open: false,
  layout: preset('Guided'),
  saved: [],
  lon: 0,
  lat: 0,
})
export function groups(tree: Tree): Group[] {
  return 'tabs' in tree ? [tree] : [...groups(tree.a), ...groups(tree.b)]
}
export const panes = (l: Layout) => [...groups(l.root), ...l.floats]
function replace(t: Tree, g: Group, next: Tree | null): Tree | null {
  if (t === g) return next
  if ('tabs' in t) return t
  const a = replace(t.a, g, next),
    b = replace(t.b, g, next)
  return a && b ? { ...t, a, b } : a || b
}
export function removeTab(l: Layout, g: Group) {
  if (g.tabs.length === 1) {
    const root = replace(l.root, g, null)
    if (!root) return false
    l.root = root
    l.floats = l.floats.filter((f) => f !== g)
  } else {
    g.tabs.splice(g.active, 1)
    g.active = Math.min(g.active, g.tabs.length - 1)
  }
  return true
}
export function dock(l: Layout, target: Group, t: Tab, edge: string) {
  const leaf = { tabs: [t], active: 0 }
  if (edge === 'Float') {
    l.floats.push({ ...leaf, x: 40 + l.floats.length * 18, y: 36, w: 460, h: 370 })
    return
  }
  if (edge === 'Tab' || l.floats.some((f) => f === target)) {
    target.active = target.tabs.push(t) - 1
    return
  }
  const first = edge === 'Left' || edge === 'Above'
  l.root = replace(l.root, target, {
    axis: edge === 'Left' || edge === 'Right' ? 'row' : 'column',
    ratio: 0.5,
    a: first ? leaf : target,
    b: first ? target : leaf,
  })!
}
export function validateDesk(d: Desk) {
  function range(x: number, a: number, b: number) {
    check(Number.isFinite(x) && x >= a && x <= b)
  }
  function layout(l: Layout) {
    let count = 0,
      leaves = 0
    function walk(t: Tree, depth: number) {
      check(depth <= 8)
      if ('tabs' in t) {
        check(
          ++leaves <= 8 &&
            Array.isArray(t.tabs) &&
            t.tabs.length > 0 &&
            Number.isInteger(t.active) &&
            t.tabs[t.active],
        )
        count += t.tabs.length
        check(count <= 24)
        for (const v of t.tabs) {
          check(editors.includes(v.view))
          text(v.pin, 4096)
          check(
            v.objectId === undefined || (!!v.pin && validId(v.objectId)),
            'Invalid Studio reference',
          )
          range(v.yaw, -10000, 10000)
          range(v.pitch, -1.57, 1.57)
          range(v.zoom, 0.4, 4)
          check(
            Array.isArray(v.prefix) &&
              v.prefix.length <= 8 &&
              v.prefix.every((i) => Number.isInteger(i) && i > 0 && i <= 16384),
          )
        }
      } else {
        check(t.axis === 'row' || t.axis === 'column')
        range(t.ratio, 0.15, 0.85)
        walk(t.a, depth + 1)
        walk(t.b, depth + 1)
      }
    }
    walk(l.root, 0)
    check(Array.isArray(l.floats) && l.floats.length <= 7)
    for (const f of l.floats) {
      check('tabs' in f)
      walk(f, 0)
      for (const x of [f.x, f.y, f.w, f.h]) range(x, 0, 100000)
    }
    check(typeof l.sidebar === 'boolean' && Array.isArray(l.order) && l.order.length <= 16384)
    for (const item of l.order) text(item, 4096)
  }
  check(typeof d.open === 'boolean' && Array.isArray(d.saved) && d.saved.length <= 12)
  if (d.strength !== undefined) range(d.strength, -2, 2)
  range(d.lon, -Math.PI, Math.PI)
  range(d.lat, -Math.PI / 2, Math.PI / 2)
  layout(d.layout)
  for (const s of d.saved) {
    text(s.name, 48)
    layout(s.layout)
  }
  return d
}
