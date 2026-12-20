import {
  runProgram,
  operations,
  programs,
  project,
  reconnect,
  type NodeResult,
} from './schematic.ts'
const $ = (id: string) => document.getElementById(id)!
const input = (id: string) => $(id) as HTMLInputElement
const fmt = (x: number) => String(+x.toPrecision(5))
const color = {
  vector: '#6cd8ff',
  covector: '#d5a5ff',
  map: '#69e6be',
  scalar: '#ffc482',
  function: '#ff9aaf',
  bilinear: '#e4da80',
}
const el = (tag: string, text = '', cls = '') => {
  const e = document.createElement(tag)
  e.textContent = text
  e.className = cls
  return e
}
const seed = (source: string) =>
  project({ format: 'tensor-space.schematic/1', source, t: 0.5, layout: {} })
type Scene = ReturnType<typeof seed>
export function benchUI(send: ((matrix: number[]) => void) | undefined) {
  const root = $('bench'),
    source = $('benchSource') as HTMLTextAreaElement,
    graph = $('benchGraph'),
    sheet = $('sheet')
  const dialog = $('benchAdd') as HTMLDialogElement
  let scene = seed(programs.order),
    nodes: NodeResult[] = [],
    selected = 'M',
    wire = ''
  const past: Scene[] = [],
    future: Scene[] = []
  function status(
    text = 'Click an output dot, then an input to rewire. Drag a node by its title.',
    error = false,
  ) {
    $('benchStatus').textContent = text
    $('benchStatus').classList.toggle('problem', error)
  }
  const fail = (e: unknown) => status((e as Error).message, true)
  function clean() {
    if (source.value !== scene.source) {
      status('Run or revert your source draft before changing the graph.', true)
      return false
    }
    return true
  }
  function remember() {
    past.push(scene)
    if (past.length > 40) past.shift()
    future.length = 0
  }
  function commit(next: Scene, record = true) {
    try {
      const checked = project(next)
      if (record) remember()
      scene = checked
      wire = ''
      render()
      return true
    } catch (e) {
      fail(e)
      return false
    }
  }
  const change = (text: string) => commit({ ...scene, source: text })
  function inspect() {
    const box = $('nodeInfo'),
      n = nodes.find((n) => n.name === selected)!
    box.replaceChildren()
    const title = el('strong', n.name + ' · ' + n.kind)
    title.style.color = color[n.kind]
    const values = el(
      'pre',
      n.kind === 'map'
        ? [0, 3, 6]
            .map((i) =>
              n.value
                .slice(i, i + 3)
                .map(fmt)
                .join('   '),
            )
            .join('\n')
        : n.value.map(fmt).join('   '),
    )
    if (n.kind === 'function' && !n.value.length) values.textContent = 'Undefined at t'
    if (n.kind === 'bilinear')
      values.textContent = [0, 9, 18]
        .map(
          (k, i) =>
            'Slice ' +
            i +
            '\n' +
            [0, 3, 6]
              .map((r) =>
                n.value
                  .slice(k + r, k + r + 3)
                  .map(fmt)
                  .join('   '),
              )
              .join('\n'),
        )
        .join('\n\n')
    box.append(title, el('p', n.help), values)
    for (const [i, kind] of n.inputs.entries()) {
      const row = el('label', 'Input ' + (i + 1) + ' · ' + kind),
        s = document.createElement('select')
      s.add(new Option(n.args[i], ''))
      for (const v of nodes)
        if (v.kind === kind && v !== n && v.name !== n.args[i]) s.add(new Option(v.name, v.name))
      s.onchange = () => {
        if (s.value) connect(n, i, s.value)
        s.selectedIndex = 0
      }
      row.append(s)
      box.append(row)
    }
    const edit = el('button', 'Edit definition')
    edit.onclick = () => {
      const lines = scene.source.split('\n'),
        start = lines.slice(0, n.line - 1).reduce((s, l) => s + l.length + 1, 0)
      source.focus()
      source.setSelectionRange(start, start + lines[n.line - 1].length)
    }
    box.append(edit)
    if (n.op === 'compose') {
      const swap = el('button', 'Swap order')
      swap.onclick = () => {
        if (clean()) {
          const lines = scene.source.split('\n')
          lines[n.line - 1] = lines[n.line - 1].replace(
            /compose\s*\([^)]*\)/,
            'compose(' + n.args[1] + ', ' + n.args[0] + ')',
          )
          change(lines.join('\n'))
        }
      }
      box.append(swap)
    }
    $('enterMap').hidden = !send || n.kind !== 'map'
    $('enterMap').onclick = () => {
      if (clean()) send?.(n.value)
    }
  }
  function connect(n: NodeResult, i: number, from: string) {
    if (!clean()) return
    try {
      change(reconnect(scene.source, scene.t, n.name, i, from))
    } catch (e) {
      fail(e)
    }
  }
  const positions = new Map<string, [number, number]>()
  function lines() {
    let paths = '',
      width = 0,
      height = 0
    for (const n of nodes) {
      const [x, y] = positions.get(n.name)!
      width = Math.max(width, x + 205)
      height = Math.max(height, y + 148)
      for (const key of n.deps) {
        const d = nodes.find((m) => m.name === key)!
        const [a, b] = positions.get(key)!
        const slots = n.args.flatMap((arg, i) => (arg === key ? [i] : []))
        for (const slot of slots.length ? slots : [-1]) {
          const end = slot < 0 || n.inputs.length > 3 ? y + 74 : y + 74 + slot * 24
          const bend = Math.max(30, Math.abs(x - a - 178) * 0.46)
          paths +=
            '<path d="M' +
            (a + 178) +
            ' ' +
            (b + 20) +
            ' C' +
            (a + 178 + bend) +
            ' ' +
            (b + 20) +
            ' ' +
            (x - bend) +
            ' ' +
            end +
            ' ' +
            x +
            ' ' +
            end +
            '" stroke="' +
            color[d.kind] +
            '" opacity="' +
            (selected === n.name || selected === key ? 1 : 0.53) +
            '"/>'
        }
      }
    }
    sheet.style.width = width + 'px'
    sheet.style.height = height + 'px'
    $('cables').innerHTML = paths
  }
  function select(name: string) {
    selected = name
    for (const card of $('benchCards').children)
      card.classList.toggle('chosen', (card as HTMLElement).dataset.name === name)
    lines()
    inspect()
  }
  function render() {
    nodes = runProgram(scene.source, scene.t)
    if (!nodes.some((n) => n.name === selected)) selected = nodes.at(-1)!.name
    source.value = scene.source
    input('benchT').value = String(scene.t)
    $('benchNumber').textContent = fmt(scene.t)
    input('benchUndo').disabled = !past.length
    input('benchRedo').disabled = !future.length
    const cards = $('benchCards')
    cards.replaceChildren()
    positions.clear()
    const rows = new Map<number, number>()
    for (const n of nodes) {
      const row = rows.get(n.depth) ?? 0
      rows.set(n.depth, row + 1)
      const pos: [number, number] = scene.layout[n.name] ?? [28 + n.depth * 242, 28 + row * 154]
      positions.set(n.name, pos)
      const card = el('div', '', 'mathCard')
      card.dataset.name = n.name
      card.style.setProperty('--kind', color[n.kind])
      const place = () => {
        const [x, y] = positions.get(n.name)!
        card.style.left = x + 'px'
        card.style.top = y + 'px'
      }
      place()
      const head = el('button', n.name + ' · ' + n.op, 'nodeHead'),
        out = el('button', '●', 'sendPort')
      head.title = n.name + ' = ' + n.body
      out.title = 'Connect ' + n.name + ' · ' + n.kind
      out.setAttribute('aria-label', out.title)
      head.onclick = () => select(n.name)
      head.onpointerdown = (e) => {
        if (e.button !== 0) return
        select(n.name)
        const start = positions.get(n.name)!,
          x = e.clientX,
          y = e.clientY
        head.setPointerCapture(e.pointerId)
        head.onpointermove = (m) => {
          positions.set(n.name, [
            Math.min(16000, Math.max(10, start[0] + m.clientX - x)),
            Math.min(16000, Math.max(10, start[1] + m.clientY - y)),
          ])
          place()
          lines()
        }
        head.onlostpointercapture = () => {
          head.onpointermove = null
          const p = positions.get(n.name)!
          if (p[0] !== start[0] || p[1] !== start[1]) {
            remember()
            scene = {
              ...scene,
              layout: Object.assign(Object.create(null), scene.layout, { [n.name]: p }),
            }
            input('benchUndo').disabled = false
            input('benchRedo').disabled = true
          }
        }
      }
      out.onclick = () => {
        if (!clean()) return
        wire = wire === n.name ? '' : n.name
        for (const dot of cards.querySelectorAll('.sendPort'))
          dot.classList.toggle('armed', dot === out && !!wire)
        select(n.name)
        if (wire)
          status('Connecting ' + wire + ' · choose a ' + n.kind + ' input or click the dot again.')
        else status()
      }
      const result = el(
        'div',
        n.kind === 'bilinear'
          ? '3 × 3 × 3 · 3 slices'
          : n.kind === 'map'
            ? '3 × 3   ·   ' + n.value.slice(0, 3).map(fmt).join(' ') + ' …'
            : n.value.map(fmt).join('  ') || 'Undefined at t',
        'nodeValue',
      )
      result.title = n.value.map(String).join(', ')
      card.append(head, out, result)
      if (n.inputs.length <= 3)
        n.inputs.forEach((kind, i) => {
          const port = el('button', '○ ' + (i + 1) + '   ' + n.args[i], 'inPort')
          port.style.color = color[kind]
          port.title = 'Input ' + (i + 1) + ' · ' + kind
          port.onclick = () => {
            if (wire) connect(n, i, wire)
            else select(n.name)
          }
          card.append(port)
        })
      else card.append(el('button', '9 entries · inspect', 'inPort'))
      if (n.inputs.length > 3) (card.lastChild as HTMLElement).onclick = () => select(n.name)
      cards.append(card)
    }
    select(selected)
    status()
  }
  function load(key: string) {
    if (!Object.hasOwn(programs, key)) return
    selected = 'M'
    commit(seed(programs[key as keyof typeof programs]))
    graph.scrollTo(0, 0)
  }
  function run() {
    change(source.value)
  }
  $('runBench').onclick = run
  source.oninput = () =>
    status('Source draft · Run to update the graph. The graph shows the last valid program.')
  source.onkeydown = (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault()
      run()
    }
  }
  $('discardBench').onclick = () => {
    source.value = scene.source
    status()
  }
  $('benchUndo').onclick = () => {
    if (clean() && past.length) {
      future.push(scene)
      commit(past.pop()!, false)
    }
  }
  $('benchRedo').onclick = () => {
    if (clean() && future.length) {
      past.push(scene)
      commit(future.pop()!, false)
    }
  }
  $('arrangeNodes').onclick = () => {
    if (clean()) {
      commit({ ...scene, layout: {} })
      graph.scrollTo(0, 0)
    }
  }
  $('dockBench').onclick = () => $('benchPanels').classList.toggle('flipped')
  input('benchExamples').onchange = () => {
    if (clean()) load(input('benchExamples').value)
    input('benchExamples').value = ''
  }
  let sliding = false
  input('benchT').onchange = () => {
    sliding = false
  }
  input('benchT').onblur = () => {
    sliding = false
  }
  input('benchT').oninput = () => {
    if (!clean() || !commit({ ...scene, t: +input('benchT').value }, !sliding))
      input('benchT').value = String(scene.t)
    else sliding = true
  }
  function catalog() {
    const list = $('ops')
    list.replaceChildren()
    for (const [key, spec] of operations) {
      const description = key + ' → ' + spec.out + ' · ' + spec.help
      if (!description.toLowerCase().includes(input('findOp').value.toLowerCase())) continue
      const b = el('button', description) as HTMLButtonElement
      const args = spec.inputs.map(
        (kind, i) =>
          nodes
            .filter((n) => n.kind === kind)
            .sort((a, b) => Number(b.name === selected) - Number(a.name === selected))[0]?.name ??
          (kind === 'scalar' ? (key === 'matrix' ? String(Number(i % 4 === 0)) : '1') : ''),
      )
      b.disabled = args.includes('')
      if (b.disabled) b.textContent += ' Needs ' + spec.inputs.join(', ') + '.'
      b.onclick = () => {
        let i = 1
        while (nodes.some((n) => n.name === 'n' + i)) i++
        const name = 'n' + i
        dialog.close()
        if (change(scene.source + '\n' + name + ' = ' + key + '(' + args.join(', ') + ')')) {
          select(name)
          $('benchCards').lastElementChild?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
        }
      }
      list.append(b)
    }
  }
  $('addNode').onclick = () => {
    if (clean()) {
      input('findOp').value = ''
      catalog()
      dialog.showModal()
      input('findOp').focus()
    }
  }
  input('findOp').oninput = catalog
  $('closeAdd').onclick = () => dialog.close()
  window.addEventListener('keydown', (e) => {
    if (
      !root.hidden &&
      !document.querySelector('dialog[open]') &&
      e.shiftKey &&
      e.key === 'A' &&
      !['INPUT', 'TEXTAREA', 'SELECT'].includes((e.target as HTMLElement).tagName)
    ) {
      e.preventDefault()
      $('addNode').click()
    }
  })
  $('saveBench').onclick = () => {
    if (!clean()) return
    const link = document.createElement('a')
    link.href = URL.createObjectURL(
      new Blob([JSON.stringify(scene, null, 2)], { type: 'application/json' }),
    )
    link.download = 'tensor-schematic.json'
    link.click()
    setTimeout(() => URL.revokeObjectURL(link.href), 3000)
  }
  $('openBench').onclick = () => {
    if (clean()) input('benchFile').click()
  }
  input('benchFile').onchange = async () => {
    const file = input('benchFile').files?.[0]
    input('benchFile').value = ''
    if (!file) return
    try {
      if (file.size > 100000) throw Error('Project exceeds 100 KB.')
      if (commit(JSON.parse(await file.text()))) graph.scrollTo(0, 0)
    } catch (e) {
      fail(e)
    }
  }
  function show(active: boolean) {
    root.hidden = !active
    document.body.classList.toggle('schematic', active)
    $('benchTab').classList.toggle('on', active)
    if (active && !nodes.length) render()
  }
  $('benchTab').onclick = () => show(true)
  for (const id of ['modelTab', 'spaces', 'network', 'branchTab', 'curvature', 'proofTab'])
    $(id).addEventListener('click', () => show(false))
  return load
}
