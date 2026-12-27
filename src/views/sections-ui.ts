import { lab, type Insert } from './lab-kit.ts'
import { sections, sectionSource, type SectionSystem } from '../tensorscript/c1/sections.ts'
import { sectionExamples } from '../tensorscript/c1/section-examples.ts'
import { cohomologyLean } from '../tensorscript/c1/cohomology-lean.ts'
import { sectionPlot, type Point } from './sections-plot.ts'

const html = `<style>
#sectionLab .experiment{container-type:inline-size;overflow-wrap:anywhere}
#sectionLab [hidden]{display:none!important}
#sectionLab .sGrid button{white-space:normal;overflow-wrap:anywhere}
#sectionLab input[type=text]{padding:8px;color:#e2edf8;background:#081321;border:1px solid #38566d;border-radius:6px}
#sectionLab .sGrid{display:grid;grid-template-columns:minmax(0,1.75fr) minmax(300px,1fr);gap:16px}
#sectionLab .sGrid>div{min-width:0}
#sectionLab svg{display:block;width:100%;touch-action:none;user-select:none;background:radial-gradient(#243d54 1px,transparent 1px) 0 0/18px 18px,#081321;border:1px solid #28445c;border-radius:10px}
#sectionLab [data-summary]{display:flex;gap:16px;flex-wrap:wrap;padding:12px;background:#102738;border-radius:8px}
#sectionLab strong{color:#70ebd5}
#sectionLab [data-note],#sectionLab .fail{color:#ffc27d}
#sectionLab [data-list] div{display:flex;align-items:center;gap:6px;margin:4px 0}
#sectionLab [data-list] button{flex:1;text-align:left}
#sectionLab input[type=text],#sectionLab textarea{width:100%;box-sizing:border-box;font:14px monospace}
#sectionLab pre{overflow:auto;max-height:160px}
#sectionLab .controls{margin:8px 0}
@container(max-width:790px){#sectionLab .sGrid{grid-template-columns:1fr}}
</style>
<div class="controls"><select data-ex aria-label="Section experiment">${sectionExamples.map((e, i) => `<option value="${i}">${e.title}</option>`).join('')}<option value="" disabled>Custom</option></select>
<button data-reset>Reload example</button><button data-new>New</button><button data-undo>Undo</button>
<button data-cover>Cover refinement ↗</button><button data-c1>Cohomology ↗</button><button data-c2 title="Needs a nonempty integral test matrix">Prime powers ↗</button>
<button data-sendcount>Insert dimension</button></div>
<div data-summary></div><div data-note role="status"></div>
<div class="sGrid"><div>
<div class="controls"><select data-dim aria-label="New space dimension">${Array.from({ length: 12 }, (_, i) => `<option value="${i + 1}">ℚ^${i + 1}</option>`).join('')}</select><button data-add>+ Space</button><button data-remove>Remove selected space</button><button data-fit>Arrange</button></div>
<svg viewBox="0 0 640 352" aria-label="Section graph"></svg>
<small data-hint></small>
<div class="controls"><strong>Test a section</strong><button data-test>Apply probe</button></div>
<small data-order></small><input type="text" data-probe aria-label="Probe coordinates">
<p data-status></p><strong>Surviving basis · click to probe</strong><div class="controls" data-basis></div>
</div><div>
<h3 data-law></h3><small data-tip></small><div data-list></div>
<section data-edit>
<label data-a></label><input type="text" data-left aria-label="Left restriction">
<label data-b></label><input type="text" data-right aria-label="Right restriction">
<small>Comma between columns · semicolon between rows</small>
<div class="controls"><button data-apply>Apply maps</button><button data-drop>Delete seam</button></div>
<pre data-res></pre><button data-lost>Probe excluded direction</button>
</section>
<details><summary>Joint matrix and row relations</summary><pre data-matrix></pre></details>
</div></div>
<details><summary>TensorScript · edit, open and export</summary>
<textarea rows="10" data-code aria-label="TensorScript section system" spellcheck="false"></textarea>
<div class="controls"><button data-run>Run</button><button data-revert>Revert</button><button data-save>Save .sections</button><button data-report>Report JSON</button><button data-lean>Lean witness</button><input data-file type="file" accept=".sections,.txt" aria-label="Open sections"></div><div data-error></div></details>`
const matrix = (rows: string[][]) => rows.map((v) => v.join(',')).join(';')
const display = (rows: string[][]) => rows.map((v) => '[ ' + v.join('  ') + ' ]').join('\n') || '∅'
type Degree = { degree: number; dimension: number; incoming: string[][]; outgoing: string[][] }
export function sectionUI(insert: Insert, toC1: (s: string) => void, toC2: (d: Degree) => void) {
  const { q, root, open } = lab('sectionLab', 'Synthetic geometry · sections', html, 1150)
  const el = (key: string) => q('[data-' + key + ']')
  const input = (key: string) => q<HTMLInputElement>('[data-' + key + ']')
  const graph = root.querySelector('svg')!
  const points = new Map<string, Point>()
  const history: string[] = []
  let source = sectionExamples[0].source,
    r = sections(source),
    selected = 2,
    pending = '',
    preset = 0
  const note = (s: string) => {
    el('note').textContent = s
    el('error').textContent = s
  }
  function attempt(fn: () => void, allowDraft = false) {
    try {
      if (!allowDraft && el('code').value !== source)
        throw Error('Run or revert your TensorScript draft first.')
      note('')
      fn()
    } catch (e) {
      root.querySelectorAll<HTMLInputElement>('[data-toggle]').forEach((box, i) => {
        box.checked = r.tests[i].active
      })
      el('ex').value = String(sectionExamples.findIndex((e) => e.source === source)).replace(
        '-1',
        '',
      )
      note(String(e))
    }
  }
  function plot() {
    graph.innerHTML = sectionPlot(r, points, selected, pending)
    el('hint').textContent = pending
      ? 'Selected ' + pending + ' · choose another node to join or click again to cancel.'
      : 'Drag to move · click two spaces to join · amber fails · dashed is off'
    el('remove').disabled = !pending || r.system.spaces.length === 1
  }
  function render() {
    const { mode, name, seams, probe } = r.system
    el('code').value = source
    el('undo').disabled = !history.length
    el('ex').value = String(sectionExamples.findIndex((e) => e.source === source)).replace('-1', '')
    el('summary').innerHTML =
      `<strong>${name}</strong> Ambient ${r.dimension} &nbsp; − &nbsp; rank ${r.rank} &nbsp; = &nbsp; <strong data-count>${r.survivors} surviving</strong> · ℚ<span>${[r.dimension, ...r.tests.filter((t) => t.active).map((t) => t.remaining)].join(' → ')}</span>`
    el('law').textContent =
      mode === 'glue' ? 'Gluing   ·   Lx − Ry = 0' : 'Tensor   ·   (L ⊗ R) T = 0'
    el('tip').textContent =
      name === 'Triangle'
        ? 'Enable CA. Reflection reverses the second coordinate. Which direction survives?'
        : mode === 'glue'
          ? 'Each seam compares local restrictions. Counts follow declaration order.'
          : 'Unlisted axes carry identities. The last axis varies fastest.'
    el('list').innerHTML = r.tests
      .map(
        (t, i) =>
          `<div><input type="checkbox" data-toggle="${i}" aria-label="Enable ${t.name}" ${t.active ? 'checked' : ''}><button class="${i === selected ? 'active' : ''}" data-pick="${i}">${i + 1} · ${t.name} &nbsp; ${seams[i].a} ↔ ${seams[i].b}</button><span class="${r.failed.includes(t.name) ? 'fail' : ''}">${t.active ? '−' + t.lost + ' → ' + t.remaining : 'off'}</span></div>`,
      )
      .join('')
    el('probe').value = probe?.join(',') ?? ''
    el('order').textContent = r.coordinates.join(' · ')
    el('status').className = r.failed.length ? 'fail' : ''
    el('status').textContent = !probe
      ? 'Enter a probe or choose a basis vector.'
      : r.failed.length
        ? 'Fails on ' + r.failed.join(', ')
        : 'Survives · basis coefficients [' + r.coefficients!.join(', ') + ']'
    el('basis').innerHTML =
      r.basis
        .map((v, i) => `<button data-v="${i}">s${i + 1} [${v.join(', ')}]</button>`)
        .join('') || 'Only zero survives.'
    el('matrix').textContent =
      'D\n' + display(r.rows) + '\nRelations wᵀD = 0\n' + display(r.dependencies)
    el('c2').disabled = !r.rows.length || r.rows.flat().some((x) => x.includes('/'))
    selected = Math.min(Math.max(0, selected), seams.length - 1)
    const e = seams[selected],
      t = r.tests[selected]
    el('edit').hidden = !e
    if (e) {
      el('a').textContent = e.name + ' · left from ' + e.a
      el('b').textContent = 'Right from ' + e.b
      el('left').value = matrix(e.left)
      el('right').value = matrix(e.right)
      el('res').textContent =
        (e.active ? 'Residual' : 'Preview · off') +
        ' [' +
        (t.residual?.join(', ') ?? 'no probe') +
        ']\n' +
        display(t.block)
      el('lost').hidden = !t.excluded
    }
    plot()
  }
  function load(s: string, index = 0, reset = true, remember = true) {
    s = s.replaceAll('\r\n', '\n')
    const next = sections(s)
    if (remember && s !== source) {
      history.push(source)
      if (history.length > 60) history.shift()
    }
    if (reset) points.clear()
    pending = ''
    source = s
    r = next
    selected = index
    render()
  }
  function edit(fn: (g: SectionSystem) => void, index = selected, reset = false) {
    const g = JSON.parse(JSON.stringify(r.system)) as SectionSystem
    fn(g)
    load(sectionSource(g), index, reset)
  }
  function fresh() {
    const used = [...r.system.spaces, ...r.system.seams].map((x) => x.name)
    return 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('').find((x) => !used.includes(x))!
  }
  function choose(name: string) {
    if (!pending || pending === name) {
      pending = pending ? '' : name
      plot()
      return
    }
    edit((g) => {
      const size = (n: string) => g.spaces.find((s) => s.name === n)!.dimension
      const rows = g.mode === 'glue' ? Math.min(size(pending), size(name)) : 1
      const map = (n: string) =>
        Array.from({ length: rows }, (_, i) =>
          Array.from({ length: size(n) }, (_, j) => (i === j ? '1' : '0')),
        )
      g.seams.push({
        name: fresh(),
        a: pending,
        b: name,
        left: map(pending),
        right: map(name),
        active: true,
      })
    }, r.tests.length)
  }

  let drag: { name: string; x: number; y: number; moved: boolean } | undefined
  graph.onpointerdown = (e) => {
    const target = e.target as Element
    const name = target.closest('[data-space]')?.getAttribute('data-space')
    if (name) {
      drag = { name, x: e.clientX, y: e.clientY, moved: false }
      graph.setPointerCapture(e.pointerId)
    } else {
      const edge = target.closest('[data-edge]')?.getAttribute('data-edge')
      if (edge) {
        selected = +edge
        pending = ''
        if (el('code').value === source) render()
      }
    }
  }
  graph.onpointermove = (e) => {
    if (!drag || Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 4) return
    drag.moved = true
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(graph.getScreenCTM()!.inverse())
    points.set(drag.name, [Math.max(68, Math.min(572, p.x)), Math.max(32, Math.min(320, p.y))])
    plot()
  }
  graph.onpointerup = () => {
    const d = drag
    drag = undefined
    if (d && !d.moved) attempt(() => choose(d.name))
  }
  graph.onpointercancel = () => {
    drag = undefined
  }
  el('list').onchange = (e) =>
    attempt(() => {
      const i = Number((e.target as HTMLElement).dataset.toggle)
      edit((g) => {
        g.seams[i].active = !g.seams[i].active
      }, i)
    })
  el('list').onclick = (e) => {
    const i = (e.target as HTMLElement).dataset.pick
    if (i)
      attempt(() => {
        selected = +i
        render()
      })
  }
  el('basis').onclick = (e) => {
    const i = (e.target as HTMLElement).dataset.v
    if (i)
      attempt(() =>
        edit((g) => {
          g.probe = r.basis[+i]
        }),
      )
  }
  el('ex').onchange = () =>
    attempt(() => {
      preset = +el('ex').value
      load(sectionExamples[preset].source, preset === 0 ? 2 : 0)
    })
  function save(ext: string, text: string) {
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([text], { type: 'text/plain' }))
    a.download = r.system.name + '.' + ext
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 1000)
  }
  const actions: Record<string, () => void> = {
    reset: () => load(sectionExamples[preset].source, preset === 0 ? 2 : 0),
    new: () => load('glue Custom\nspace A = ' + el('dim').value),
    undo: () => load(history.pop()!, 0, true, false),
    fit: () => {
      points.clear()
      plot()
    },
    add: () =>
      edit(
        (g) => {
          g.spaces.push({ name: fresh(), dimension: +el('dim').value })
          delete g.probe
        },
        selected,
        true,
      ),
    remove: () =>
      edit(
        (g) => {
          g.spaces = g.spaces.filter((s) => s.name !== pending)
          g.seams = g.seams.filter((e) => e.a !== pending && e.b !== pending)
          delete g.probe
        },
        0,
        true,
      ),
    drop: () => edit((g) => g.seams.splice(selected, 1)),
    apply: () =>
      edit((g) => {
        const parse = (k: string) =>
          el(k)
            .value.split(';')
            .map((row) => row.split(','))
        Object.assign(g.seams[selected], { left: parse('left'), right: parse('right') })
      }),
    test: () =>
      edit((g) => {
        g.probe = el('probe').value.trim() ? el('probe').value.split(',') : undefined
      }),
    lost: () =>
      edit((g) => {
        g.probe = r.tests[selected].excluded
      }),
    cover: () => document.getElementById('openCover')!.click(),
    c1: () => toC1(r.complexSource),
    c2: () => toC2({ degree: 0, dimension: r.dimension, incoming: [], outgoing: r.rows }),
    sendcount: () => note(insert('SectionCount = scalar(' + r.survivors + ')')),
    run: () => load(el('code').value, selected),
    revert: render,
    save: () => save('sections', source),
    lean: () => save('lean', cohomologyLean(r.complexSource)),
    report: () => save('json', JSON.stringify({ source, ...r }, null, 2)),
  }
  for (const [key, fn] of Object.entries(actions))
    el(key).onclick = () => attempt(fn, key === 'run' || key === 'revert')
  input('file').onchange = async () => {
    const file = input('file').files?.[0]
    if (!file) return
    input('file').value = ''
    try {
      if (file.size > 131072) throw Error('Section file too large.')
      const s = await file.text()
      attempt(() => load(s))
    } catch (e) {
      note(String(e))
    }
  }
  render()
  return open
}
