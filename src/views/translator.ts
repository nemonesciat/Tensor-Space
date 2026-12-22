import katex from 'katex'
import { toolbox, dockPanel } from './toolboxes.ts'
import {
  diagramLaw,
  source,
  expression,
  compareDiagrams,
  parseDiagram,
  type Diagram,
} from '../tensorscript/diagram.ts'
import {
  diagramArchive,
  lower,
  fromNode,
  freeEnds,
  freshId,
  latex,
  palette,
} from '../schematic/translator.ts'
import type { NodeResult } from '../schematic/schematic.ts'
type Point = { x: number; y: number }
const initial = (i: number) => ({ x: 120 + 200 * (i % 4), y: 146 + 226 * Math.floor(i / 4) })
const demo = 'space V = 3\nsymbol A,B : [V V*]\nR = A[^i,_j] B[^j,_k] -> ^i,_k'
const html =
  '<div class="kit experiment" style="display:grid;grid-template-columns:minmax(0,1fr);gap:12px;overflow-wrap:anywhere">' +
  '<div class="controls"><button data-lab>Proof lab</button><button data-load>Load selection</button><button data-compare>Compare selection</button><button data-demo>AB vs BA</button><button data-trace>tr(AB) vs tr(BA)</button><select aria-label="Workbench tensor"></select><button data-add>+ Factor</button><button data-remove>Remove selected</button><button data-arrange>Arrange</button></div>' +
  '<small>Drag a box to move it. Click a connected dot to cut. Click two free dots to join dual slots. Numbers mark the output order.</small>' +
  '<div data-board style="overflow:auto;max-height:45vh;border:1px solid #31516a;border-radius:9px;background:#091522;touch-action:none"></div>' +
  '<div data-math style="overflow:auto;padding:6px"></div>' +
  '<div class="controls"><button data-pin>Pin as reference</button><button data-reset>Restore reference</button><button data-undo>Undo edit</button><button data-send>Insert schematic ↗</button></div>' +
  '<div role="alert" style="color:#ffbe76"></div>' +
  '<section style="background:#102537;border-left:3px solid #68e3ce;padding:12px"><small data-ref></small><p data-verdict aria-live="polite"></p><details><summary>Evidence · exact inputs or occurrence match</summary><pre style="max-height:190px;overflow:auto"></pre></details></section>' +
  '<div class="controls"><b>TensorScript</b><button data-apply>Apply source</button><button data-revert>Discard draft</button></div>' +
  '<textarea rows="6" spellcheck="false" aria-label="Diagram TensorScript" style="width:100%;font:14px/1.55 monospace"></textarea>' +
  '<small>Independent symbols over ℤ. Insertion uses existing V = 3 definitions by name. Other operations stay inside their named boxes.</small>' +
  '<div class="controls"><button data-open>Open SVG / JSON</button><button data-ts>TensorScript</button><button data-svg>SVG</button><button data-tex>LaTeX + TikZ</button><button data-law>Export law</button><button data-proof>Evidence JSON</button><button data-print>Print / PDF</button></div>' +
  '<details><summary>Transcribe a picture</summary><p>Choose a local image and enter its factors above. Check every crossing and open end manually.</p><input type="file" accept="image/png,image/jpeg,image/webp"><img alt="Reference diagram" hidden style="max-width:100%"></details></div>'
function render(d: Diagram, positions: Point[], selected: number, armed: string) {
  const width = Math.max(480, ...positions.map((p) => p.x + 115)),
    height = Math.max(280, ...positions.map((p) => p.y + 110))
  let boxes = '',
    lines = '',
    tikz = '\\begin{tikzpicture}[x=0.018cm,y=-0.018cm]\n'
  const seen = new Map<string, Point>()
  d.factors.forEach((f, i) => {
    const { x, y } = positions[i],
      w = Math.max(130, 32 * f.axes.length)
    boxes +=
      '<g data-box="' +
      i +
      '" cursor="move"><rect x="' +
      (x - w / 2) +
      '" y="' +
      (y - 28) +
      '" rx="12" width="' +
      w +
      '" height="56" fill="#163349" stroke="' +
      (selected === i ? '#ffcc76' : '#57cbbd') +
      '"/><text x="' +
      x +
      '" y="' +
      (y + 6) +
      '" font-size="17">' +
      f.name +
      '</text></g>'
    tikz +=
      '\\node[draw,rounded corners,minimum width=' +
      w * 0.018 +
      'cm,minimum height=1cm] at (' +
      x +
      ',' +
      y +
      ') {\\texttt{' +
      f.name.replaceAll('_', '\\_') +
      '}};\n'
    f.ids.forEach((id, j) => {
      const top = !f.axes[j].endsWith('*'),
        dir = top ? -1 : 1,
        c = top ? '#67eadc' : '#ffbe76',
        key = i + ',' + j
      const px = x + (j - (f.ids.length - 1) / 2) * 30,
        py = y + dir * 28,
        order = d.free.indexOf(id)
      const prev = seen.get(id)
      const label = id + (order >= 0 ? ' · ' + (order + 1) : '')
      boxes +=
        '<circle data-port="' +
        key +
        '" cursor="pointer" cx="' +
        px +
        '" cy="' +
        py +
        '" r="8" stroke="' +
        c +
        '" stroke-width="2" fill="' +
        (armed === key ? 'white' : order >= 0 ? '#091522' : c) +
        '"><title>' +
        f.axes[j] +
        ' / ' +
        id +
        '</title></circle><text x="' +
        px +
        '" y="' +
        (py + dir * 22 + 4) +
        '" fill="' +
        c +
        '" stroke="#091522" stroke-width="4" paint-order="stroke">' +
        label +
        '</text>'
      tikz +=
        '\\fill (' +
        px +
        ',' +
        py +
        ') circle (2pt) node[' +
        (top ? 'above' : 'below') +
        '] {\\scriptsize ' +
        label.replaceAll('_', '\\_') +
        '};\n'
      if (prev) {
        const ax = px + (px === prev.x ? dir * 125 : 0),
          bx = prev.x + (px === prev.x ? dir * 125 : 0)
        const ay = py + dir * 98,
          by = prev.y - dir * 98
        lines +=
          '<path d="M' +
          px +
          ' ' +
          py +
          ' C' +
          ax +
          ' ' +
          ay +
          ' ' +
          bx +
          ' ' +
          by +
          ' ' +
          prev.x +
          ' ' +
          prev.y +
          '" fill="none" stroke="#7fd8f7" stroke-width="3"/>'
        tikz +=
          '\\draw (' +
          px +
          ',' +
          py +
          ') .. controls (' +
          ax +
          ',' +
          ay +
          ') and (' +
          bx +
          ',' +
          by +
          ') .. (' +
          prev.x +
          ',' +
          prev.y +
          ');\n'
      } else seen.set(id, { x: px, y: py })
    })
  })
  const svg =
    '<svg xmlns="http://www.w3.org/2000/svg" width="' +
    width +
    '" height="' +
    height +
    '" style="display:block;min-width:100%" viewBox="0 0 ' +
    width +
    ' ' +
    height +
    '" fill="#effaff" font-family="monospace" text-anchor="middle"><rect width="100%" height="100%" fill="#091522"/>' +
    lines +
    boxes +
    '</svg>'
  return { svg, tikz: tikz + '\\end{tikzpicture}\n' }
}
export function diagramEditor(
  current: () => { nodes: NodeResult[]; selected: string; text: string },
  insert: (code: string, name: string) => void,
) {
  const panel = document.createElement('div'),
    trigger = document.createElement('button')
  panel.id = 'translator'
  panel.hidden = true
  panel.innerHTML = html
  document.getElementById('bench')!.append(panel)
  toolbox(panel, 'Diagram translator · Equivalence', trigger, 910, 820, true)
  const q = (key: string) => panel.querySelector<HTMLElement>('[data-' + key + ']')!
  const area = panel.querySelector('textarea')!,
    select = panel.querySelector('select')!,
    board = q('board'),
    error = panel.querySelector<HTMLElement>('[role=alert]')!
  let d: Diagram,
    ref = '',
    positions: Point[] = [],
    selected = 0,
    armed = '',
    evidence = '',
    drawing: ReturnType<typeof render>,
    snapshot = ''
  const history: Diagram[] = []
  function draw() {
    drawing = render(d, positions, selected, armed)
    board.innerHTML = drawing.svg
  }
  function show() {
    armed = ''
    positions = d.factors.map((_, i) => positions[i] ?? initial(i))
    selected = Math.min(selected, d.factors.length - 1)
    draw()
    area.value = source(d)
    katex.render(latex(d), q('math'), { throwOnError: false })
    q('ref').textContent = 'Reference   ' + expression(parseDiagram(ref))
    const r = compareDiagrams(ref, area.value)
    q('verdict').textContent =
      r.status === 'equivalent'
        ? 'Equivalent · ordered ports and boundary preserved.   ' +
          r.permutation.map((v, i) => i + 1 + ' ↦ ' + (v + 1)).join('    ')
        : r.status === 'different'
          ? 'Different as formal tensors · ' +
            (r.coordinate.length
              ? 'entry [' + r.coordinate.map((i) => i + 1).join(', ') + ']'
              : 'scalar') +
            ' gives ' +
            r.left +
            ' vs ' +
            r.right +
            ' on integer inputs.'
          : r.status === 'incompatible'
            ? 'Incompatible · check spaces, slots and output order.'
            : 'Undecided · no match or separating input within budget.'
    q('verdict').style.color = r.status === 'equivalent' ? '#71edd3' : '#ffcb86'
    evidence = JSON.stringify(
      { reference: ref, candidate: area.value, numbering: 'zero-based', report: r },
      null,
      2,
    )
    panel.querySelector('pre')!.textContent = evidence
    ;(q('undo') as HTMLButtonElement).disabled = !history.length
  }
  function update(next: Diagram, reset = false) {
    const valid = parseDiagram(source(next))
    if (reset) {
      history.length = 0
      ref = source(valid)
      positions = []
      selected = 0
    } else {
      history.push(d)
      if (history.length > 50) history.shift()
    }
    d = valid
    show()
  }
  function guard(fn: () => void, allowDraft = false) {
    error.textContent = ''
    try {
      if (!allowDraft && area.value !== source(d))
        throw Error('Apply or discard the source draft first.')
      fn()
    } catch (e) {
      error.textContent = String(e)
    }
  }
  function load() {
    const c = current()
    select.replaceChildren(...palette(c.nodes).map((f) => new Option(f.name, f.name)))
    const next = fromNode(c.nodes, c.selected)
    snapshot = c.text
    update(next, true)
  }
  function click(key: string, fn: () => void, allow = false) {
    q(key).onclick = () => guard(fn, allow)
  }
  q('lab').onclick = () => document.getElementById('openDiagramProof')!.click()
  click('load', load)
  click('compare', () => {
    const c = current()
    if (c.text !== snapshot) throw Error('Reload the selection after changing the project.')
    update(fromNode(c.nodes, c.selected))
  })
  click('trace', () => {
    const closed = demo.replace('_k] -> ^i,_k', '_i] -> Int')
    update(parseDiagram(closed), true)
    update(parseDiagram(closed.replace('A[^i,_j] B[^j,_i]', 'B[^m,_n] A[^n,_m]')))
  })
  click('pin', () => {
    ref = source(d)
    show()
  })
  click('reset', () => update(parseDiagram(ref)))
  click('undo', () => {
    if (history.length) {
      d = history.pop()!
      show()
    }
  })
  click('demo', () => {
    update(parseDiagram(demo), true)
    update(parseDiagram(demo.replace('A[^i,_j] B[^j,_k]', 'A[^j,_k] B[^i,_j]')))
  })
  click('apply', () => update(parseDiagram(area.value)), true)
  click('revert', show, true)
  click('arrange', () => {
    positions = d.factors.map((_, i) => initial(i))
    draw()
  })
  click('send', () => {
    const c = current()
    if (snapshot !== c.text)
      throw Error('Workbench changed. Reload the selection before inserting.')
    const { code, result } = lower(d, c.nodes, c.text)
    insert(code, result)
    dockPanel(panel)
  })
  function edit(fn: (draft: Diagram) => void) {
    const next = structuredClone(d)
    fn(next)
    const ends = freeEnds(next.factors)
    next.free = [
      ...next.free.filter((id) => ends.includes(id)),
      ...ends.filter((id) => !next.free.includes(id)),
    ]
    if (
      next.free.length === 2 &&
      ends.length === 2 &&
      next.factors.every((f) => f.axes.length <= 2) &&
      next.free.some((id) => !d.free.includes(id))
    )
      next.free = ends
    update(next)
  }
  click('remove', () =>
    edit((n) => {
      if (n.factors.length < 2) throw Error('Keep at least one factor.')
      n.factors.splice(selected, 1)
    }),
  )
  click('add', () =>
    edit((n) => {
      const f = palette(current().nodes).find((f) => f.name === select.value)
      if (!f || n.spaces.V !== 3) throw Error('Choose a V = 3 object.')
      const ids: string[] = []
      n.factors.push({ ...f, ids })
      for (const _ of f.axes) ids.push(freshId(n))
    }),
  )
  board.onclick = (e) =>
    guard(() => {
      const key = (e.target as SVGElement).dataset.port
      if (!key) return
      const [i, j] = key.split(',').map(Number),
        id = d.factors[i].ids[j]
      if (!d.free.includes(id))
        edit((n) => {
          n.factors[i].ids[j] = freshId(n)
        })
      else if (!armed || armed === key) {
        armed = armed ? '' : key
        draw()
      } else {
        const [a, b] = armed.split(',').map(Number)
        edit((n) => {
          n.factors[i].ids[j] = n.factors[a].ids[b]
        })
      }
    })
  board.onpointerdown = (e) => {
    const box = (e.target as Element).closest<SVGGElement>('[data-box]')
    if (!box) return
    selected = Number(box.dataset.box)
    const p = positions[selected],
      scale = board.querySelector('svg')!.getScreenCTM()!.a
    board.setPointerCapture(e.pointerId)
    board.onpointermove = (m) => {
      positions[selected] = {
        x: Math.max(112, Math.min(1800, p.x + (m.clientX - e.clientX) / scale)),
        y: Math.max(110, Math.min(1600, p.y + (m.clientY - e.clientY) / scale)),
      }
      draw()
    }
    board.onlostpointercapture = () => {
      board.onpointermove = null
    }
    draw()
  }
  function save(name: string, text: string) {
    const a = document.createElement('a')
    a.download = 'diagram.' + name
    a.href = URL.createObjectURL(new Blob([text], { type: 'text/plain' }))
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 1000)
  }
  function archive() {
    return JSON.stringify(
      { ...JSON.parse(evidence), format: 'tensor-space/diagram/1', positions },
      null,
      2,
    )
  }
  click('open', () => {
    const input = document.createElement('input')
    input.type = 'file'
    input.accept = '.json,.svg'
    input.onchange = async () => {
      const file = input.files?.[0]
      if (!file) return
      if (file.size > 1000000) {
        error.textContent = 'Archive exceeds 1 MB.'
        return
      }
      try {
        const text = await file.text()
        guard(() => {
          const saved = diagramArchive(text)
          snapshot = current().text
          update(saved.reference, true)
          positions = saved.positions
          update(saved.candidate)
        })
      } catch (e) {
        error.textContent = String(e)
      }
    }
    input.click()
  })
  click('ts', () => save('tsr', area.value))
  click('svg', () =>
    save(
      'svg',
      drawing.svg.replace(
        '</svg>',
        '<metadata id="tensor-diagram">' + encodeURIComponent(archive()) + '</metadata></svg>',
      ),
    ),
  )
  click('law', () => save('law.tsr', diagramLaw(ref, area.value)))
  click('proof', () => save('json', archive()))
  click('tex', () => save('tex', '% Requires tikz\n\\[' + latex(d) + '\\]\n' + drawing.tikz))
  click('print', () => {
    const sheet = document.createElement('div')
    sheet.innerHTML =
      '<style>@media print {body > :not(#printDiagram){display:none!important}#printDiagram svg{width:100%;height:auto}body{overflow:visible!important}}</style>' +
      drawing.svg
    sheet.id = 'printDiagram'
    sheet.append(q('math').cloneNode(true))
    document.body.append(sheet)
    try {
      window.print()
    } finally {
      sheet.remove()
    }
  })
  const file = panel.querySelector('input')!,
    img = panel.querySelector('img')!
  file.onchange = () => {
    if (img.src) URL.revokeObjectURL(img.src)
    img.hidden = !file.files?.length
    if (!img.hidden) img.src = URL.createObjectURL(file.files![0])
  }
  return () => {
    if (!d) {
      snapshot = current().text
      update(parseDiagram(demo), true)
      guard(load)
    } else if (panel.hidden) guard(load)
    trigger.click()
  }
}
