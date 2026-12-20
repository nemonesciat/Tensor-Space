import { surgeryTrace, surgeryLean } from '../tensorscript/proofs/surgery.ts'
import type { flow } from '../tensorscript/fields/flow.ts'
type Run = ReturnType<typeof flow>
const names = ['Parent S³', 'Neck', 'Cut & cap', 'Left S³', 'Right S³', 'Reflection', 'Reconstruct']
export const proofPanel = `<section data-proof hidden>
<b>Proof workspace</b>　<small>Select a step to inspect its evidence. Dashed gold marks a conditional conclusion.</small>
<div class="proofRoute">
<svg viewBox="0 0 500 100" preserveAspectRatio="none" aria-hidden="true">
<path d="M50 50 H250 L350 25 M250 50 L350 75 M350 25 H450 M350 75 L450 25 M350 25 L450 75 M350 75 H450" fill="none" stroke="#6edbd1" stroke-width="1.6"/>
<path d="M250 50 V98 H450 V75" fill="none" stroke="#ffc469" stroke-dasharray="5 3"/></svg>
${names.map((name, i) => '<button data-node="' + i + '" style="grid-column:' + [1, 2, 3, 4, 4, 5, 5][i] + ';grid-row:' + ['1/3', '1/3', '1/3', '1', '2', '1', '2'][i] + '">' + name + '</button>').join('')}
</div>
<p data-step></p><div class="controls"><button data-trace>Save proof trace</button><button data-claim>Export Surgery.lean</button><small>Run Lean separately · finite samples and a conditional implication</small></div></section>`
export function proofRoute(
  panel: HTMLElement,
  select: (step: number) => void,
  download: (name: string, s: string) => void,
) {
  const buttons = Array.from(panel.querySelectorAll<HTMLButtonElement>('[data-node]'))
  buttons.forEach((b, i) => (b.onclick = () => select(i)))
  function show(data: Run, active: number) {
    panel.hidden = !data.branches
    if (panel.hidden) return
    const trace = surgeryTrace(data),
      step = trace[active]
    buttons.forEach((b, i) => {
      b.classList.toggle('on', i === active)
      b.classList.toggle('prerequisite', step.parents.includes(trace[i].id))
      b.setAttribute('aria-pressed', String(i === active))
    })
    panel.querySelector('[data-step]')!.textContent =
      step.status.toUpperCase() +
      ' · ' +
      step.detail +
      (step.parents.length ? '  Requires ' + step.parents.join(' + ') + '.' : '')
    panel.querySelector<HTMLButtonElement>('[data-trace]')!.onclick = () =>
      download('surgery.json', JSON.stringify(trace, null, 2))
    panel.querySelector<HTMLButtonElement>('[data-claim]')!.onclick = () =>
      download('Surgery.lean', surgeryLean(data))
  }
  return show
}
