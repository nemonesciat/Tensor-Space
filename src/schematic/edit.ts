import { blocks, project, runProgram, type NodeResult } from './schematic.ts'
type Scene = ReturnType<typeof project>
export type Command = 'Delete' | 'Delete branch' | 'Duplicate' | 'Rename'
export function downstream(nodes: NodeResult[], roots: string[]) {
  const doomed = new Set(roots)
  for (let size = -1; size !== doomed.size;) {
    size = doomed.size
    for (const n of nodes) if (n.deps.some((k) => doomed.has(k))) doomed.add(n.name)
  }
  return [...doomed]
}
// Only rewrite bound references on the declaration's own line. Index labels,
// formal parameters, comments and the output selector of a compound are local.
function rewrite(line: string, n: NodeResult, names: Map<string, string>) {
  const cut = line.indexOf('=') + 1
  const head = line.slice(0, cut).replace(/[A-Za-z]\w*/, names.get(n.name) ?? n.name)
  const rhs = line
    .slice(cut)
    .replace(/#.*|(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?|\[[^\]]*\]|\.\w+|[A-Za-z]\w*/g, (k) =>
      n.deps.includes(k) ? (names.get(k) ?? k) : k,
    )
  return head + rhs
}
export function edit(scene: Scene, chosen: string[], command: Command, name = '') {
  const nodes = runProgram(scene.source, scene.t)
  const group = nodes.filter((n) => chosen.includes(n.name))
  if (!group.length || group.length !== chosen.length) throw Error('Select project objects first.')
  const lines = scene.source.split('\n'),
    names = new Map<string, string>(),
    removed = new Set<string>()
  const copy = command === 'Duplicate'
  if (command === 'Rename') {
    if (group.length !== 1 || !/^[A-Za-z]\w{0,31}$/.test(name))
      throw Error('Use one name beginning with a letter, up to 32 letters, digits or underscores.')
    names.set(group[0].name, name)
  } else if (copy) {
    const used = new Set([...nodes.map((n) => n.name), ...blocks(scene.source).library.keys()])
    for (const n of group) {
      let next = n.name.slice(0, 25) + 'Copy',
        i = 1
      while (used.has(next)) next = n.name.slice(0, 25) + 'Copy' + i++
      used.add(next)
      names.set(n.name, next)
    }
  } else {
    const all = downstream(nodes, chosen)
    if (command === 'Delete' && all.length > chosen.length)
      throw Error(
        'Used by ' +
          all.slice(chosen.length).join(', ') +
          '. Rewire those inputs or choose Delete branch.',
      )
    all.forEach((k) => removed.add(k))
  }
  const additions: string[] = []
  for (const n of nodes) {
    const i = n.line - 1
    if (copy) {
      if (names.has(n.name)) additions.push(rewrite(lines[i], n, names))
    } else if (removed.has(n.name)) lines[i] = ''
    else if (names.size) lines[i] = rewrite(lines[i], n, names)
  }
  const next = { ...scene, source: [...lines, ...additions].join('\n') }
  const first = names.get(group[0].name) ?? nodes.find((n) => !removed.has(n.name))?.name ?? ''
  const rename = (key: string) => (copy ? key : (names.get(key) ?? key))
  for (const [from, to] of names) {
    const p = scene.layout[from],
      v = scene.spatial?.[from]
    if (p) next.layout = { ...next.layout, [to]: [p[0], Math.min(16000, p[1] + (copy ? 155 : 0))] }
    if (v) next.spatial = { ...next.spatial, [to]: [v[0], v[1] + (copy ? 155 : 0), v[2]] }
  }
  if (scene.histories)
    next.histories = scene.histories
      .filter((h) => !removed.has(h.target))
      .map((h) => ({ ...h, target: rename(h.target) }))
  const track = scene.timeline
  if (!first) delete next.timeline
  else if (track)
    next.timeline = {
      ...track,
      focus: removed.has(track.focus) ? first : rename(track.focus),
      pins: track.pins.flatMap((p) => {
        const [k, key] = p.split('.')
        return removed.has(k) ? [] : [rename(k) + '.' + key]
      }),
    }
  if (command === 'Rename') {
    next.ids = { ...scene.ids }
    delete next.ids[group[0].name]
    next.ids[name] = scene.ids[group[0].name]
  }
  return { scene: project(next, true), first, copies: copy ? [...names.values()] : [] }
}

export function tensorFile(scene: Scene, target: string) {
  const graph = runProgram(scene.source, scene.t)
  if (!graph.some((n) => n.name === target)) throw Error('Unknown tensor.')
  const keep = new Set([target])
  for (let count = -1; count !== keep.size;) {
    count = keep.size
    for (const n of graph) if (keep.has(n.name)) for (const key of n.deps) keep.add(key)
  }
  const drop = graph.filter((n) => !keep.has(n.name)).map((n) => n.name)
  const saved = drop.length ? edit(scene, drop, 'Delete').scene : scene
  return { ...saved, target }
}
