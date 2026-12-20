import { mapPreview } from './matrix-preview.ts'
import { determinant } from '../algebra/spaces.ts'
import { editableCells, previewMatrix } from '../schematic/matrix-edit.ts'
import type { NodeResult } from '../schematic/schematic.ts'
import { toolbox } from './toolboxes.ts'

const fmt = (x: number) => (Number.isFinite(x) ? String(+x.toPrecision(6)) : 'out of range')
const axis = ['x', 'y', 'z']
const label = (i: number) => axis[Math.floor(i / 3)] + ' ← ' + axis[i % 3]

export function matrixEditor(
  root: HTMLElement,
  save: (code: string) => boolean,
  seek: (t: number, record: boolean) => boolean,
) {
  const panel = document.createElement('div')
  panel.id = 'matrixEditor'
  panel.hidden = true
  const view = document.createElement('div')
  view.className = 'matrixBody'
  panel.append(view)
  root.append(panel)
  const window = toolbox(panel, 'Matrix editor', document.createElement('button'), 470, 735, true)
  let name = '',
    source = '',
    time = 0,
    snapshot = false
  let applying = false
  let refresh: (n: NodeResult) => void
  function open(n: NodeResult, code: string, t: number) {
    name = n.name
    source = code
    time = t
    snapshot = false
    build(n)
    window.open()
  }
  function sync(code: string, t: number, nodes: NodeResult[], inside: boolean) {
    if (panel.hidden) return
    const n = nodes.find((v) => v.name === name)
    if (applying && n && !inside && n.kind === 'map') {
      source = code
      time = t
      snapshot = false
      build(n)
      return
    }
    if (inside || code !== source || !n || n.kind !== 'map') {
      window.close()
      return
    }
    time = t
    refresh(n)
  }
  function build(n: NodeResult) {
    view.innerHTML = `<div class="matrixKey"><strong></strong><span>3 × 3 · linear map</span></div>
   <code></code><p class="description"></p>
   <label class="matrixTime">Project t <input type="range" min="-2" max="2" step=".01"><output></output></label>
   <div class="matrixGrid"></div>
   <label class="angle">Angle · radians <input></label>
   <small class="cellInfo"></small>
   <div class="matrixPreview"></div><div class="matrixMetrics"></div>
   <small class="matrixNote"></small><p role="status"></p>
   <div class="controls"><button class="on apply">Apply</button><button class="reset">Reset</button><button class="snapshot">Edit as snapshot…</button></div>`
    const q = <T extends HTMLElement = HTMLElement>(s: string) => view.querySelector<T>(s)!
    q('strong').textContent = n.name
    q('code').textContent = n.body
    q('.description').textContent = n.help
    const slider = q<HTMLInputElement>('.matrixTime input')
    const apply = q<HTMLButtonElement>('.apply')
    const error = q('[role=status]')
    const angle = q<HTMLInputElement>('.angle input')
    const rotate = !snapshot && n.op === 'rotate' && !n.inner && !n.indices
    q('.angle').hidden = !rotate
    const ids = snapshot ? Array.from({ length: 9 }, (_, i) => i) : editableCells(n)
    const editable = rotate || ids.length > 0
    const grid = q('.matrixGrid')
    for (const a of ['↙', ...axis]) {
      const col = document.createElement('span')
      col.textContent = a
      grid.append(col)
    }
    const cells = n.value.map((v, i) => {
      if (i % 3 === 0) {
        const row = document.createElement('span')
        row.textContent = axis[i / 3]
        grid.append(row)
      }
      const field = document.createElement('input')
      field.setAttribute(
        'aria-label',
        n.name + ' row ' + (1 + Math.floor(i / 3)) + ' column ' + (1 + (i % 3)),
      )
      field.spellcheck = false
      field.readOnly = !ids.includes(i)
      field.value = snapshot ? String(v) : field.readOnly ? fmt(v) : n.args[ids.indexOf(i)]
      field.oninput = preview
      field.onfocus = () => {
        focus = i
        preview()
      }
      grid.append(field)
      return field
    })
    let focus = ids[0] ?? 0
    if (rotate) angle.value = n.args[0]
    angle.oninput = preview
    const fields = rotate ? [angle] : ids.map((i) => cells[i])
    const initial = fields.map((f) => f.value)
    let pending = ''
    function preview() {
      pending = ''
      apply.disabled = true
      error.textContent = ''
      q('.matrixMetrics').replaceChildren()
      q('.matrixPreview').replaceChildren()
      q('.cellInfo').textContent = ''
      try {
        const args = fields.map((f) => f.value)
        const changed = snapshot || args.some((s, i) => s !== initial[i])
        const draft = changed
          ? previewMatrix(source, time, n, args, snapshot)
          : { node: n, code: source }
        const v = draft.node.value
        pending = draft.code
        apply.disabled = !changed
        cells.forEach((f, i) => {
          if (f.readOnly) f.value = fmt(v[i])
          f.title = label(i) + ' · ' + v[i]
        })
        q('.cellInfo').textContent =
          label(focus) +
          ' · ' +
          fmt(v[focus]) +
          '  ·  Row ' +
          (1 + Math.floor(focus / 3)) +
          ' output, column ' +
          (1 + (focus % 3)) +
          ' input'
        q('.matrixPreview').innerHTML = mapPreview(v, focus)
        const stats = [
          ['Trace', v[0] + v[4] + v[8]],
          ['Determinant', determinant([v.slice(0, 3), v.slice(3, 6), v.slice(6)])],
          ['Frobenius norm', Math.hypot(...v)],
        ] as const
        for (const [title, x] of stats) {
          const item = document.createElement('div')
          item.textContent = title
          const value = document.createElement('b')
          value.textContent = fmt(x)
          item.append(value)
          q('.matrixMetrics').append(item)
        }
        if (changed) error.textContent = 'Preview · Apply updates the graph and 3D view.'
      } catch (e) {
        error.textContent = (e as Error).message
      }
    }
    const detach = q('button.snapshot')
    detach.hidden = snapshot || n.op === 'matrix'
    detach.onclick = () => {
      snapshot = true
      build(n)
    }
    q('.matrixNote').textContent = snapshot
      ? 'Snapshot at t = ' +
        fmt(time) +
        '. Applying replaces the original formula and its input links with these nine entries.'
      : editable
        ? 'Edit highlighted expressions using t, numbers or scalar nodes. Project t updates the live scene.'
        : 'Computed from ' +
          (n.deps.join(', ') || n.body) +
          '. Edit the inputs to keep this relationship.'
    apply.hidden = !editable
    if (snapshot) apply.textContent = 'Replace with matrix'
    apply.onclick = () => {
      preview()
      if (!pending || apply.disabled) return
      applying = true
      try {
        if (!save(pending))
          error.textContent = 'Unable to apply. Check the source draft and Workbench status.'
      } finally {
        applying = false
      }
    }
    q('.reset').onclick = () => {
      snapshot = false
      build(n)
    }
    view.onkeydown = (e) => {
      if (e.key === 'Enter' && e.target instanceof HTMLInputElement && e.target !== slider)
        apply.click()
      if (e.key === 'Escape') window.close()
    }
    let dragging = false
    slider.disabled = snapshot
    slider.oninput = () => {
      if (seek(+slider.value, !dragging)) dragging = true
      else {
        slider.value = String(time)
        error.textContent = 'Cannot change t. Check the source draft or project constraints.'
      }
    }
    slider.onchange = slider.onblur = () => {
      dragging = false
    }
    refresh = (next) => {
      if (snapshot && tSnapshot !== time) {
        snapshot = false
        build(next)
        return
      }
      n = next
      slider.value = String(time)
      q('output').textContent = fmt(time)
      preview()
    }
    const tSnapshot = time
    refresh(n)
  }
  return { open, sync }
}
