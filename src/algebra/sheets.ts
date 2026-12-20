// Row-major T[w,z,y,x]. Each positive edge is visited once.
export type Seam = 'open' | 'wrap' | 'flip'
export const cell = (x: number, y: number, z: number, w: number) => x + 4 * y + 16 * z + 64 * w
export const coords = (i: number) => [1, 4, 16, 64].map((s) => Math.floor(i / s) % 4)
export function edges(seam: Seam, dimensions: number) {
  const links: number[][] = []
  for (let i = 0; i < 256; i++) {
    const p = coords(i)
    for (let axis = 0; axis < dimensions; axis++) {
      const q = p.slice()
      q[axis]++
      if (q[axis] === 4) {
        if (axis !== 0 || seam === 'open') continue
        q[0] = 0
        if (seam === 'flip') q[1] = 3 - q[1]
      }
      links.push([i, cell(q[0], q[1], q[2], q[3])])
    }
  }
  return links
}
export function diffuse(values: number[], links: number[][], rate: number) {
  if (!Number.isFinite(rate) || rate < 0 || rate > 1 / 8) throw Error('Step must lie in [0,1/8].')
  const next = values.slice()
  for (const [i, j] of links) {
    const flux = rate * (values[i] - values[j])
    next[i] -= flux
    next[j] += flux
  }
  return next
}
export function sheetSource(values: number[]) {
  if (values.length !== 256 || !values.every(Number.isFinite))
    throw Error('Expected 256 finite entries.')
  return (
    '# Discrete scalar samples T[w,z,y,x]. Each slot labels four sites.\nframe Sites(a,b,c,d) +\nT = tensor(Sites* Sites* Sites* Sites*; 1; ' +
    values.join(',') +
    ')'
  )
}
