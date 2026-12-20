import { experiments } from '../tensorscript/experiments.ts'
export const lessons: Record<keyof typeof experiments, [string, string]> = {
  recurrent: ['nextX', 'Open Recurrent system in the Definition explorer. Press Next twice.'],
  'memory-angle': [
    'nextZ',
    'Inspect the first column of nextZ and nextY. The assertions are for this input only.',
  ],
  dissect: [
    'Along',
    'Slot 2 along (1,2,−1). Divide Along and Across by d = 6. Compare Total with Scaled, then inspect Mixed.',
  ],
  'field-hessian': [
    'H',
    'Compare H with jacobian(G), L with div(G), and C with zero. Drag the probe to compare centered differences.',
  ],
  'field-flow': [
    'F',
    'Drag the probe. Choose D and compare the x,x derivative with a centered slope as you reduce h.',
  ],
  film: [
    'beta',
    'Change the film height, keeping the circular rim fixed. Compare area and circulation.',
  ],
  stokes: ['beta', 'Compare numerical circulation and flux. The exact checks concern curl and d².'],
  'field-forms': [
    'omega',
    'Compare the three components of beta. Their signed derivatives give 2 − 3 + 1 = 0.',
  ],
  'field-metric': [
    'change',
    'Choose change to differentiate g along u. Compare the two off-diagonal entries of H.',
  ],
  'symbolic-jacobi': [
    'J',
    'Follow the twelve signed words. Replace sub with add in bracket to watch the cancellation fail.',
  ],
  'symbolic-leibniz': [
    'left',
    'The bracket acts on a product. Subtract the two routes, then inspect the opposite terms.',
  ],
  dimension: [
    'actual',
    'Each tile is Rⁱʲᵢⱼ for a fixed pair (i,j). Compare dimensions, then replace sub with add in alternating. What changes on the diagonal?',
  ],
  'dual-composition': [
    'left',
    'Pull f back along B, then A. Compare the direct route. Try changing f from W* to U* while keeping both dimensions equal.',
  ],
  'trace-free': [
    'spacePart',
    'Compare plane and spacePart. Both nA − tr(A)I matrices have trace zero. Expand the calls to compare their identities.',
  ],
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
