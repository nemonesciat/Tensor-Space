// Ultrastatic product spacetime. Integrate spatial unit-speed geodesics and
// the transverse Jacobi equation in a parallel orthonormal frame.
export type Lens = { strength: number; width: number; offset: number }
export function metric(p: Lens, x: number, y: number) {
  const r = x * x + (y - p.offset) ** 2,
    s = p.width ** 2
  const phi = p.strength * Math.exp(-r / (2 * s)),
    speed = Math.exp(-phi)
  return {
    speed,
    g: Math.exp(2 * phi),
    gx: (-x * phi) / s,
    gy: (-(y - p.offset) * phi) / s,
    K: (speed * speed * phi * (2 - r / s)) / s,
  }
}
export function ray(p: Lens, height: number, angle: number, steps = 220) {
  let state = [-3, height, angle, 0, 1]
  const points = [state],
    dt = 8 / steps
  function derivative([x, y, a, j, v]: number[]) {
    const { speed, gx, gy, K } = metric(p, x, y),
      u = speed * Math.cos(a),
      w = speed * Math.sin(a)
    return [u, w, u * gy - w * gx, v, -K * j]
  }
  for (let i = 0; i < steps; i++) {
    const k = derivative(state),
      mid = state.map((v, j) => v + (dt * k[j]) / 2),
      m = derivative(mid)
    state = state.map((v, j) => v + dt * m[j])
    points.push(state)
  }
  return points
}
export function screen(path: number[][]) {
  for (let i = 1; i < path.length; i++) {
    const [x, y] = path[i],
      [a, b] = path[i - 1]
    if (x >= 3 && a < 3) return b + ((y - b) * (3 - a)) / (x - a)
  }
  return undefined
}
export function metricCode(p: Lens, x: number, y: number) {
  const { g, K } = metric(p, x, y)
  return (
    'Metric = sheet(i:4,j:4;0;1,1=-1;2,2=' +
    g.toFixed(10) +
    ';3,3=' +
    g.toFixed(10) +
    ';4,4=1)\nCurvature = scalar(' +
    K.toFixed(10) +
    ')'
  )
}
