import type { NodeResult } from '../schematic/schematic.ts'
export function sizes(node: NodeResult) {
  if (node.axes) return node.axes.sizes
  return node.kind === 'map'
    ? [3, 3]
    : node.kind === 'bilinear'
      ? [3, 3, 3]
      : node.value.length === 3
        ? [3]
        : [node.value.length]
}
export function indices(node: NodeResult, k: number) {
  const shape = sizes(node),
    result = shape.slice()
  for (let i = shape.length - 1; i >= 0; i--) {
    result[i] = (k % shape[i]) + 1
    k = Math.floor(k / shape[i])
  }
  return result
}
export function products(nodes: NodeResult[], node: NodeResult, k: number) {
  if (!['compose', 'apply'].includes(node.op) || node.inner) return []
  const [a, b] = node.args.map((name) => nodes.find((n) => n.name === name))
  const width = node.op === 'compose' ? 3 : 1
  if (a?.kind !== 'map' || b?.value.length !== 3 * width) return []
  return [0, 1, 2].map((j) => {
    const left = { node: a, k: Math.floor(k / width) * 3 + j },
      right = { node: b, k: j * width + (k % width) }
    return { left, right, value: a.value[left.k] * b.value[right.k] }
  })
}
