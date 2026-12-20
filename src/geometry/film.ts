import { compileFields, filmSampler } from '../tensorscript/fields/calculus.ts'
export const shapes = ['Round wire', 'Rippled wire', 'Square saddle', 'Twisted ribbon']
export const forms = ['-y,x+x*z,0', '-y,x,0', '2*x,2*y,2*z', '0,0,x*y']
export function initialFilm() {
  return {
    shape: 0,
    h: 1,
    n: 12,
    sign: 1,
    alpha: forms[0],
    sigma: '0',
    yaw: -0.65,
    tilt: 0.55,
    zoom: 1,
    u: 0.35,
    v: 0.2,
  }
}
export type Film = ReturnType<typeof initialFilm>
export function filmSource(s: Film) {
  if (
    ![s.h, s.yaw, s.zoom, s.tilt, s.u, s.v].every(Number.isFinite) ||
    Math.abs(s.h) > 2 ||
    s.zoom < 0.3 ||
    s.zoom > 5 ||
    Math.abs(s.tilt) > 1.55 ||
    Math.abs(s.yaw) > 1e6 ||
    Math.max(Math.abs(s.u), Math.abs(s.v)) > 1 ||
    !Number.isInteger(s.shape) ||
    s.shape < 0 ||
    s.shape >= shapes.length ||
    ![1, -1].includes(s.sign) ||
    !Number.isInteger(s.n) ||
    s.n < 2 ||
    s.n > 32
  )
    throw Error('Invalid film settings.')
  if ([s.alpha, s.sigma].some((x) => typeof x !== 'string' || x.length > 200 || /[#;\r\n]/.test(x)))
    throw Error('Use a single expression row up to 200 characters.')
  const disk = s.shape < 2,
    h = '(' + s.h + ')'
  const xyz = [
    'u; v; ' + h + '*(1-u^2-v^2)',
    'u; v; 0.36*(u^2-v^2)+' + h + '*(1-u^2-v^2)',
    'u; v; 0.45*u*v+' + h + '*(1-u^2)*(1-v^2)',
    'u; 0.6*v*cos(1.3*u); 0.6*v*sin(1.3*u)+' + h + '*(1-u^2)*(1-v^2)',
  ][s.shape]
  return [
    'chart Cartesian(x,y,z)',
    'alpha = form1(' + s.alpha + ')',
    'beta = d(alpha)',
    'surface alpha beta (' +
      (disk ? 'disk' : 'square') +
      ',' +
      s.n +
      ',' +
      s.sign +
      '; ' +
      xyz +
      '; ' +
      s.sigma +
      ')',
  ].join('\n')
}
export function studyFilm(s: Film) {
  const source = filmSource(s),
    p = compileFields(source),
    probe = filmSampler(p),
    disk = s.shape < 2
  if (disk && Math.hypot(s.u, s.v) > 1.000001) throw Error('Probe outside the disk.')
  const m = disk ? 12 : 22,
    k = disk ? 48 : 22
  function sample(i: number, j: number) {
    const t = (2 * Math.PI * j) / k,
      u = disk ? (i / m) * Math.cos(t) : (2 * i) / m - 1,
      v = disk ? (i / m) * Math.sin(t) : (2 * j) / k - 1
    return { u, v, ...probe(u, v) }
  }
  const rows = Array.from({ length: m + 1 }, (_, i) =>
    Array.from({ length: k + 1 }, (_, j) => sample(i, j)),
  )
  const cells = []
  for (let i = 0; i < m; i++)
    for (let j = 0; j < k; j++) {
      const pts = [rows[i][j], rows[i + 1][j], rows[i + 1][j + 1], rows[i][j + 1]]
      cells.push({ pts, sample: sample(i + 0.5, j + 0.5) })
    }
  const rim = disk
    ? rows[m].slice(0, k)
    : [
        ...rows.slice(0, m).map((r) => r[0]),
        ...rows[m].slice(0, k),
        ...rows
          .slice(1)
          .reverse()
          .map((r) => r[k]),
        ...rows[0].slice(1).reverse(),
      ]
  if (s.sign < 0) rim.reverse()
  return { source, probe, cells, rim, result: p.film!, center: probe(0, 0) }
}
export type Study = ReturnType<typeof studyFilm>
