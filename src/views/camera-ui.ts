import {
  twistedAxes,
  readCamera,
  type CameraState,
  type captureProjection,
} from '../schematic/camera.ts'

const fmt = (x: number) => String(+x.toPrecision(5))
const vector = (row: number[]) => '(' + row.map(fmt).join(', ') + ')'

export type SplitView = (name: string, Q: number[][], f: number[], twist: number) => string
export function projectionMenu(
  split: SplitView,
  capture: () => ReturnType<typeof captureProjection>,
  aim: (direction: number[]) => void,
  restore: (state: CameraState) => void,
) {
  const button = document.createElement('button')
  button.textContent = 'Projection…'
  button.title = 'Flatten along a direction, inspect the hidden component or export this camera'
  document.getElementById('probeTools')!.append(button)
  const dialog = document.createElement('dialog')
  dialog.id = 'cameraDialog'
  dialog.setAttribute('aria-label', 'Orthographic projection')
  document.getElementById('bench')!.append(dialog)
  const status = document.createElement('p')
  status.setAttribute('role', 'status')
  const file = document.createElement('input')
  file.type = 'file'
  file.accept = '.json,application/json'
  file.onchange = async () => {
    const entry = file.files?.[0]
    if (!entry) return
    file.value = ''
    try {
      if (entry.size > 200000) throw Error('Projection files should be smaller than 200 KB.')
      const view = readCamera(await entry.text())
      if (!dialog.open) return
      restore(view)
      dialog.close()
    } catch {
      status.textContent = 'Cannot load this camera. Choose a valid projection JSON file.'
    }
  }
  button.onclick = () => {
    dialog.replaceChildren()
    status.textContent = ''
    const row = document.createElement('div')
    const control = (label: string, run: () => void) => {
      const el = document.createElement('button')
      el.textContent = label
      el.onclick = run
      row.append(el)
      return el
    }
    control('Close', () => dialog.close())
    control('Restore view…', () => file.click()).title =
      'Read camera and probe from JSON. Keep the current project, node and time.'
    dialog.append(row, status)
    const section = (label: string, description: string) => {
      const h = document.createElement('strong')
      h.textContent = label
      const p = document.createElement('p')
      p.textContent = description
      dialog.append(h, p)
    }
    try {
      const s = capture()
      const download = (label: string, ext: string, text: string) => {
        control(label, () => {
          const a = document.createElement('a')
          a.href = URL.createObjectURL(
            new Blob([text], { type: ext === 'json' ? 'application/json' : 'text/plain' }),
          )
          a.download = 'projection-' + s.node + '.' + ext
          a.click()
          setTimeout(() => URL.revokeObjectURL(a.href), 3000)
        })
      }
      download('Save JSON', 'json', JSON.stringify(s, null, 2))
      download('LaTeX', 'tex', s.latex)
      download('Workbench', 'txt', s.source)
      section(
        'Orthographic projection · ' + s.node + ' at t = ' + fmt(s.t),
        'Probe ' +
          vector(s.camera.probe) +
          ' · 3D length ' +
          fmt(s.worldGap) +
          ' · projected length ' +
          fmt(s.planeGap) +
          ' · signed depth ' +
          fmt(s.sum.depth),
      )
      const dirs = document.createElement('div')
      const addDirection = (name: string, i: number, length: number) => {
        const b = document.createElement('button')
        b.textContent = name
        b.disabled = length < 1e-10
        b.title = b.disabled
          ? 'No stable direction below 10⁻¹⁰'
          : 'Turn the camera along this vector, then reopen Projection to save the new view.'
        b.onclick = () => {
          aim(i === -1 ? s.sum.world : s.terms[i].world)
          dialog.close()
        }
        dirs.append(b)
      }
      addDirection(s.terms.length > 1 ? 'Align with gap' : 'Align with output', -1, s.worldGap)
      if (s.terms.length > 1)
        s.terms.forEach((term, i) =>
          addDirection((term.sign < 0 ? '−' : '') + term.name, i, Math.hypot(...term.world)),
        )
      dialog.append(dirs)
      section(
        'Aim along a vector',
        'Choose a direction above to hide it in depth. Reopen Projection to save that view. A closed image at one probe does not prove an identity in 3D.',
      )
      const matrix = (label: string, rows: number[][]) => {
        const box = document.createElement('pre')
        box.textContent =
          label + '\n' + rows.map((r) => r.map((x) => fmt(x).padStart(12)).join(' ')).join('\n')
        dialog.append(box)
      }
      matrix('Q · right / up', s.Q)
      section(
        'View normal f = ' + vector(s.f),
        'Q sends 3D vectors to plane coordinates. P = QᵀQ retains the visible part and H = ffᵀ retains depth. P + H = I.',
      )
      if (s.maps) {
        matrix('Visible · P ' + s.node, s.maps.visible)
        matrix('Hidden · H ' + s.node, s.maps.hidden)
      }
      section(
        'Reusable Workbench source',
        'Paste into a fresh project. The camera pads plane coordinates with zero. JSON stores full precision and pixel placement. Restore view keeps your current graph and time.',
      )
      const code = document.createElement('textarea')
      code.setAttribute('aria-label', 'Workbench projection source')
      code.readOnly = true
      code.rows = 6
      code.value = s.source
      code.onfocus = () => code.select()
      dialog.append(code)
    } catch (e) {
      status.textContent = (e as Error).message
    }
    dialog.showModal()
    dialog.scrollTop = 0
  }
}
