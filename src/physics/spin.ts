// U = w I − i (x σx + y σy + z σz). Durations in units of π.
export type Pulse = { field: number[]; duration: number }
function experiment(title: string, tip: string, ...rows: number[][]) {
  return { title, tip, pulses: rows.map(([duration, ...field]) => ({ duration, field })) }
}
export const experiments = [
  experiment(
    'The 720° turn',
    'Stop at 2π. The arrow returns but the spinor changes sign. Compare the reference port at 4π.',
    [2, 1, 0, 0],
    [2, 1, 0, 0],
  ),
  experiment(
    'Time reversal',
    'The last two pulses undo the first two in reverse order. Try detuning the last pulse.',
    [0.5, 1, 0, 0],
    [0.75, 0, 1, 1],
    [0.75, 0, -1, -1],
    [0.5, -1, 0, 0],
  ),
  experiment(
    'Ramsey fringes',
    'Two quarter turns surround a wait in a Z field. Change the middle duration and compare the final probability.',
    [0.5, 0, 1, 0],
    [1, 0, 0, 1],
    [0.5, 0, -1, 0],
  ),
  experiment(
    'Off-resonant Rabi oscillations',
    'Turn Z down to zero. The drive can now take |0⟩ all the way to |1⟩.',
    [2, 1, 0, 1],
  ),
  experiment(
    'Order matters',
    'Swap the pulses. Compare the final arrows even when the Z probabilities coincide.',
    [0.5, 1, 0, 0],
    [0.5, 0, 1, 0],
  ),
]
export const duration = (ps: Pulse[]) => ps.reduce((a, p) => a + p.duration, 0)
export const inverse = (ps: Pulse[]) =>
  ps
    .slice()
    .reverse()
    .map((p) => ({ field: p.field.map((x) => -x), duration: p.duration }))
export function evolve(ps: Pulse[], time: number) {
  let w = 1,
    x = 0,
    y = 0,
    z = 0
  for (const { field, duration } of ps) {
    if (time <= 0) break
    const r = Math.hypot(...field),
      a = (Math.PI * Math.min(time, duration) * r) / 2
    time -= duration
    if (!r) continue
    const [i, j, k] = field.map((v) => (v * Math.sin(a)) / r),
      c = Math.cos(a)
    ;[w, x, y, z] = [
      c * w - i * x - j * y - k * z,
      i * w + c * x + j * z - k * y,
      j * w + c * y + k * x - i * z,
      k * w + c * z + i * y - j * x,
    ]
  }
  const state = [w, -z, y, -x] // Re α, Im α, Re β, Im β
  const rotation = [
    1 - 2 * (y * y + z * z),
    2 * (x * y - z * w),
    2 * (x * z + y * w),
    2 * (x * y + z * w),
    1 - 2 * (x * x + z * z),
    2 * (y * z - x * w),
    2 * (x * z - y * w),
    2 * (y * z + x * w),
    1 - 2 * (x * x + y * y),
  ]
  const unitary = [w, -y, z, x, y, w, x, -z, -z, -x, w, -y, -x, z, y, w] // Re₀, Re₁, Im₀, Im₁
  return {
    state,
    rotation,
    unitary,
    vector: [rotation[2], rotation[5], rotation[8]],
    excited: x * x + y * y,
    port: (1 + w) / 2,
  }
}
export function snapshot(ps: Pulse[], time: number) {
  const { unitary, rotation } = evolve(ps, time)
  const decimal = (x: number) => x.toFixed(12)
  const entries = unitary.map(
    (v, i) => 1 + Math.floor(i / 4) + ',' + (1 + (i % 4)) + '=' + decimal(v),
  )
  return [
    'SpinU = sheet(i:4,j:4;0;' + entries.join(';') + ')',
    'SpinR = matrix(' + rotation.map(decimal).join(',') + ')',
    'North = vector(0,0,1)',
    'Bloch = apply(SpinR,North)',
  ].join('\n')
}
