import { probeUI, panelControls } from './probe-ui.ts'
import { blocks } from './schematic.ts'
import { expand, groupNodes, exportLibrary, importLibrary } from './compounds.ts'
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
  const paintProbe = probeUI()
  panelControls()
  let scene = seed(programs.order),
    nodes: NodeResult[] = [],
    selected = 'M',
    wire = ''
  const past: Scene[] = [],
    future: Scene[] = []
  let path: string[] = []
  const marked = new Set<string>()
  const modal = (id: string) => $(id) as HTMLDialogElement
  for (const close of root.querySelectorAll<HTMLButtonElement>('[data-close]'))
    close.onclick = () => close.closest('dialog')!.close()
  function enter(n: NodeResult) {
    if (!clean() || !n.inner) return
    path.push(n.name)
    selected = n.output!
    wire = ''
    render()
    graph.scrollTo(0, 0)
  }
  $('upGroup').onclick = () => {
    if (!clean()) return
    selected = path.pop()!
    wire = ''
    render()
    const p = positions.get(selected)
    if (p) graph.scrollTo(Math.max(0, p[0] - graph.clientWidth / 2), Math.max(0, p[1] - 60))
  }
  $('groupNodes').onclick = () => {
    if (!clean() || path.length) return
    const list = $('groupList')
    list.replaceChildren()
    for (const n of nodes) {
      const label = el('label')
      const box = document.createElement('input')
      box.type = 'checkbox'
      box.value = n.name
      box.checked = marked.size ? marked.has(n.name) : n.name === selected
      label.append(box, n.name + ' = ' + n.body)
      list.append(label)
    }
    input('groupName').value = ''
    $('groupError').textContent = ''
    modal('makeGroup').showModal()
    input('groupName').focus()
  }
  $('confirmGroup').onclick = () => {
    try {
      const keys = Array.from(
        $('groupList').querySelectorAll<HTMLInputElement>('input:checked'),
        (v) => v.value,
      )
      const name = input('groupName').value.trim()
      const text = groupNodes(scene.source, scene.t, keys, name)
      if (change(text)) {
        modal('makeGroup').close()
        select(nodes.find((n) => n.op.split('.')[0] === name)!.name)
        status(
          'Created ' +
            name +
            '. Double-click its title to enter. Use Add to create another instance.',
        )
      }
    } catch (e) {
      $('groupError').textContent = (e as Error).message
    }
  }
  const packPrefix = 'tensor-space.library/1/'
  const packList = $('localPacks') as HTMLSelectElement
  function refreshPacks() {
    packList.replaceChildren()
    try {
      for (const key of Object.keys(localStorage)
        .filter((k) => k.startsWith(packPrefix))
        .sort())
        packList.add(new Option(key.slice(packPrefix.length), key))
    } catch {
      $('libraryResult').textContent = 'Device storage is unavailable. Use Export library instead.'
    }
    input('insertPack').disabled = input('forgetPack').disabled = !packList.options.length
    $('forgetPack').textContent = 'Remove'
  }
  $('keepPack').onclick = () => {
    try {
      const name = input('packName').value.trim()
      if (!name) throw Error('Name your collection first.')
      const key = packPrefix + name
      if (localStorage.getItem(key) !== null)
        throw Error('Choose a new name to preserve the existing collection.')
      localStorage.setItem(key, exportLibrary(scene.source))
      refreshPacks()
      packList.value = key
      $('libraryResult').textContent = 'Saved ' + name + ' on this device.'
    } catch (e) {
      $('libraryResult').textContent = (e as Error).message
    }
  }
  packList.onchange = () => {
    $('forgetPack').textContent = 'Remove'
  }
  $('forgetPack').onclick = () => {
    if ($('forgetPack').textContent === 'Remove') {
      $('forgetPack').textContent = 'Confirm removal'
      return
    }
    try {
      if (packList.value.startsWith(packPrefix)) localStorage.removeItem(packList.value)
      refreshPacks()
      $('libraryResult').textContent = 'Removed the local copy. The project is unchanged.'
    } catch (e) {
      $('libraryResult').textContent = (e as Error).message
    }
  }
  $('insertPack').onclick = () => {
    try {
      const text = importLibrary(
        scene.source,
        scene.t,
        JSON.parse(localStorage.getItem(packList.value) ?? 'null'),
      )
      if (change(text)) {
        modal('collection').close()
        status('Inserted definitions. Open Add to use them.')
      }
    } catch (e) {
      $('libraryResult').textContent = (e as Error).message
    }
  }
  $('myLibrary').onclick = () => {
    if (!clean()) return
    const list = $('definitions')
    list.replaceChildren()
    const lines = scene.source.split('\n')
    for (const b of blocks(scene.source).library.values())
      list.append(el('pre', lines.slice(b.start - 1, b.end).join('\n')))
    if (!list.children.length)
      list.textContent = 'No compound functions yet. Start with Group or load the Jacobi example.'
    $('libraryResult').textContent = ''
    input('packName').value = ''
    refreshPacks()
    modal('collection').showModal()
  }
  $('exportDefs').onclick = () => {
    try {
      const a = document.createElement('a')
      a.href = URL.createObjectURL(
        new Blob([exportLibrary(scene.source)], { type: 'application/json' }),
      )
      a.download = 'tensor-functions.json'
      a.click()
      setTimeout(() => URL.revokeObjectURL(a.href), 3000)
    } catch (e) {
      $('libraryResult').textContent = (e as Error).message
    }
  }
  $('importDefs').onclick = () => input('defsFile').click()
  input('defsFile').onchange = async () => {
    const file = input('defsFile').files?.[0]
    input('defsFile').value = ''
    if (!file) return
    try {
      if (file.size > 100000) throw Error('Library exceeds 100 KB.')
      const text = importLibrary(scene.source, scene.t, JSON.parse(await file.text()))
      if (change(text)) {
        modal('collection').close()
        status('Imported. Open Add to call your functions.')
      }
    } catch (e) {
      $('libraryResult').textContent = (e as Error).message
    }
  }
  $('expandMap').onclick = () => {
    if (!clean()) return
    try {
      const proof = expand(nodes, selected)
      $('expandTitle').textContent = 'Expand · ' + selected
      $('unfolded').textContent = proof.text
      let step = -1
      function updateProof() {
        const list = $('termList')
        list.replaceChildren()
        if (step >= 0) {
          const done = new Set(proof.pairs.slice(0, step).flat())
          proof.terms.forEach((term, i) => {
            const token = el(
              'span',
              (term.sign > 0 ? '+ ' : '− ') + term.word.join(' · '),
              done.has(i) ? 'matched' : proof.pairs[step]?.includes(i) ? 'nextPair' : '',
            )
            list.append(token)
          })
        }
        const end = step === proof.pairs.length
        $('proofState').textContent =
          step < 0
            ? 'Use distributivity to separate the ordered products.'
            : end
              ? proof.remaining.length
                ? proof.remaining.length +
                  ' terms remain. Cancellation alone does not establish zero.'
                : 'Zero by exact cancellation. All ' +
                  proof.terms.length +
                  ' terms paired using associativity and distributivity.'
              : step +
                ' of ' +
                proof.pairs.length +
                ' pairs cancelled. Match identical words with opposite signs.'
        $('stepPair').textContent = step < 0 ? 'Distribute products' : 'Cancel highlighted pair'
        input('stepPair').disabled = input('finishPairs').disabled = end
      }
      $('stepPair').onclick = () => {
        step++
        updateProof()
      }
      $('finishPairs').onclick = () => {
        step = proof.pairs.length
        updateProof()
      }
      $('restartPairs').onclick = () => {
        step = -1
        updateProof()
      }
      updateProof()
      modal('expandDialog').showModal()
    } catch (e) {
      fail(e)
    }
  }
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
    paintProbe(nodes, n)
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
    $('expandMap').hidden = n.kind !== 'map'
    if (n.inner) {
      const open = el('button', 'Enter ' + n.op)
      open.onclick = () => enter(n)
      box.append(open)
    }
    if (n.op === 'compose' && !n.indices) {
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
      change(reconnect(scene.source, scene.t, n.name, i, from, path))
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
            '<path data-to="' +
            n.name +
            '" data-port="' +
            slot +
            '" d="M' +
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
    $('expandMap').textContent = 'Expand ' + name
    for (const card of $('benchCards').children) {
      card.classList.remove('traced')
      card.classList.toggle('chosen', (card as HTMLElement).dataset.name === name)
    }
    lines()
    inspect()
  }
  function render() {
    nodes = runProgram(scene.source, scene.t)
    marked.clear()
    for (let i = 0; i < path.length; i++) {
      const inner = nodes.find((n) => n.name === path[i])?.inner
      if (!inner) {
        path = path.slice(0, i)
        break
      }
      nodes = inner
    }
    $('upGroup').hidden = !path.length
    $('scopeName').textContent = ['Project', ...path].join(' / ')
    $('groupNodes').hidden = $('addNode').hidden = $('arrangeNodes').hidden = !!path.length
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
      const pos: [number, number] = (path.length ? undefined : scene.layout[n.name]) ?? [
        28 + n.depth * 242,
        28 + row * 154,
      ]
      positions.set(n.name, pos)
      const card = el('div', '', 'mathCard')
      card.dataset.name = n.name
      if (n.inner) card.classList.add('compound')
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
      head.onclick = (e) => {
        if (e.shiftKey && !path.length) {
          if (marked.has(n.name)) marked.delete(n.name)
          else marked.add(n.name)
          card.classList.toggle('marked', marked.has(n.name))
          status(marked.size + ' selected · Ctrl+G to group')
        } else select(n.name)
      }
      if (n.inner) head.ondblclick = () => enter(n)
      head.onpointerdown = (e) => {
        if (e.button !== 0) return
        if (e.shiftKey || path.length) return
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
      else card.append(el('button', n.inputs.length + ' inputs · inspect', 'inPort'))
      if (n.inputs.length > 3) (card.lastChild as HTMLElement).onclick = () => select(n.name)
      cards.append(card)
    }
    select(selected)
    status()
  }
  function load(key: string) {
    if (!Object.hasOwn(programs, key)) return
    path = []
    selected =
      key === 'indexed' ? 'C' : key === 'jacobi' ? 'J' : key === 'commutator' ? 'difference' : 'M'
    commit(seed(programs[key as keyof typeof programs]))
    $('bothPanes').click()
    $('probeFit').click()
    $('sumView').click()
    graph.scrollTo(key === 'jacobi' ? graph.scrollWidth : 0, 0)
    if (key === 'jacobi')
      status(
        'J is selected. Expand J to see its twelve terms. Double-click any compound title to step inside.',
      )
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
    const choices = [...operations].map(([key, { out, help, inputs }]) => ({
      key,
      out: String(out),
      help,
      inputs,
    }))
    for (const def of blocks(scene.source).library.values()) {
      for (const out of def.outputs)
        choices.unshift({
          key: def.name + (def.outputs.length > 1 ? '.' + out : ''),
          out,
          help: 'Compound · ' + def.params.map((p) => p.name + ': ' + p.kind).join(', '),
          inputs: def.params.map((p) => p.kind),
        })
    }
    for (const spec of choices) {
      const key = spec.key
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
        while (nodes.some((n) => n.name === 'n' + i) || blocks(scene.source).library.has('n' + i))
          i++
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
    if (root.hidden || path.length || document.querySelector('dialog[open]')) return
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'g') {
      e.preventDefault()
      $('groupNodes').click()
      return
    }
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
      const parsed = project(JSON.parse(await file.text()))
      path = []
      if (commit(parsed)) graph.scrollTo(0, 0)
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
