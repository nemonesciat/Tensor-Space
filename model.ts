export type Context = Record<string, number>
type F = (env: Context) => number
const funcs: Record<string, (...a: number[]) => number> = {
  sin: Math.sin,
  cos: Math.cos,
  tan: Math.tan,
  cosh: Math.cosh,
  sinh: Math.sinh,
  tanh: Math.tanh,
  sqrt: Math.sqrt,
  abs: Math.abs,
  exp: Math.exp,
  log: Math.log,
  atan: Math.atan,
  atan2: Math.atan2,
  min: Math.min,
  max: Math.max,
}
const symbol = /^[a-zA-Z][a-zA-Z0-9_]*$/
export function expression(source: string, names: string[]): F {
  if (typeof source !== 'string' || source.length > 256)
    throw Error('Use an expression of at most 256 characters.')
  const tokens = source.match(/(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?|[a-zA-Z]\w*|[^\s]/g) || []
  let i = 0
  function expect(t: string) {
    if (tokens[i++] !== t) throw Error('Expected ' + t + ' in ' + source)
  }
  function parse(min = 0): F {
    const t = tokens[i++]
    if (!t) throw Error('Missing term in ' + source)
    let left: F
    if (t === '-' || t === '+') {
      const a = parse(3)
      left = t === '-' ? (s) => -a(s) : a
    } else if (t === '(') {
      left = parse()
      expect(')')
    } else if (Number.isFinite(Number(t))) left = () => Number(t)
    else if (t === 'pi') left = () => Math.PI
    else if (symbol.test(t) && tokens[i] === '(' && Object.hasOwn(funcs, t)) {
      i++
      const fn = funcs[t],
        a = parse()
      if (['atan2', 'min', 'max'].includes(t)) {
        expect(',')
        const b = parse()
        left = (s) => fn(a(s), b(s))
      } else left = (s) => fn(a(s))
      expect(')')
    } else if (names.includes(t)) left = (s) => s[t]
    else throw Error('Unknown symbol ' + t + ' in ' + source)
    while (i < tokens.length) {
      const op = tokens[i],
        prec = op === '+' || op === '-' ? 1 : op === '*' || op === '/' ? 2 : op === '^' ? 4 : 0
      if (!prec || prec < min) break
      i++
      const a = left,
        b = parse(op === '^' ? prec : prec + 1)
      left =
        op === '+'
          ? (s) => a(s) + b(s)
          : op === '-'
            ? (s) => a(s) - b(s)
            : op === '*'
              ? (s) => a(s) * b(s)
              : op === '/'
                ? (s) => a(s) / b(s)
                : (s) => a(s) ** b(s)
    }
    return left
  }
  const result = parse()
  if (i !== tokens.length) throw Error('Unexpected ' + tokens[i] + '. Write products with *.')
  return result
}
export const unit = ['1', '0', '0', '0', '1', '0', '0', '0', '1']
export type Module = {
  format: 'tensor-space.model/1'
  name: string
  vars: string
  surface: string[]
  tensor: string[]
  density: string
  t: number
  res: number
}
export type Point = [number, number, number] & { data?: Context }
export const model = (
  name: string,
  surface: string[],
  vars = '',
  tensor = unit,
  density = '1',
  t = 0.5,
): Module => ({ format: 'tensor-space.model/1', name, surface, vars, tensor, density, t, res: 52 })
const twist = ['cos(t*y)', '0', '-sin(t*y)', '0', '1', '0', 'sin(t*y)', '0', 'cos(t*y)']
export const models: Record<string, Module> = {
  mobius: model(
    'Möbius strip',
    ['r*cos(u)', 'w*sin(u/2)', 'r*sin(u)'],
    'w = 0.68*v\nr = 1.5+w*cos(u/2)',
    unit,
    '1',
  ),
  torusknot: model(
    'Trefoil tube',
    [
      '(2+cos(3*u))*cos(2*u)+0.2*cos(pi*v)*cos(2*u)',
      'sin(3*u)+0.2*sin(pi*v)',
      '(2+cos(3*u))*sin(2*u)+0.2*cos(pi*v)*sin(2*u)',
    ],
    '',
    twist,
    'X^2+Z^2',
    0,
  ),
  catenoid: model(
    'Catenoid',
    ['r*cos(u)', 'v*1.5', 'r*sin(u)'],
    'a = 0.65+0.25*t\nr = a*cosh(1.5*v/a)',
    unit,
    '1',
  ),
  helicoid: model(
    'Helicoid',
    ['1.8*v*cos(2*u)', '(u-pi)*0.55', '1.8*v*sin(2*u)'],
    '',
    twist,
    '1',
    0,
  ),
  saddle: model(
    'Hyperbolic paraboloid',
    ['a', '(a^2-b^2)/3', 'b'],
    'a = 0.6*(u-pi)\nb = 1.8*v',
    ['1', 't', '0', '0', '1', '0', '0', '0', '1'],
    'Y^2',
    0,
  ),
  ripple: model(
    'Wave field',
    ['a', '0', 'b'],
    'a=(u-pi)*0.7\nb=2*v',
    ['1', '0', '0', 't*sin(2*z)', '1', '0', '0', '0', '1'],
    'Y^2',
    0.45,
  ),
  shell: model(
    'Spherical harmonics',
    ['r*cos(u)*cos(b)', 'r*sin(b)', 'r*sin(u)*cos(b)'],
    'b=pi*v/2\nr=1.5+0.48*t*cos(4*u)*cos(b)^4',
    unit,
    'Y^2',
    1,
  ),
  sphere: model(
    'Anisotropic sphere',
    ['cos(u)*cos(b)', 'sin(b)', 'sin(u)*cos(b)'],
    'b=pi*v/2',
    ['1+t/2', '0', '0', '0', '1', '0', '0', '0', '1-t/2'],
    '1',
    0.9,
  ),
  enneper: model(
    'Enneper patch',
    ['a-a^3/3+a*b^2', 'a^2-b^2', 'b-b^3/3+b*a^2'],
    'a=(u-pi)*0.45\nb=v*1.4',
    twist,
    '1',
    0,
  ),
  toroidal: model(
    'Ring torus',
    ['r*cos(u)', '0.55*sin(pi*v)', 'r*sin(u)'],
    'r=1.5+0.55*cos(pi*v)',
    unit,
    '1',
  ),
}
export function compile(m: Module, columns: string[] = []) {
  if (
    m.format !== 'tensor-space.model/1' ||
    typeof m.name !== 'string' ||
    m.name.length > 80 ||
    typeof m.vars !== 'string' ||
    m.vars.length > 1000 ||
    !Array.isArray(m.surface) ||
    m.surface.length !== 3 ||
    !Array.isArray(m.tensor) ||
    m.tensor.length !== 9 ||
    !Number.isInteger(m.res) ||
    m.res < 8 ||
    m.res > 100 ||
    !Number.isFinite(m.t) ||
    Math.abs(m.t) > 2
  )
    throw Error('Invalid model. Check its format, geometry and resolution (8–100).')
  const names = ['u', 'v', 't', ...columns],
    reserved = ['pi', 'x', 'y', 'z', 'X', 'Y', 'Z']
  const lines = m.vars
    .split(/[;\n]/)
    .map((x) => x.trim())
    .filter(Boolean)
  if (lines.length > 16) throw Error('Use up to 16 named variables.')
  const vars = lines.map((line) => {
    const [key, value, ...extra] = line.split('=').map((x) => x.trim())
    if (
      !symbol.test(key) ||
      !value ||
      extra.length ||
      names.includes(key) ||
      reserved.includes(key) ||
      Object.hasOwn(funcs, key)
    )
      throw Error('Invalid variable definition: ' + line)
    const fn = expression(value, names)
    names.push(key)
    return { key, fn }
  })
  const surface = m.surface.map((s) => expression(s, names))
  names.push('x', 'y', 'z')
  const tensor = m.tensor.map((s) => expression(s, names))
  const density = expression(m.density, [...names, 'X', 'Y', 'Z'])
  return (u: number, v: number, point?: Point) => {
    const env: Context = { ...point?.data, u, v, t: m.t }
    for (const { key, fn } of vars) {
      env[key] = fn(env)
      if (!Number.isFinite(env[key])) throw Error('Undefined variable ' + key)
    }
    const p = point ?? (surface.map((f) => f(env)) as Point)
    ;[env.x, env.y, env.z] = p
    const q = [0, 1, 2].map(
      (i) =>
        tensor[i * 3](env) * p[0] + tensor[i * 3 + 1](env) * p[1] + tensor[i * 3 + 2](env) * p[2],
    ) as Point
    ;[env.X, env.Y, env.Z] = q
    const w = density(env)
    if (![...p, ...q, w].every((n) => Number.isFinite(n) && Math.abs(n) <= 1e9))
      throw Error(
        'Undefined or oversized value near u=' +
          u.toFixed(3) +
          ', v=' +
          v.toFixed(3) +
          '. Check denominators and domains.',
      )
    return { p, q, w }
  }
}
export function readPoints(raw: string): Point[] {
  const lines = raw
    .replace(/^\uFEFF/, '')
    .trim()
    .split(/\r?\n/)
  const first = lines[0].split(',').map((x) => x.trim())
  const header = first.every((h) => symbol.test(h)) ? first : []
  if (header.length) {
    if (new Set(header).size !== header.length || header.length < 3 || header.length > 24)
      throw Error('Use 3 to 24 unique column names.')
    lines.shift()
  }
  if (!lines.length || lines.length > 25000) throw Error('Use 1 to 25,000 rows.')
  return lines.map((l, i) => {
    const values = l.split(',').map((c) => c.trim())
    if (
      values.length !== (header.length || 3) ||
      values.some((v) => !v || !Number.isFinite(Number(v)))
    )
      throw Error('Expected ' + (header.length || 3) + ' numeric values on data row ' + (i + 1))
    const point = values.slice(0, 3).map(Number) as Point
    if (header.length > 3 || (header.length && header.join(',').toLowerCase() !== 'x,y,z'))
      point.data = Object.fromEntries(
        header.map((name, index) => ['col_' + name, Number(values[index])]),
      )
    return point
  })
}
export function sample(m: Module, points?: Point[]) {
  const fn = compile(m, Object.keys(points?.[0]?.data ?? {})),
    n = m.res
  const vertices = points
    ? points.map((p, i) => fn(i / Math.max(1, points.length - 1), 0, p))
    : Array.from({ length: (n + 1) ** 2 }, (_, i) =>
        fn((2 * Math.PI * (i % (n + 1))) / n, (2 * Math.floor(i / (n + 1))) / n - 1),
      )
  const faces: number[] = []
  let area = 0,
    integral = 0
  function face(i: number, j: number, k: number) {
    faces.push(i, j, k)
    const a = vertices[i],
      b = vertices[j],
      c = vertices[k]
    const [x, y, z] = b.q.map((v, t) => v - a.q[t]),
      [l, h, r] = c.q.map((v, t) => v - a.q[t])
    const size = Math.hypot(y * r - z * h, z * l - x * r, x * h - y * l) / 2
    area += size
    integral += (size * (a.w + b.w + c.w)) / 3
  }
  if (!points)
    for (let i = 0; i < n; i++)
      for (let j = 0; j < n; j++) {
        const k = i * (n + 1) + j
        face(k, k + 1, k + n + 1)
        face(k + 1, k + n + 2, k + n + 1)
      }
  else integral = vertices.reduce((s, a) => s + a.w, 0)
  return { vertices, faces, area, integral }
}
