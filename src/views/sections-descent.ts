import { lab } from './lab-kit.ts'
import { descent } from '../tensorscript/c1/descent.ts'
import { descentExamples } from '../tensorscript/c1/descent-examples.ts'
import { cohomologyLean } from '../tensorscript/c1/cohomology-lean.ts'
type Report = ReturnType<typeof descent>
const label = (x: string[]) => '[' + x.join(', ') + ']'
function diagram(r: Report, n: number) {
  const positions = new Map(
    r.patches.map(({ name }, i) => {
      const a =
        (i * 2 * Math.PI) / r.patches.length - (r.patches.length === 2 ? Math.PI : Math.PI / 2)
      return [name, [340 + 245 * Math.cos(a), 180 + 128 * Math.sin(a)]]
    }),
  )
  const step = r.steps[n - 1]
  const prior = r.steps
    .slice(0, n)
    .reverse()
    .find((s) => s.solution)
  const lines = r.edges.map(({ name }, i) => {
    const [x, y] = positions.get(name[0])!,
      [u, v] = positions.get(name[1])!
    const color = i >= n ? '#49617a' : !r.steps[i].solution ? '#ffac68' : '#65dfce'
    return `<g data-edge="${i}" style="cursor:pointer"><title>Inspect seam ${name}</title>
<path d="M${x} ${y}L${u} ${v}" fill="none" stroke="${color}" stroke-width="${i === n - 1 ? 5 : 2}" stroke-dasharray="${i >= n ? '6 6' : 'none'}"/>
<rect x="${(x + u) / 2 - 23}" y="${(y + v) / 2 - 14}" width="46" height="28" rx="8" fill="#09172a" stroke="${color}"/>
<text x="${(x + u) / 2}" y="${(y + v) / 2 + 5}" fill="${color}">${name}</text></g>`
  })
  const nodes = r.patches.map((p) => {
    const [x, y] = positions.get(p.name)!
    const forced = p.name === r.seed || prior?.forced.includes(p.name)
    const v =
      prior?.solution?.slice(p.start, p.start + p.size) ?? (p.name === r.seed ? r.value : undefined)
    const color = p.name === r.seed ? '#ffd488' : forced ? '#69edce' : '#9db3ca'
    const text = v ? label(v) : '· · ·'
    return `<g transform="translate(${x} ${y})"><title>${p.name} ${text}</title>
<rect x="-78" y="-39" width="156" height="78" rx="12" fill="#10243b" stroke="${color}" stroke-width="2"/>
<text y="-15" fill="${color}" font-size="14">${p.name} · ${p.name === r.seed ? 'seed' : forced ? 'forced' : 'free'}</text>
<text y="13" fill="white" font-size="16">${text.length > 16 ? text.slice(0, 14) + '…' : text}</text>
${
  v && v.length <= 4
    ? v
        .map((s, i) => {
          const [a, b = 1] = s.split('/').map(Number)
          const h = 25 * Math.tanh(a / b)
          return `<rect x="${(i - v.length / 2) * 32 + 16 + Math.min(h / 2, 0)}" y="23" height="5" width="${Math.abs(h / 2)}" rx="2" fill="${h < 0 ? '#ffae72' : '#63e0d4'}"/>`
        })
        .join('')
    : ''
}</g>`
  })
  return `<svg viewBox="0 0 680 360" aria-label="Patch values after ${n} seams"><g text-anchor="middle">${lines.join('')}${nodes.join('')}</g></svg>`
}
const html = `<style>
#descentLab .kit{container-type:inline-size;overflow-wrap:anywhere}
#descentLab .pair{display:grid;grid-template-columns:minmax(0,1.65fr) minmax(0,1fr);gap:14px}
#descentLab article{background:#0b192a;border:1px solid #2a425b;border-radius:12px;padding:12px;min-width:0}
#descentLab [data-plot]{background:radial-gradient(#27405a 1px,transparent 1px) 0 0/20px 20px,#071323;border-radius:9px}
#descentLab svg{width:100%;display:block}
#descentLab [data-state]{padding:12px;background:#11323b;color:#8ae9d5;border-radius:8px;line-height:1.6}
#descentLab [data-state].fail,#descentLab [data-error]{color:#ffbf83}
#descentLab [data-state].fail{background:#392921}
#descentLab [data-seed]{background:#061322;color:white;border:1px solid #43778b;padding:8px;min-width:70px;flex:1}
#descentLab [data-step]{flex:1;min-width:90px}
#descentLab textarea{width:100%;box-sizing:border-box;font:14px monospace}
#descentLab pre{overflow:auto}
#descentLab .controls{margin:8px 0}
@container(max-width:720px){#descentLab .pair{grid-template-columns:minmax(0,1fr)}}
</style>
<div class="controls"><select data-ex aria-label="Sheaf examples">${descentExamples.map((e, i) => `<option value="${i}">${e.title}</option>`).join('')}<option disabled value="">Custom</option></select><button data-reset>Reset</button><strong data-type></strong><button data-c1>Full complex ↗</button><button data-test>Extension test ↗</button></div>
<div data-error role="alert"></div>
<div class="pair"><article>
<div class="controls"><strong data-origin></strong><input data-seed aria-label="Seed coordinates"><button data-apply>Set seed</button></div>
<div data-plot></div>
<div class="controls"><button data-go>▶ Propagate</button><input data-step type="range" min="0" step="1" aria-label="Seams enforced"><button data-next>Next seam →</button></div>
<div data-state role="status"></div><pre data-values></pre>
<small>Free values show one choice. Bars show signs and compressed magnitudes. Select a seam to inspect that step.</small>
</article>
<article><strong data-dim></strong><p data-order></p><div data-basis class="controls"></div>
<small>Probe a global basis vector by fixing its seed coordinates.</small>
<h3>TensorScript</h3>
<textarea data-code rows="10" spellcheck="false" aria-label="Sheaf source"></textarea>
<div class="controls"><button data-run>Run</button><button data-revert>Revert</button><button data-json>Report JSON</button><button data-lean>Lean frames</button></div>
<details><summary>Reading the maps</summary><p>AB compares the images of A and B under its two matrices. Use commas between columns and semicolons between rows. ABC lists maps from AB, AC and BC. Paths from each patch to ABC must agree.</p><p>For the tensor square, read four entries in row order. Reflecting the second axis changes the sign of both mixed entries.</p></details>
</article></div>`
export function descentUI(toC1: (s: string, k: number) => void) {
  const { root, q, open, play, stop } = lab(
    'descentLab',
    'Sheaves · local systems and descent',
    html,
    1140,
  )
  const el = (k: string) => q('[data-' + k + ']')
  let source = '',
    r: Report,
    n = 0,
    preset = 0
  function pause() {
    stop()
    el('go').textContent = '▶ Propagate'
  }
  function show(i: number) {
    n = i
    el('step').value = String(n)
    el('next').disabled = n === r.steps.length
    el('test').disabled = !n
    el('plot').innerHTML = diagram(r, n)
    const s = r.steps[n - 1]
    el('state').className = s && !s.solution ? 'fail' : ''
    el('state').textContent = !s
      ? 'Start at ' + r.seed + '. Propagate to impose one seam at a time.'
      : n +
        '/' +
        r.steps.length +
        ' · ' +
        s.seam +
        ' · ' +
        (!s.solution
          ? 'Blocked. The detector pairs to ' +
            s.pairing +
            ' instead of 0. Showing the last consistent values.'
          : (n === r.steps.length ? 'Global section found. ' : 'Compatible so far. ') +
            (s.freedom.length
              ? s.freedom.length + ' free directions remain.'
              : 'The seed determines every patch.'))
    el('values').textContent = !s
      ? ''
      : s.solution
        ? r.patches
            .map((p) => p.name + '  ' + label(s.solution!.slice(p.start, p.start + p.size)))
            .join('\n')
        : 'Detector on the reduced equations\n' + label(s.detector!)
  }
  function run(text: string) {
    const next = descent(text)
    pause()
    source = text
    r = next
    el('ex').value = String(descentExamples.findIndex((e) => e.source === text)).replace('-1', '')
    el('code').value = text
    el('type').textContent =
      (r.localSystem ? 'Local system' : 'Cellular sheaf') + ' · Betti ' + label(r.betti.map(String))
    el('origin').textContent = 'Seed · ' + r.seed
    el('seed').value = r.value.join(',')
    el('step').setAttribute('max', String(r.steps.length))
    el('dim').textContent = 'Global sections · dimension ' + r.basis.length
    el('order').textContent =
      'Full diagram · ' + r.patches.map((p) => p.name + ' (' + p.size + ')').join(' · ')
    el('basis').innerHTML =
      r.basis.map((v, i) => `<button data-v="${i}">s${i + 1} ${label(v)}</button>`).join('') ||
      'Only zero survives.'
    show(0)
  }
  function attempt(f: () => void, draft = false) {
    pause()
    try {
      el('error').textContent = ''
      if (!draft && el('code').value !== source)
        throw Error('Run or revert the TensorScript draft first.')
      f()
    } catch (e) {
      el('error').textContent = String(e)
      el('ex').value = String(descentExamples.findIndex((e) => e.source === source)).replace(
        '-1',
        '',
      )
    }
  }
  function seed(v: string) {
    run(source.replace(/^[ \t]*seed .*$/m, () => 'seed ' + r.seed + ' = ' + v))
    show(r.steps.length)
  }
  el('basis').onclick = (e) => {
    const i = (e.target as HTMLElement).dataset.v
    if (i)
      attempt(() => {
        const p = r.patches.find((a) => a.name === r.seed)!
        seed(r.basis[+i].slice(p.start, p.start + p.size).join(','))
      })
  }
  el('plot').onclick = (e) => {
    const edge = (e.target as Element).closest('[data-edge]')?.getAttribute('data-edge')
    if (edge) attempt(() => show(+edge + 1))
  }
  el('ex').onchange = () =>
    attempt(() => {
      preset = +el('ex').value
      run(descentExamples[preset].source)
    })
  el('step').oninput = () => {
    pause()
    show(+el('step').value)
  }
  el('next').onclick = () => {
    pause()
    show(n + 1)
  }
  el('go').onclick = () => {
    if (el('go').textContent === 'Pause') {
      pause()
      return
    }
    if (n === r.steps.length) show(0)
    el('go').textContent = 'Pause'
    let time = 0
    play((dt) => {
      time += dt
      if (time >= 950) {
        time = 0
        show(n + 1)
        if (n === r.steps.length || !r.steps[n - 1].solution) {
          pause()
          return false
        }
      }
      return true
    })
  }
  el('apply').onclick = () => attempt(() => seed(el('seed').value))
  el('seed').onkeydown = (e) => {
    if (e.key === 'Enter') el('apply').click()
  }
  el('reset').onclick = () => attempt(() => run(descentExamples[preset].source))
  el('run').onclick = () => attempt(() => run(el('code').value), true)
  el('revert').onclick = () => attempt(() => run(source), true)
  el('c1').onclick = () => attempt(() => toC1(r.complexSource, 0))
  el('test').onclick = () => attempt(() => toC1(r.steps[n - 1].reduced, 1))
  for (const ext of ['json', 'lean'])
    el(ext).onclick = () =>
      attempt(() => {
        const a = document.createElement('a')
        a.href = URL.createObjectURL(
          new Blob(
            [
              ext === 'json'
                ? JSON.stringify({ source, ...r }, null, 2)
                : cohomologyLean(r.complexSource),
            ],
            { type: 'text/plain' },
          ),
        )
        a.download = 'Descent.' + ext
        a.click()
        setTimeout(() => URL.revokeObjectURL(a.href), 1000)
      })
  run(descentExamples[0].source)
  return {
    open,
    inspect: (text: string) => {
      if (el('code').value !== source)
        throw Error('Run or revert the Sheaves draft before importing.')
      run(text)
      show(r.steps.length)
      open()
    },
  }
}
