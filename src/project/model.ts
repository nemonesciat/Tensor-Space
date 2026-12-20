import { sample, type Module, type Point } from '../algebra/model.ts'
import { check } from './archive.ts'
export function modelData(model: Module, points?: Point[]) {
  return { model, rows: points?.map((p) => ({ xyz: [...p], data: p.data })) }
}
export function readModel({ model, rows }: ReturnType<typeof modelData>) {
  if (rows !== undefined) check(Array.isArray(rows) && rows.length > 0 && rows.length <= 25000)
  const columns = Object.keys(rows?.[0]?.data ?? {})
  check(columns.length <= 24 && columns.every((c) => /^col_[A-Za-z_]\w*$/.test(c)))
  const points = rows?.map(({ xyz, data }) => {
    check(Array.isArray(xyz) && xyz.length === 3 && xyz.every(Number.isFinite))
    check(
      Object.keys(data ?? {}).length === columns.length &&
        columns.every((k) => Number.isFinite(data?.[k])),
    )
    const p = xyz.slice() as Point
    if (data) p.data = data
    return p
  })
  sample(model, points)
  return { model, points }
}
