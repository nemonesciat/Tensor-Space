import type { NodeResult } from './schematic.ts'
export type Ids = Record<string, string>
export const validId = (x: unknown): x is string =>
  typeof x === 'string' && /^obj_[0-9a-f]{32}$/.test(x)
export function freshId() {
  return (
    'obj_' +
    Array.from(crypto.getRandomValues(new Uint8Array(16)), (n) =>
      n.toString(16).padStart(2, '0'),
    ).join('')
  )
}
// At a file boundary the manifest must cover the graph exactly. Only an
// in-memory edit can add, retire or explicitly rename existing identities.
export function identities(nodes: NodeResult[], raw?: Ids, editing = false) {
  const ids: Ids = Object.create(null)
  if (raw !== undefined) {
    if (
      !raw ||
      typeof raw !== 'object' ||
      Array.isArray(raw) ||
      (!editing && Object.keys(raw).length !== nodes.length)
    )
      throw Error('Invalid object identity table.')
    const values = Object.values(raw)
    if (!values.every(validId) || new Set(values).size !== values.length)
      throw Error('Invalid or duplicate object identity.')
  }
  for (const n of nodes) {
    if (raw !== undefined && Object.hasOwn(raw, n.name)) ids[n.name] = raw[n.name]
    else if (!editing && raw !== undefined) throw Error('Missing identity for ' + n.name)
    else ids[n.name] = freshId()
  }
  return ids
}
