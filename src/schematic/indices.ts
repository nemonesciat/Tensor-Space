import type { NodeResult } from './schematic.ts'
export type IndexForm = {
  free: string[]
  slots: string[][]
  sum: string[]
  operation: string
  args: string[]
}
function atom(s: string) {
  const m = s.trim().match(/^([A-Za-z]\w*)\[\s*([a-z](?:\s*,\s*[a-z])*)?\s*\]$/)
  if (!m) throw Error('Use index notation such as C[i,k] = A[i,j] B[j,k].')
  return { name: m[1], labels: m[2]?.split(/\s*,\s*/) ?? [] }
}
// Ordered Euclidean component patterns. Matching by label, never by their spelling.
export function indexForm(row: string) {
  const [lhs, rhs, ...extra] = row.split('=')
  if (extra.length || !rhs) throw Error('Expected a single indexed assignment.')
  const { name, labels: free } = atom(lhs)
  const factors = rhs
    .trim()
    .split(/(?<=\])(?:\s*\*\s*|\s+)(?=[A-Za-z])/)
    .map(atom)
  const slots = factors.map((f) => f.labels),
    all = slots.flat()
  const sum = [...new Set(all.filter((k) => !free.includes(k)))]
  if (
    new Set(free).size !== free.length ||
    [...free, ...sum].some((k) => all.filter((x) => x === k).length !== (free.includes(k) ? 1 : 2))
  )
    throw Error(
      'Each free index must occur once on each side. A summed index must occur twice on the right.',
    )
  const signature = slots
    .map((slot) =>
      slot.map((k) => (free.includes(k) ? 'ijk'[free.indexOf(k)] : 'pq'[sum.indexOf(k)])).join(''),
    )
    .join('/')
  const rules = new Map([
    ['ip/pj', 'compose'],
    ['ip/p', 'apply'],
    ['pp', 'trace'],
    ['ji', 'transpose'],
    ['i/j', 'outer'],
    ['p/p', 'pair'],
    ['pi/p', 'pull'],
    ['ipj/p', 'bind'],
    ['ipq/p/q', 'contract'],
  ])
  const operation = rules.get(signature)
  if (!operation || free.length > 2 || sum.length > 2 || slots.some((x) => !x.length))
    throw Error('Unsupported index order. Try A[i,j] B[j,k] or A[i,j] v[j].')
  const args = factors.map((f) => f.name)
  return { name, free, slots, sum, operation, args }
}
export function indexSource(n: NodeResult, args: string[]) {
  const form = n.indices!
  return (
    n.name +
    '[' +
    form.free.join(',') +
    '] = ' +
    args.map((v, i) => v + '[' + form.slots[i].join(',') + ']').join(' ')
  )
}
