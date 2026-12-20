import { geometry } from '../tensorscript/fields/geometry.ts'
import { geometrySheet } from '../schematic/typed.ts'
export type Patch = { k: number; b: number; o: number; bend: number }
export const letters = 'ABCDE'
export function startSeams() {
  return {
    patches: [
      { k: 1, b: 0, o: 1, bend: 0.95 },
      { k: 2, b: 1, o: -1, bend: -1.3 },
      { k: 1, b: -0.5, o: 1, bend: 0.35 },
    ],
    v: [1, 0.55],
    a: [0.35, 1],
    T: [1, 0.5, -0.25, 0.6],
    position: 0.7,
    yaw: -0.28,
    tilt: 0.72,
    zoom: 1,
  }
}
export type Assembly = ReturnType<typeof startSeams>
function check(s: Assembly) {
  const ok = (x: number, n: number) => Number.isFinite(x) && Math.abs(x) <= n
  if (
    !Array.isArray(s.patches) ||
    s.patches.length < 2 ||
    s.patches.length > 5 ||
    s.patches.some(
      (p, i) =>
        !ok(p.k, 3) ||
        p.k < 0.5 ||
        !ok(p.b, 2) ||
        ![-1, 1].includes(p.o) ||
        !ok(p.bend, 1.5) ||
        (!i && (p.k !== 1 || p.b !== 0 || p.o !== 1)),
    ) ||
    [s.v, s.a, s.T].some(
      (x, i) => !Array.isArray(x) || x.length !== (i === 2 ? 4 : 2) || x.some((v) => !ok(v, 20)),
    ) ||
    !ok(s.position, s.patches.length) ||
    s.position < 0 ||
    !ok(s.yaw, 1e6) ||
    !ok(s.tilt, 1.55) ||
    !ok(s.zoom, 4) ||
    s.zoom < 0.3
  )
    throw Error('Check patch dimensions, orientation, camera and finite components (±20).')
}
export function seamProgram(s: Assembly) {
  check(s)
  const lines = ['# Unit strips, transverse coordinate t. Local chart u=k*x, v=o*t+b*x.']
  s.patches.forEach(({ k, b, o, bend }, i) => {
    const n = letters[i],
      f = -b / k
    lines.push(
      '# ' + n + ' bend ' + bend + ' radians, k=' + k + ', b=' + b + ', o=' + o,
      'frame ' + n + '(u,v) ' + (o === 1 ? '+' : '-'),
      'g' +
        n +
        ' = metric(' +
        n +
        '; ' +
        k +
        ',' +
        b +
        '; ' +
        [(1 + b * b) / (k * k), f, f, 1].join(',') +
        ')',
    )
    if (!i) {
      lines.push(
        'vA = tensor(A; 1; ' + s.v + ')',
        'aA = tensor(A*; 1; ' + s.a + ')',
        'TA = tensor(A A*; 1; ' + s.T + ')',
      )
    } else {
      const m = letters[i - 1],
        p = s.patches[i - 1],
        eps = o * p.o,
        x = '(u/' + p.k + ')',
        d = '(' + x + '-1)'
      lines.push(
        'J' +
          n +
          ' = jacobian(g' +
          m +
          ',' +
          n +
          '; ' +
          k +
          '*' +
          d +
          ',(' +
          eps +
          ')*(v-(' +
          p.b +
          ')*' +
          x +
          ')+(' +
          b +
          ')*' +
          d +
          ')',
        'via' + n + ' = pullback(g' + n + ',J' + n + ')',
        'gap' + n + ' = sub(via' + n + ',g' + m + ')',
      )
      for (const name of ['v', 'a', 'T'])
        lines.push(name + n + ' = reframe(' + name + m + ',J' + n + ')')
      lines.push(
        'back' + n + ' = unframe(T' + n + ',J' + n + ')',
        'err' + n + ' = sub(back' + n + ',T' + m + ')',
      )
    }
    lines.push(
      'read' + n + ' = pair(a' + n + ',v' + n + ')',
      'size' + n + ' = norm2(g' + n + ',v' + n + ')',
      'tr' + n + ' = contract(T' + n + ',1,2)',
    )
  })
  return lines.join('\n')
}
export function stitch(s: Assembly) {
  const source = seamProgram(s),
    nodes = new Map(geometry(source).nodes.map((x) => [x.name, x]))
  const get = (name: string) => nodes.get(name)!
  const data = (name: string) => get(name).data
  const mixed = [geometrySheet(get('TA')).replace('Sample =', 'TA =')]
  const pair = ['vA = vector(' + s.v + ',0)', 'aA = covector(' + s.a + ',0)', 'readA = pair(aA,vA)']
  const stages = s.patches.map((p, i) => {
    const n = letters[i],
      m = letters[i - 1],
      J = i ? data('J' + n) : [1, 0, 0, 1]
    if (i) {
      mixed.push(
        geometrySheet(get('J' + n)).replace('Sample =', 'J' + n + ' ='),
        'T' + n + ' = reframe(T' + m + ',J' + n + ')',
      )
      pair.push(
        'J' + n + ' = matrix(' + [J[0], J[1], 0, J[2], J[3], 0, 0, 0, 1] + ')',
        'v' + n + ' = apply(J' + n + ',v' + m + ')',
        'inv' + n + ' = inverse(J' + n + ')',
        'a' + n + ' = pull(inv' + n + ',a' + m + ')',
        'read' + n + ' = pair(a' + n + ',v' + n + ')',
      )
    }
    return {
      n,
      J,
      v: data('v' + n),
      a: data('a' + n),
      T: data('T' + n),
      read: data('read' + n)[0],
      size: data('size' + n)[0],
      trace: data('tr' + n)[0],
      gap: i ? Math.max(...data('gap' + n).map(Math.abs)) : 0,
      error: i ? Math.max(...data('err' + n).map(Math.abs)) : 0,
    }
  })
  return { source, stages, mixed: mixed.join('\n'), pair: pair.join('\n') }
}
export type Study = ReturnType<typeof stitch>
export function notation(study: Study) {
  const matrix = (v: number[], cols: number) =>
    '\\begin{pmatrix}' +
    v
      .map(
        (x, i) =>
          (i ? (i % cols ? ' & ' : '\\\\ ') : '') +
          String(+x.toPrecision(8)).replace(/e([+-]?\d+)/, '\\times 10^{$1}'),
      )
      .join('') +
    '\\end{pmatrix}'
  return study.stages
    .slice(1)
    .map(({ n, J, v, a, T }, i) => {
      const m = letters[i],
        j = 'J_{' + n + m + '}'
      return (
        [
          '\\[\\begin{aligned}',
          j + '&\\approx ' + matrix(J, 2),
          'v_' +
            n +
            '^i &= ' +
            j +
            '^i{}_j v_' +
            m +
            '^j,\\quad v_' +
            n +
            '\\approx ' +
            matrix(v, 1),
          '(a_' +
            n +
            ')_i &= (' +
            j +
            '^{-1})^j{}_i (a_' +
            m +
            ')_j,\\quad a_' +
            n +
            '\\approx ' +
            matrix(a, 1),
          '(T_' +
            n +
            ')^i{}_j &= ' +
            j +
            '^i{}_k (T_' +
            m +
            ')^k{}_{l} (' +
            j +
            '^{-1})^l{}_j,\\quad T_' +
            n +
            '\\approx ' +
            matrix(T, 2),
        ]
          .join('\n')
          .replaceAll('\\end{pmatrix}\n', '\\end{pmatrix}\\\\\n') + '\n\\end{aligned}\\]'
      )
    })
    .join('\n')
}
// Integrate the unit tangent along each circular arc. Adjacent patches share
// both position and tangent. Bending changes the embedding only.
export function stripPoint(patches: Patch[], distance: number, t: number) {
  let x = 0,
    z = 0,
    angle = 0
  for (const { bend } of patches) {
    const l = Math.min(distance, 1),
      half = (bend * l) / 2,
      w = half ? (l * Math.sin(half)) / half : l
    x += w * Math.cos(angle + half)
    z += w * Math.sin(angle + half)
    angle += 2 * half
    distance -= l
    if (distance <= 0) break
  }
  return { p: [x, t, z], angle }
}
