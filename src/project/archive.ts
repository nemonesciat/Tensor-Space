// Each workspace owns its codec. Prepare every section before touching live state.
export const format = 'tensor-space.project/1'
export const limit = 32 * 1024 * 1024
type Part = { fallback?: () => unknown; read: () => unknown; prepare: (raw: unknown) => () => void }
export function check(ok: unknown, message = 'Invalid project data'): asserts ok {
  if (!ok) throw Error(message)
}
export function text(value: unknown, max = 500000) {
  check(typeof value === 'string' && value.length <= max, 'Missing or oversized text')
  return value
}
export function archive() {
  const parts = new Map<string, Part>()
  function register<T>(
    id: string,
    read: () => T,
    prepare: (raw: T) => () => void,
    fallback?: () => T,
  ) {
    check(!parts.has(id), 'Duplicate project section ' + id)
    parts.set(id, { fallback, read, prepare: (raw) => prepare(raw as T) })
  }
  function snapshot() {
    return { format, sections: Object.fromEntries([...parts].map(([id, p]) => [id, p.read()])) }
  }
  function prepare(raw: unknown) {
    const file = raw as ReturnType<typeof snapshot>
    check(
      file?.format === format &&
        file.sections &&
        typeof file.sections === 'object' &&
        !Array.isArray(file.sections) &&
        Object.keys(file.sections).every((k) => parts.has(k)),
      'Expected a complete Tensor Space project v1. Use the original Open control for individual files.',
    )
    return [...parts].map(([id, p]) => {
      try {
        if (!Object.hasOwn(file.sections, id)) {
          check(p.fallback, 'Missing section')
          return p.prepare(p.fallback())
        }
        return p.prepare(file.sections[id])
      } catch (e) {
        throw Error(id + ' · ' + ((e as Error).message || 'invalid data'))
      }
    })
  }
  function save() {
    const data = JSON.stringify(snapshot())
    check(new TextEncoder().encode(data).length <= limit, 'Project exceeds 32 MiB.')
    prepare(JSON.parse(data))
    return data
  }
  function open(raw: unknown) {
    const next = prepare(raw)
    const prior = prepare(JSON.parse(JSON.stringify(snapshot())))
    try {
      for (const apply of next) apply()
    } catch (e) {
      let failed = false
      for (const undo of prior)
        try {
          undo()
        } catch {
          failed = true
        }
      if (failed) throw Error('Restore failed. Previous state could only be partially recovered.')
      throw e
    }
  }
  return { register, save, open }
}
export const studioFile = archive()
