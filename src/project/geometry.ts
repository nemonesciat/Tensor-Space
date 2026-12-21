import { check, text } from './archive.ts'
import { geometryIR, linkDisks, readGeometryIR } from '../tensorscript/fields/ports.ts'
import { atlasPlan, atlasSource } from '../tensorscript/fields/geodesic-atlas.ts'
import { gluingPlan, gluingSource } from '../tensorscript/fields/gluing.ts'
import { atlasExamples } from '../tensorscript/atlas-examples.ts'
import { gluingExamples } from '../tensorscript/gluing-examples.ts'

export type Editor = 'atlas' | 'gluing'
type Mode = 'linked' | 'pinned' | 'detached'
const ids = ['atlas', 'gluing'] as const
const defaults = () => ({
  atlas: atlasExamples[0],
  gluing: gluingExamples[0],
  mode: 'detached' as Mode,
  atlasRev: 1,
  gluingRev: 2,
  atlasDisk: 1,
  gluingDisk: 2,
  point: [0, 0],
  action: 'Initial',
})
type State = ReturnType<typeof defaults>
const shape = (source: string) => JSON.stringify(geometryIR(source).geometry)
const canonical = (id: Editor, s: string) =>
  id === 'atlas'
    ? atlasSource(atlasPlan(text(s, 131072)))
    : gluingSource(gluingPlan(text(s, 131072)))
function encode(s: State) {
  const object = (id: Editor) => ({
    id,
    revision: s[id === 'atlas' ? 'atlasRev' : 'gluingRev'],
    input: {
      id: id === 'atlas' || s.mode !== 'detached' ? 'atlas.disks' : 'gluing.disks',
      revision: s[id === 'atlas' ? 'atlasDisk' : 'gluingDisk'],
    },
    ir: geometryIR(s[id]),
  })
  return {
    format: 'studio.geometry/1',
    mode: s.mode,
    atlas: object('atlas'),
    gluing: object('gluing'),
    point: [...s.point],
  }
}
function decode(raw: unknown): State {
  const a = raw as ReturnType<typeof encode>
  check(
    a?.format === 'studio.geometry/1' && ['pinned', 'linked', 'detached'].includes(a.mode),
    'Unknown geometry link.',
  )
  const s = defaults()
  s.mode = a.mode
  for (const id of ids) {
    const obj = a[id]
    check(
      obj?.id === id &&
        obj.input?.id ===
          (id === 'atlas' || a.mode !== 'detached' ? 'atlas.disks' : 'gluing.disks'),
      'Missing disk reference for ' + id,
    )
    for (const v of [obj.revision, obj.input.revision])
      check(Number.isSafeInteger(v) && v > 0 && v < 1e12, 'Invalid object revision.')
    s[id] = canonical(id, obj.ir?.source)
    readGeometryIR(obj.ir)
    s[id === 'atlas' ? 'atlasRev' : 'gluingRev'] = obj.revision
    s[id === 'atlas' ? 'atlasDisk' : 'gluingDisk'] = obj.input.revision
  }
  if (s.mode === 'linked') check(s.atlasDisk === s.gluingDisk, 'Linked revision mismatch.')
  if (s.mode !== 'detached' && s.atlasDisk === s.gluingDisk)
    check(shape(s.atlas) === shape(s.gluing), 'Inconsistent shared geometry.')
  check(
    Array.isArray(a.point) &&
      a.point.length === 2 &&
      a.point.every(Number.isFinite) &&
      Math.abs(a.point[0]) <= Math.PI &&
      Math.abs(a.point[1]) <= Math.PI / (gluingPlan(s.gluing).surface === 'sphere' ? 2 : 1),
    'Invalid field probe.',
  )
  s.point = [...a.point]
  s.action = 'Open project'
  return s
}
// Fixed object slots for the first shared studio. Disk links are revisioned
// independently of source, so local tensor edits never dirty the other lab.
export function geometryRegistry() {
  let state = defaults(),
    serial = 2,
    gesture = '',
    merge = false
  const past: State[] = [],
    future: State[] = []
  const listeners = new Set<(next: State, previous: State, restore: boolean) => void>()
  const probes = new Set<() => void>()
  const drafts = new Set<Editor>()
  function notify(prev: State, restore = false) {
    for (const f of listeners) f(state, prev, restore)
    if (prev.point !== state.point) for (const fn of probes) fn()
  }
  function guard(next: State, author?: Editor) {
    for (const id of drafts)
      if (id !== author && next[id] !== state[id])
        throw Error('Run or revert the ' + id + ' draft before changing shared geometry.')
  }
  function install(next: State, author?: Editor) {
    guard(next, author)
    const prev = state
    if (prev.atlas !== next.atlas) next.atlasRev = ++serial
    if (prev.gluing !== next.gluing) next.gluingRev = ++serial
    if (shape(prev.atlas) !== shape(next.atlas)) next.atlasDisk = ++serial
    if (next.mode === 'linked') next.gluingDisk = next.atlasDisk
    else if (
      next.mode === 'detached' &&
      (prev.mode !== 'detached' || shape(prev.gluing) !== shape(next.gluing))
    )
      next.gluingDisk = ++serial
    if (prev.atlas !== next.atlas || prev.gluing !== next.gluing || prev.mode !== next.mode) {
      if (!merge || gesture !== author) {
        past.push(prev)
        if (past.length > 80) past.shift()
      }
      merge = gesture !== '' && gesture === author
      future.length = 0
    }
    if (author) drafts.delete(author)
    state = next
    notify(prev)
  }
  function edit(id: Editor, source: string, action: string, copy = false) {
    const next = { ...state, [id]: canonical(id, source), action }
    if (copy) next.mode = 'detached'
    const changed = shape(state[id]) !== shape(next[id])
    if (changed && next.mode === 'pinned' && id === 'gluing')
      throw Error('Geometry is pinned. Detach to edit it.')
    if (changed && next.mode === 'linked') {
      const other = id === 'atlas' ? 'gluing' : 'atlas'
      next[other] = linkDisks(next[id], next[other])
    }
    if (gluingPlan(next.gluing).surface !== gluingPlan(state.gluing).surface) next.point = [0, 0]
    install(next, id)
  }
  function connect(mode: Mode) {
    if (mode === 'pinned' && state.mode !== 'linked') throw Error('Link before pinning.')
    const next = { ...state, mode, action: mode }
    if (mode === 'linked') next.gluing = linkDisks(state.atlas, state.gluing)
    install(next)
  }
  function travel(back: boolean) {
    const [from, to] = back ? [past, future] : [future, past]
    const next = from.at(-1)
    if (!next) return
    guard(next)
    const prev = state
    to.push(prev)
    state = from.pop()!
    gesture = ''
    merge = false
    notify(prev)
  }
  return {
    get current() {
      return state
    },
    get undoable() {
      return past.length > 0
    },
    get redoable() {
      return future.length > 0
    },
    get trace() {
      return [...past, state]
        .filter((s, i, a) => !i || s.gluing !== a[i - 1].gluing)
        .map((s) => ({ action: s.action, source: s.gluing }))
    },
    edit,
    connect,
    undo: () => travel(true),
    redo: () => travel(false),
    draft(id: Editor, dirty: boolean) {
      if (dirty) drafts.add(id)
      else drafts.delete(id)
    },
    gesture(id: Editor, on: boolean) {
      if (on || gesture === id) {
        gesture = on ? id : ''
        merge = false
      }
    },
    hasDraft: (id: Editor) => drafts.has(id),
    watchPoint(fn: () => void) {
      probes.add(fn)
      return () => {
        probes.delete(fn)
      }
    },
    select(point: number[]) {
      if (state.point.every((x, i) => x === point[i])) return
      state = { ...state, point: [...point] }
      for (const fn of probes) fn()
    },
    subscribe(fn: (next: State, prev: State, restore: boolean) => void) {
      listeners.add(fn)
      return () => {
        listeners.delete(fn)
      }
    },
    snapshot: () => encode(state),
    fallback: () => encode(defaults()),
    prepare(raw: unknown) {
      const next = decode(raw)
      return () => {
        const prev = state
        serial = Math.max(serial, next.atlasRev, next.gluingRev, next.atlasDisk, next.gluingDisk)
        past.length = future.length = 0
        gesture = ''
        merge = false
        drafts.clear()
        state = next
        notify(prev, true)
      }
    },
  }
}
