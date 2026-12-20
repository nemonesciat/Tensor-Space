import { studioFile, check } from '../project/archive.ts'
import { cell, coords, diffuse, edges, sheetSource, type Seam } from '../algebra/sheets.ts'
import { lab, fmt } from './lab-kit.ts'

export function sheetsUI() {
  const { q, open, play, stop, panel, transfer } = lab(
    'sheetLab',
    'Stitched sheets · four-axis diffusion',
    `
 <div class="controls"><select data-dim aria-label="Coupled axes"><option value="2">Sheets · xy</option><option value="3">Cubes · xyz</option><option value="4" selected>Four axes · xyzw</option></select>
 <select data-seam aria-label="Join x faces"><option value="open">Open x faces</option><option value="wrap">Join x faces</option><option value="flip" selected>Join x · reverse y</option></select>
 <button data-go class="prep">Play</button><button data-step>Step</button><button data-rewind>Rewind</button><button data-seed>Pulse</button><button data-zero>Clear</button></div>
 <div class="controls"><label>Transfer <input data-rate type="range" min="0" max="0.125" step="0.005" value="0.1"><span data-factor></span></label>
 <select data-tool aria-label="Edit samples"><option>Inspect</option><option>Paint</option><option>Erase</option></select>
 <label>Value <input data-value type="number" min="-10" max="10" step="any" value="1" required style="width:75px"></label>
 <button data-save>Save T .tsr</button></div>
 <div class="reliefColumns"><div><strong>16 sheets · columns z · rows w</strong>
 <canvas data-atlas width="960" height="960" aria-label="Click a cell to select it in the xy sheet at z,w"></canvas>
 <small>x increases right, y down. White marks the probe. Gold outlines its neighbors. Teal is positive, amber negative.</small></div>
 <div><strong data-title></strong><canvas data-stack width="800" height="800" aria-label="Exploded cube at selected fourth coordinate"></canvas>
 <label>Layer spacing<input type="range" min="18" max="80" value="66" data-gap></label>
 <output class="score"></output></div></div>
 <details open><summary>Where did the pulse go?</summary><p>Step once. The right edge at y=0 sends heat to x=0 at y=3 across the flipped seam. Rewind, change the join, then step again. Switch from Sheets to Cubes to Four axes to connect adjacent layers and stacks. Indices start at zero.</p><p>Every edge transfers the selected fraction of the difference simultaneously. Unjoined faces have zero outward flux. Colors scale to the current largest absolute entry. Editing sets a new rewind point. Save exports the component array only.</p></details>`,
    990,
  )
  const atlas = q<HTMLCanvasElement>('[data-atlas]'),
    stack = q<HTMLCanvasElement>('[data-stack]')
  const select = (key: string) => q<HTMLSelectElement>('[data-' + key + ']')
  const dim = select('dim'),
    seam = select('seam'),
    tool = select('tool')
  const rate = q<HTMLInputElement>('[data-rate]'),
    gap = q<HTMLInputElement>('[data-gap]'),
    amount = q<HTMLInputElement>('[data-value]')
  let links = edges(seam.value as Seam, +dim.value),
    index = 3,
    values: number[] = Array(256).fill(0),
    initial = values.slice(),
    steps = 0,
    running = false
  transfer('Current diffusion samples · w,z,y,x · no solver history', () => {
    pause()
    const cells = values.flatMap((v, k) =>
      v === 0 ? [] : [[64, 16, 4, 1].map((d) => (Math.floor(k / d) % 4) + 1).join(',') + '=' + v],
    )
    return 'Diffusion = sheet(w:4,z:4,y:4,x:4; 0' + cells.map((x) => '; ' + x).join('') + ')'
  })
  function paint() {
    const peak = Math.max(...values.map(Math.abs))
    const neighbors = new Set(links.filter((pair) => pair.includes(index)).flat())
    const [x, y, z, w] = coords(index)
    const a = atlas.getContext('2d')!,
      b = stack.getContext('2d')!
    a.setTransform(2, 0, 0, 2, 0, 0)
    a.clearRect(0, 0, 480, 480)
    b.setTransform(2, 0, 0, 2, 0, 0)
    b.clearRect(0, 0, 400, 400)
    function tile(c: CanvasRenderingContext2D, i: number, size: number) {
      const t = peak ? Math.sqrt(Math.abs(values[i]) / peak) : 0
      const rgb = values[i] < 0 ? [238, 120, 43] : [40, 223, 185]
      c.fillStyle = 'rgb(' + rgb.map((v, k) => Math.round([12, 31, 50][k] + v * t)).join(',') + ')'
      c.fillRect(0, 0, size, size)
      c.strokeStyle = i === index ? 'white' : neighbors.has(i) ? '#ffbd58' : '#38516b'
      c.lineWidth = i === index ? 3 : neighbors.has(i) ? 2 : 1
      c.strokeRect(0, 0, size, size)
    }
    for (let row = 0; row < 4; row++)
      for (let col = 0; col < 4; col++) {
        const left = col * 120 + 10,
          top = row * 120 + 16
        a.fillStyle = row === w ? '#7effe2' : '#99afc7'
        a.font = '12px monospace'
        a.fillText('z' + col + ' · w' + row, left, top - 4)
        for (let j = 0; j < 4; j++)
          for (let i = 0; i < 4; i++) {
            a.save()
            a.translate(left + i * 25, top + j * 25)
            tile(a, cell(i, j, col, row), 23)
            a.restore()
          }
      }
    for (let layer = 3; layer >= 0; layer--) {
      const cy = 142 + (layer - 1.5) * Number(gap.value)
      b.fillStyle = layer === z ? 'white' : '#90afca'
      b.font = '13px monospace'
      b.fillText('z' + layer, 10, cy + 60)
      for (let j = 0; j < 4; j++)
        for (let i = 0; i < 4; i++) {
          b.save()
          b.translate(200 + 38 * (i - j), cy + 14 * (i + j))
          b.transform(1, 0.368, -1, 0.368, 0, 0)
          tile(b, cell(i, j, layer, w), 36)
          b.restore()
        }
    }
    q('[data-factor]').textContent = rate.value
    q('[data-title]').textContent = 'Cube · w = ' + w
    q('output').textContent =
      'T[' +
      [w, z, y, x].join(',') +
      '] = ' +
      values[index].toPrecision(5) +
      '\nStep ' +
      steps +
      ' · Sum ' +
      fmt(values.reduce((s, v) => s + v, 0)) +
      '\nPeak |T| ' +
      peak.toPrecision(4) +
      ' · ' +
      (neighbors.size - 1) +
      ' neighbors'
  }
  function pause() {
    stop()
    running = false
    q('[data-go]').textContent = 'Play'
  }
  function remember() {
    pause()
    initial = values.slice()
    steps = 0
    paint()
  }
  function seed(pulse: boolean) {
    values.fill(0)
    index = 3
    if (pulse) values[index] = 1
    remember()
  }
  function step() {
    values = diffuse(values, links, +rate.value)
    steps++
    paint()
  }
  q('[data-go]').onclick = () => {
    if (running) return pause()
    running = true
    q('[data-go]').textContent = 'Pause'
    let elapsed = 0
    play((dt) => {
      elapsed += dt
      if (elapsed >= 0.26) {
        step()
        elapsed = 0
      }
      return true
    })
  }
  q('[data-step]').onclick = () => {
    pause()
    step()
  }
  q('[data-rewind]').onclick = () => {
    pause()
    values = initial.slice()
    steps = 0
    paint()
  }
  q('[data-seed]').onclick = () => seed(true)
  q('[data-zero]').onclick = () => seed(false)
  dim.onchange = seam.onchange = () => {
    pause()
    links = edges(seam.value as Seam, +dim.value)
    paint()
  }
  gap.oninput = rate.oninput = paint
  atlas.onpointerdown = (e) => {
    const r = atlas.getBoundingClientRect(),
      u = (480 * (e.clientX - r.left)) / r.width,
      v = (480 * (e.clientY - r.top)) / r.height
    const x = Math.floor(((u % 120) - 10) / 25),
      y = Math.floor(((v % 120) - 16) / 25)
    if (x < 0 || y < 0 || x > 3 || y > 3 || u < 0 || v < 0 || u >= 480 || v >= 480) return
    index = cell(x, y, Math.floor(u / 120), Math.floor(v / 120))
    if (!tool.selectedIndex) return paint()
    if (tool.selectedIndex === 1 && !amount.reportValidity()) return
    values[index] = tool.selectedIndex === 1 ? +amount.value : 0
    remember()
  }
  q('[data-save]').onclick = () => {
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([sheetSource(values)], { type: 'text/plain' }))
    a.download = 'four-axis.tsr'
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 4000)
  }
  studioFile.register(
    'sheets',
    () => ({
      index,
      values,
      initial,
      steps,
      seam: seam.value,
      dim: dim.value,
      rate: +rate.value,
      gap: +gap.value,
    }),
    (raw) => {
      check(
        [raw.initial, raw.values].every(
          (a) =>
            Array.isArray(a) &&
            a.length === 256 &&
            a.every((v) => Number.isFinite(v) && Math.abs(v) <= 10.00001),
        ),
      )
      check(
        Number.isInteger(raw.index) &&
          raw.index >= 0 &&
          raw.index < 256 &&
          Number.isSafeInteger(raw.steps) &&
          raw.steps >= 0 &&
          ['open', 'wrap', 'flip'].includes(raw.seam) &&
          ['2', '3', '4'].includes(raw.dim) &&
          [raw.rate, raw.gap].every(Number.isFinite) &&
          raw.rate >= 0 &&
          raw.rate <= 0.125 &&
          raw.gap >= 18 &&
          raw.gap <= 80,
      )
      return () => {
        pause()
        index = raw.index
        values = raw.values
        initial = raw.initial
        steps = raw.steps
        seam.value = raw.seam
        dim.value = raw.dim
        rate.value = String(raw.rate)
        gap.value = String(raw.gap)
        tool.selectedIndex = 0
        links = edges(raw.seam as Seam, +raw.dim)
        paint()
      }
    },
  )
  new MutationObserver(() => {
    if (panel.hidden) pause()
  }).observe(panel, { attributeFilter: ['hidden'] })
  document.getElementById('bench')!.addEventListener('sheet-workshop', () => {
    dim.value = '4'
    seam.value = 'flip'
    tool.selectedIndex = 0
    rate.value = '0.1'
    links = edges('flip', 4)
    seed(true)
    open()
  })
  seed(true)
}
