import type { NodeResult } from './schematic.ts'
import { Vector3 as V } from 'three'
export function action(a: number[], p: V) {
  const row = (i: number) => a[i] * p.x + a[i + 1] * p.y + a[i + 2] * p.z
  return new V(row(0), row(3), row(6))
}
export function measure(nodes: NodeResult[], name: string, p: V) {
  let byName = new Map(nodes.map((n) => [n.name, n]))
  const n = byName.get(name)!
  const terms: { name: string; sign: number; matrix: number[]; v: V }[] = []
  function collect(m: NodeResult, sign: number) {
    if (terms.length >= 12) throw Error('Select a sum of up to twelve terms.')
    if (!m.inner && (m.op === 'plus' || m.op === 'minus')) {
      collect(byName.get(m.args[0])!, sign)
      collect(byName.get(m.args[1])!, m.op === 'minus' ? -sign : sign)
    } else
      terms.push({
        name: m.name,
        sign,
        matrix: m.value,
        v: action(m.value, p).multiplyScalar(sign),
      })
  }
  if (n.kind === 'map') {
    const out = n.inner?.find((x) => x.name === n.output)
    if (out && !out.inner && ['plus', 'minus'].includes(out.op)) {
      byName = new Map(n.inner!.map((x) => [x.name, x]))
      collect(out, 1)
    } else collect(n, 1)
  } else if (n.kind === 'bilinear') {
    const matrix = [0, 9, 18].flatMap((i) =>
      [0, 1, 2].map(
        (j) => p.x * n.value[i + j] + p.y * n.value[i + j + 3] + p.z * n.value[i + j + 6],
      ),
    )
    terms.push({ name: n.name + '(p, ·)', sign: 1, matrix, v: action(matrix, p) })
  } else if (n.kind === 'vector' || n.kind === 'covector')
    terms.push({ name: n.name, sign: 1, matrix: [], v: new V().fromArray(n.value) })
  else if (n.value.length)
    terms.push({
      name: n.name + ' p',
      sign: 1,
      matrix: [],
      v: p.clone().multiplyScalar(n.value[0]),
    })
  else throw Error('This function has no finite value at t.')
  const total = terms.reduce((s, a) => s.add(a.v), new V())
  if (
    ![...total.toArray(), ...terms.flatMap((a) => a.v.toArray())].every(
      (x) => Number.isFinite(x) && Math.abs(x) < 1e12,
    )
  )
    throw Error('Outside display range. Reduce the values.')
  return { terms, total, pairing: n.kind === 'covector' ? total.dot(p) : undefined }
}
export function frame(yaw: number, pitch: number) {
  const right = new V(Math.cos(yaw), 0, -Math.sin(yaw))
  const up = new V(
    -Math.sin(yaw) * Math.sin(pitch),
    Math.cos(pitch),
    -Math.cos(yaw) * Math.sin(pitch),
  )
  return { right, up, front: right.clone().cross(up) }
}
const symbols = (s: string) => (s.length === 1 ? s : '\\mathrm{' + s.replaceAll('_', '\\_') + '}')
export function formula(n: NodeResult, graph: NodeResult[] = []) {
  const L = symbols(n.name),
    args = n.args.map(symbols),
    [a, b, c] = args
  if (n.axes)
    return (
      L +
      '_{' +
      n.axes.labels.join(',') +
      '}\\in\\mathbb{R}^{' +
      n.axes.sizes.join('\\times ') +
      '}'
    )
  if (n.indices) {
    const { free, sum, slots } = n.indices
    const sub = (x: string[]) =>
      x.length
        ? '_{' +
          x.map((k) => (sum.includes(k) ? '\\textcolor{#ffbe77}{' + k + '}' : k)).join('') +
          '}'
        : ''
    return (
      L +
      sub(free) +
      ' = ' +
      sum.map((k) => '\\sum_{' + k + '=1}^{3}').join(' ') +
      args.map((v, i) => v + sub(slots[i])).join('\\,')
    )
  }
  const ops: Record<string, string> = {
    iterate: '(' + b + '\\,' + a + ')^{' + c + '}',
    compose: a + '\\,' + b,
    plus: a + ' + ' + b,
    minus: a + ' - ' + b,
    apply: a + '\\,' + b,
    outer: a + '\\otimes ' + b,
    pair: a + '(' + b + ')',
    pull: a + '^{*}' + b,
    add: a + ' + ' + b,
    norm: '\\lVert ' + a + '\\rVert',
    trace: '\\operatorname{tr}(' + a + ')',
    det: '\\det(' + a + ')',
    transpose: a + '^{\\mathsf T}',
    inverse: a + '^{-1}',
    scale: '(' + a + ')\\,' + b,
    contract: a + '(' + b + ',' + c + ')',
    bind: a + '(' + b + ',\\cdot)',
    input: '\\text{input}',
    scalar: a,
    vector: '(' + args.join(',') + ')^{\\mathsf T}',
    covector: '(' + args.join(',') + ')',
    stretch: '\\operatorname{diag}(' + args.join(',') + ')',
    matrix:
      '\\begin{bmatrix}' +
      [0, 3, 6].map((i) => args.slice(i, i + 3).join('&')).join('\\\\') +
      '\\end{bmatrix}',
  }
  if (n.formal) return L + '(' + symbols(n.formal) + ')=' + symbols(n.body)
  function expression(m: NodeResult, depth: number): string {
    const arg = (i: number) => {
      const child = graph.find((x) => x.name === m.args[i])
      return depth < 4 &&
        child &&
        !child.indices &&
        (child.op === 'Commutator' || child.op === 'plus')
        ? expression(child, depth + 1)
        : symbols(m.args[i])
    }
    if (!m.inner && m.op === 'plus') return arg(0) + ' + ' + arg(1)
    if (m.inner && m.op === 'Commutator') {
      const out = m.inner.find((x) => x.name === m.output)
      const product = (name: string, order: string) => {
        const v = m.inner?.find((x) => x.name === name)
        return v?.op === 'compose' && v.args.join(',') === order
      }
      if (
        out &&
        ['minus', 'plus'].includes(out.op) &&
        product(out.args[0], 'x,y') &&
        product(out.args[1], 'y,x') &&
        m.inner
          .filter((x) => x.op === 'input')
          .map((x) => x.name)
          .join(',') === 'x,y'
      ) {
        const pair = arg(0) + ',' + arg(1)
        return out.op === 'minus' ? '[' + pair + ']' : '\\{' + pair + '\\}'
      }
    }
    if (m !== n) return symbols(m.name)
    return !n.inner && Object.hasOwn(ops, n.op)
      ? ops[n.op]
      : symbols(n.op) + '(' + (n.inputs[0] === 'function' ? args.slice(1) : args).join(',') + ')'
  }
  return L + ' = ' + expression(n, 0)
}
