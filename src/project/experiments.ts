import { checkScan, parameterSource, type Scan, type Sample } from '../tensorscript/discovery.ts'
import { check, text } from './archive.ts'
export type Axis = Pick<Scan, 'parameter' | 'start' | 'end' | 'count'>
export type Experiment = {
  scan: Scan
  y?: Axis
  row: number
  index: number
  measure: string
  name: string
  parent: number
  evidence: string
}
export const phaseExample: Scan = {
  source: 'p = scalar(0)\nq = scalar(0)\nA = matrix(p,q,0,q,p,0,0,0,1)',
  target: 'A',
  parameter: 'p.1',
  clock: 0,
  start: -2,
  end: 2,
  count: 33,
  tolerance: 1e-10,
}
export const vertical: Axis = { parameter: 'q.1', start: -2, end: 2, count: 33 }
export function validateAxes(scan: Scan, y?: Axis) {
  checkScan(scan)
  parameterSource(scan, scan.start)
  if (y !== undefined) {
    check(
      y && typeof y === 'object' && y.parameter !== scan.parameter,
      'Choose different horizontal and vertical inputs.',
    )
    const other = checkScan({
      ...scan,
      parameter: y.parameter,
      start: y.start,
      end: y.end,
      count: y.count,
    })
    parameterSource(other, other.start)
    check(
      scan.count <= 101 && y.count <= 101,
      'Use at most 101 samples on each axis of a phase diagram.',
    )
  }
}
export function coordinate(axis: Axis, i: number) {
  return i === axis.count - 1
    ? axis.end
    : axis.start + ((axis.end - axis.start) * i) / (axis.count - 1)
}
export function slice(scan: Scan, y: Axis | undefined, row: number): Scan {
  if (!y) return scan
  const value = coordinate(y, row)
  return y.parameter === 't'
    ? { ...scan, clock: value }
    : { ...scan, source: parameterSource({ ...scan, parameter: y.parameter }, value) }
}
export function evidence(sample: Sample) {
  return JSON.stringify(sample.reading ?? { error: sample.error })
}
export function validateExperiments(raw: unknown) {
  check(Array.isArray(raw) && raw.length <= 64, 'Store at most 64 experiments.')
  return raw.map((r: Experiment, i) => {
    check(r && typeof r === 'object', 'Invalid experiment.')
    validateAxes(r.scan, r.y)
    check(
      Number.isInteger(r.row) &&
        r.row >= 0 &&
        r.row < (r.y?.count ?? 1) &&
        Number.isInteger(r.index) &&
        r.index >= 0 &&
        r.index < r.scan.count,
      'Sample outside experiment.',
    )
    check(
      Number.isInteger(r.parent) && r.parent >= 0 && r.parent <= i,
      'Invalid experiment parent.',
    )
    text(r.name, 80)
    text(r.measure, 32)
    text(r.evidence, 4096)
    return structuredClone(r)
  })
}
