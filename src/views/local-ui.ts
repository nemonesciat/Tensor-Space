import { lab } from './lab-kit.ts'
import { localPlot } from './local-plot.ts'
import { fieldPatch, localPlan, surfacePatch } from '../tensorscript/fields/local.ts'

const html = `<div class="controls"><strong data-title>Local frame</strong><button data-camera>Reset camera</button><label><input data-plane type="checkbox" checked>Linearization</label></div>
<canvas data-patch aria-label="Local mapped grid and linearization" style="width:100%;height:auto;aspect-ratio:72/41;touch-action:none;background:radial-gradient(#16304b,#070e19);border-radius:10px;cursor:grab"></canvas>
<small>Drag to orbit · blue and teal show the mapped grid · dashed gold shows J h. The camera follows the local basis.</small>
<div class="controls"><label>Radius <input type="range" min="-4" max="0" step=".01" data-radius></label><output data-size></output></div>
<strong data-rank></strong><pre data-jac style="white-space:pre-wrap"></pre>`
export const localInset =
  html +
  '<div class="controls"><button data-pop>↗ Local window</button><button data-fold>Compare fold</button><button data-follow>Follow sphere</button></div>'
const fmt = (x: number) => String(+x.toPrecision(5))
const fold = 'local Fold\nmap = field(x;y^2;0)\npoint = probe(0,0)\nradius = 0.25'
export function localUI(
  inset: HTMLElement,
  setSphere: (time: number, lon: number, lat: number) => void,
) {
  const { root, open, q, panel } = lab(
    'localLab',
    'Local fields · Jacobian neighborhood',
    html +
      `
 <div class="controls"><button data-follow>Follow sphere</button><button data-fold>Fold</button><button data-saddle>Saddle</button><button data-run class="prep">Run</button><button data-save>Save .tsr</button></div>
 <textarea data-code aria-label="Local TensorScript" style="width:100%;box-sizing:border-box;height:105px;font:14px/1.55 Consolas,monospace" spellcheck="false"></textarea>
 <small>field(X;Y;Z) accepts three components in x,y. The probe uses field coordinates or sphere degrees. Radius is input half-width, in radians for the sphere.</small><p data-error role="status"></p>`,
    650,
  )
  const code = q<HTMLTextAreaElement>('[data-code]'),
    note = q('[data-error]')
  let sphere = { time: 0, lon: 15, lat: 22 },
    radius = 0.02,
    custom: ReturnType<typeof localPlan> | undefined,
    draft = false
  const panes = [inset, root].map((node) => {
    const get = (k: string) => node.querySelector<HTMLInputElement>('[data-' + k + ']')!
    const plot = localPlot(node.querySelector<HTMLCanvasElement>('[data-patch]')!)
    get('camera').onclick = plot.reset
    get('plane').onchange = () => plot.plane(get('plane').checked)
    get('radius').oninput = () => {
      radius = 10 ** Number(get('radius').value)
      render()
    }
    get('follow').onclick = () => {
      custom = undefined
      draft = false
      radius = 0.02
      render()
    }
    get('fold').onclick = () => {
      open()
      run(fold)
    }
    return { get, plot }
  })
  function render() {
    const { time, lon, lat } = sphere
    const plan = custom
    if (!draft)
      code.value = plan?.formula
        ? 'local ' +
          plan.name +
          '\nmap = field(' +
          plan.formula.join(';') +
          ')\npoint = probe(' +
          plan.x +
          ',' +
          plan.y +
          ')\nradius = ' +
          radius
        : 'local Material\nmap = eversion(' +
          time +
          ')\npoint = probe(' +
          lon +
          ',' +
          lat +
          ')\nradius = ' +
          radius
    try {
      const p = plan?.formula
        ? fieldPatch(plan.formula, plan.x, plan.y, radius)
        : surfacePatch(time, lon, lat, radius)
      if (!draft) note.textContent = ''
      for (const { get, plot } of panes) {
        get('patch').hidden = false
        get('title').textContent = plan
          ? 'Field · ' + plan.name
          : 'Local sheet · ' + fmt(lon) + '°, ' + fmt(lat) + '°'
        get('radius').value = String(Math.log10(radius))
        get('size').textContent = fmt(radius) + (plan ? '' : ' rad')
        get('rank').textContent =
          'Rank ' + p.rank + ' / 2 · ' + (p.rank === 2 ? 'regular at probe' : 'rank loss at probe')
        get('rank').style.color = p.rank === 2 ? '#65e9d1' : '#ffae78'
        get('jac').textContent =
          'σ max ' +
          fmt(p.max) +
          '   σ min ' +
          fmt(p.min) +
          '   max error ' +
          fmt(p.error) +
          '\nJ₁  ' +
          p.u.map(fmt).join('   ') +
          '\nJ₂  ' +
          p.v.map(fmt).join('   ')
        plot.render(p)
      }
    } catch (e) {
      note.textContent = String(e)
      for (const { get } of panes) {
        get('patch').hidden = true
        get('rank').textContent = String(e)
        get('jac').textContent = ''
      }
    }
  }
  function run(text: string) {
    try {
      const p = localPlan(text)
      if (p.formula) fieldPatch(p.formula, p.x, p.y, p.r)
      else setSphere(p.time!, p.x, p.y)
      custom = p.formula ? p : undefined
      radius = p.r
      draft = false
      render()
    } catch (e) {
      note.textContent = String(e)
    }
  }
  inset.querySelector<HTMLButtonElement>('[data-pop]')!.onclick = () => {
    open()
    render()
  }
  q('[data-run]').onclick = () => run(code.value)
  q('[data-saddle]').onclick = () =>
    run('local Saddle\nmap = field(x;y;x^2-y^2)\npoint = probe(0,0)\nradius = 0.65')
  code.oninput = () => {
    draft = true
    note.textContent = 'Draft · Run to apply. The charts show the last applied map.'
  }
  code.onkeydown = (e) => {
    if (e.ctrlKey && e.key === 'Enter') run(code.value)
  }
  q('[data-save]').onclick = () => {
    const link = document.createElement('a')
    link.download = 'local.tsr'
    link.href = URL.createObjectURL(new Blob([code.value], { type: 'text/plain' }))
    link.click()
    setTimeout(() => URL.revokeObjectURL(link.href), 1000)
  }
  document.getElementById('bench')!.addEventListener('local-workshop', (e) => {
    if (e instanceof CustomEvent) {
      open()
      run(e.detail)
    }
  })
  document.getElementById('labMenu')!.addEventListener('change', () => {
    if (!panel.hidden) render()
  })
  render()
  return (time: number, lon: number, lat: number, force = false) => {
    sphere = { time, lon, lat }
    if (force) custom = undefined
    if (!custom) render()
  }
}
