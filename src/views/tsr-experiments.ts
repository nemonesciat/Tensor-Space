import { experiments } from '../tensorscript/experiments.ts'
export const lessons: Record<keyof typeof experiments, [string, string]> = {
  'nested-jacobi': [
    'J',
    'Expand J and compare first, second and third. Change sub to add in bracket and run again.',
  ],
  einstein: [
    'twoG',
    'Inspect the last diagonal entry of 2G. Follow the contraction that computes scalar curvature from the supplied Ricci data.',
  ],
  'lattice-cost': [
    'ab',
    'The composite has determinant 60. Compare cost2, cost3 and cost5 with the sums along the two maps.',
  ],
  probe: [
    'value',
    'Follow the vector and covector through the fields of Probe. Swap them at construction to see the type check.',
  ],
}

export function mountExperiments(
  choose: HTMLSelectElement,
  restore: HTMLButtonElement,
  source: HTMLTextAreaElement,
  run: () => void,
  select: (key: string, hint: string) => void,
) {
  let draft: string | undefined
  choose.onchange = () => {
    if (!choose.value) return
    const id = choose.value as keyof typeof experiments
    choose.value = ''
    draft ??= source.value
    restore.disabled = false
    source.value = experiments[id]
    run()
    select(...lessons[id])
  }
  restore.onclick = () => {
    if (draft === undefined) return
    source.value = draft
    draft = undefined
    restore.disabled = true
    run()
  }
}
