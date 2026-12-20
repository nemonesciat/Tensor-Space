import { studioFile, check } from '../project/archive.ts'
import { fieldPaint } from './field-paint.ts'
import { gramView } from './gram-view.ts'
import { lab, fmt, type Insert } from './lab-kit.ts'
import { scene, terrain, paths, type Scene } from './relief-plot.ts'
import { relief, travel, type Pin } from '../tensorscript/fields/relief.ts'
import { drawSphere } from './sphere-draw.ts'

export function reliefUI(insert: Insert) {
  const { q, open, play, stop, panel, transfer } = lab(
    'reliefLab',
    'Metric sculptor · geodesic bundles',
    `
 <div class="controls"><select aria-label="Metric scene" data-preset><option>Focusing hill</option><option>Spreading well</option><option>Two pins</option><option>Flat plane</option><option>Directional stretch</option><option>Gram · area and duals</option><option>Turning axes</option><option>Metric calculus</option></select>
 <button data-paint aria-pressed="false">Scalar field</button><button data-measure aria-pressed="false">Area & duals</button><button data-move aria-pressed="false">Move pins</button><button data-remove>Remove</button><button data-undo>Undo</button><button data-top aria-pressed="false">Overhead</button><button data-clear>Flatten</button></div>
 <small>Drag the purple handle to stretch and turn. Drag a numbered pin vertically to change height. Shift-drag a numbered pin to move it. Add up to three pins. The dashed line is the flat central path.</small>
 <div class="controls"><select aria-label="Active pin" data-pin></select><button data-add>Add pin</button></div>
 <div class="ranges"></div>
 <div data-fieldbox hidden></div>
 <div data-gram hidden></div>
 <div class="reliefColumns" data-bundle><div><canvas data-chart width="1600" height="1114" aria-label="Editable metric with eleven geodesics and signed separation graph"></canvas>
 <div class="controls"><button data-play class="prep">Play</button><input class="grow" aria-label="Proper time" data-tick type="range" min="0" max="192" value="132"><button data-focus-time>First focus</button><button data-end>End</button></div>
 <p>Height shows mean log length φ. Ellipses are local metric unit circles. <b style="color:#62efd7">Teal K &gt; 0</b> focuses nearby paths. <b style="color:#ffae61">Amber K &lt; 0</b> spreads them. The graph tracks signed separation J along the gold path.</p>
 </div><div><strong>Free-fall cloud</strong>
 <div class="controls"><button data-smaller aria-label="Zoom out">−</button><button data-bigger aria-label="Zoom in">+</button><button data-fit>Fit now</button><button data-wide>Enlarge</button><button data-camera>Reset view</button></div><small data-scale></small><canvas data-cloud width="800" height="600" aria-label="Cloud in a parallel frame. Drag to orbit."></canvas>
 <output data-reading></output><p data-note></p><button data-insert>Insert separation map</button></div></div>
 <div class="controls"><button class="prep" data-send>Open in Manifold Laboratory</button><button data-save>Save .tsr</button></div>
 <details><summary>Live TensorScript · metric and curvature</summary><pre data-code style="white-space:pre-wrap;overflow-wrap:anywhere"></pre></details>
 <details><summary>What is being sculpted?</summary><p>Each pin contributes h exp(−r²/w²) to φ. With zero stretch the line element is exp(2φ)(dx² + dy²) + dz² − dt². Stretch changes reciprocal length factors along perpendicular axes and keeps the area scale exp(2φ). Overlapping pins combine by doubled angles. This relief is a graph of φ, not an embedding of the metric. Rays start heading right with unit spatial speed and dt/ds = √2. Paths can leave this chart window.</p>
 <p>The 256 cloud dots visualize infinitesimal separations with zero initial relative velocity. Only the transverse direction evolves, by J″ = −KJ. A negative J means passage through a focus. The eleven independent rays need not start with the same relative velocities as the cloud. Open the metric to compare the full four-dimensional calculation.</p></details>`,
    1120,
  )
  const chart = q<HTMLCanvasElement>('[data-chart]'),
    cloud = q<HTMLCanvasElement>('[data-cloud]'),
    c = chart.getContext('2d')!
  const gramBox = q<HTMLElement>('[data-gram]'),
    updateGram = gramView(gramBox)
  function showGram(visible: boolean) {
    gramBox.hidden = !visible
    q('[data-measure]').setAttribute('aria-pressed', String(visible))
  }
  q('[data-measure]').onclick = () => {
    showGram(Boolean(gramBox.hidden))
    paint()
  }
  const fieldBox = q<HTMLElement>('[data-fieldbox]')
  const painter = fieldPaint(fieldBox, updateSource)
  function showField(visible: boolean) {
    fieldBox.hidden = !visible
    q('[data-paint]').setAttribute('aria-pressed', String(visible))
  }
  function updateSource() {
    q('[data-code]').textContent = fieldBox.hidden ? m.field.source : painter.update(m.field)
  }
  q('[data-paint]').onclick = () => {
    showField(Boolean(fieldBox.hidden))
    updateSource()
  }
  const layer = document.createElement('canvas')
  layer.width = chart.width
  layer.height = chart.height
  const background = layer.getContext('2d')!
  background.scale(2, 2)
  const pin = q<HTMLSelectElement>('[data-pin]'),
    preset = q<HTMLSelectElement>('[data-preset]'),
    tick = q<HTMLInputElement>('[data-tick]')
  const initial = { x: 0, y: 0.45, height: 0.32, width: 1.1, angle: 0, stretch: 0 }
  let pins: Pin[] = [],
    active = 0,
    raised = true,
    move = false,
    yaw = 0.55,
    pitch = 0.26,
    m: Scene,
    scale = 1,
    zoom = 1,
    playing = false
  transfer(
    'Live hill · active height and width only · centered, isotropic, one pin',
    () => {
      pause()
      if (!pins[active]) throw Error('Select or add a pin first.')
      const { height, width } = pins[active]
      return 'LiveHill = reliefLab(' + height + ',' + width + ',t)'
    },
    true,
  )
  const history: Pin[][] = []
  const remember = () => {
    history.push(structuredClone(pins))
    if (history.length > 50) history.shift()
  }
  const keys = ['height', 'width', 'x', 'y', 'stretch', 'angle'] as const
  const sliders = keys.map((key, i) => {
    const label = document.createElement('label'),
      s = document.createElement('input'),
      out = document.createElement('input')
    s.type = 'range'
    s.min = ['-.4', '.55', '-3.5', '-2.5', '0', '-180'][i]
    s.max = ['.4', '1.6', '3.5', '2.5', '.25', '180'][i]
    s.step = i === 5 ? '1' : '.01'
    out.type = 'number'
    out.min = s.min
    out.max = s.max
    out.step = s.step
    out.setAttribute('aria-label', 'Pin ' + key)
    out.onchange = () => {
      if (out.value && out.validity.valid && pins.length) {
        remember()
        pins[active][key] = out.valueAsNumber
      }
      rebuild()
    }
    label.append(['Height', 'Width', 'x', 'y', 'Stretch', 'Axis °'][i], s, out)
    q('.ranges').append(label)
    let pending = false
    s.oninput = () => {
      if (!pending) remember()
      pending = true
      pins[active][key] = +s.value
      rebuild()
    }
    s.onchange = () => {
      pending = false
    }
    return { key, s, out }
  })
  function paint() {
    const i = +tick.value,
      p = m.central[i]
    const pinPoint = pins[active]
    if (!gramBox.hidden)
      updateGram(
        pinPoint ? { ...pinPoint, ...m.field.sample(pinPoint.x, pinPoint.y) } : undefined,
        p,
      )
    c.drawImage(layer, 0, 0)
    c.save()
    c.scale(2, 2)
    paths(c, m, i)
    c.restore()
    drawSphere(
      cloud,
      [
        [1, 0, 0],
        [0, p.j, 0],
        [0, 0, 1],
      ],
      yaw,
      pitch,
      scale * zoom,
      '#66ebd3',
      true,
    )
    q('[data-scale]').textContent = fmt(zoom) + '× · wheel to zoom · drag to orbit'
    q('[data-reading]').textContent =
      'τ ' +
      fmt(p.s) +
      '  ·  K ' +
      fmt(p.curvature) +
      '  ·  J ' +
      fmt(p.j) +
      '  ·  volume × ' +
      fmt(Math.abs(p.j))
    q('[data-note]').textContent =
      'Heading ' +
      fmt((180 * p.angle) / Math.PI) +
      '° · ' +
      (m.focus.length
        ? 'First focus near τ ' + fmt((m.focus[0] * travel) / 192)
        : 'No focus in this interval')
  }
  function pause() {
    stop()
    playing = false
    q('[data-play]').textContent = 'Play'
  }
  function rebuild() {
    pause()
    active = Math.max(0, Math.min(active, pins.length - 1))
    pin.replaceChildren(...pins.map((_, i) => new Option('Pin ' + (i + 1), String(i))))
    pin.selectedIndex = active
    q('[data-add]').disabled = pins.length === 3
    q('[data-undo]').disabled = !history.length
    q('[data-remove]').disabled = pin.disabled = !pins.length
    for (const { key, s, out } of sliders) {
      s.disabled = !pins.length
      out.disabled = !pins.length
      out.value = pins.length ? (s.value = String(pins[active][key] ?? 0)) : ''
    }
    m = scene(pins, raised)
    scale = 110 / Math.max(1, ...m.central.map((p) => Math.abs(p.j)))
    q('[data-focus-time]').disabled = !m.focus.length
    updateSource()
    q('[role=status]').textContent = ''
    terrain(background, m, active)
    paint()
  }
  function load(i: number) {
    preset.selectedIndex = i
    active = 0
    pins =
      i === 3
        ? []
        : i === 2
          ? [
              { ...initial, x: -1.1 },
              { ...initial, x: 1.15, y: -0.6, height: -0.26 },
            ]
          : [{ ...initial, height: i ? -0.32 : 0.32 }]
    if (i >= 4) {
      pins =
        i === 6
          ? [
              { ...initial, x: -0.8, stretch: 0.23, angle: 15, height: 0 },
              { ...initial, x: 0.8, y: -0.25, stretch: 0.23, angle: 75, height: 0 },
            ]
          : [{ ...initial, stretch: 0.23, angle: 35, height: 0 }]
      raised = false
      q('[data-top]').setAttribute('aria-pressed', 'true')
    }
    showGram(i === 5)
    showField(i === 7)
    if (i === 7) painter.reset()
    tick.value = '132'
    rebuild()
  }
  preset.onchange = () => {
    remember()
    load(preset.selectedIndex)
  }
  pin.onchange = () => {
    active = pin.selectedIndex
    rebuild()
  }
  q('[data-add]').onclick = () => {
    remember()
    active = pins.length
    pins.push({ ...initial, x: [0, -1.6, 1.6][active] })
    rebuild()
  }
  q('[data-remove]').onclick = () => {
    remember()
    pins.splice(active, 1)
    rebuild()
  }
  q('[data-clear]').onclick = () => {
    remember()
    pins = []
    rebuild()
  }
  q('[data-undo]').onclick = () => {
    if (history.length) {
      pins = history.pop()!
      rebuild()
    }
  }
  q('[data-top]').onclick = () => {
    raised = !raised
    q('[data-top]').setAttribute('aria-pressed', String(!raised))
    rebuild()
  }
  q('[data-move]').onclick = () => {
    move = !move
    q('[data-move]').setAttribute('aria-pressed', String(move))
  }
  const xy = (e: PointerEvent) => {
    const r = chart.getBoundingClientRect()
    return [((e.clientX - r.left) * 800) / r.width, ((e.clientY - r.top) * 557) / r.height]
  }
  let x = 0,
    y = 0,
    start: Pin,
    turning = false,
    moving = false
  const limit = (n: number, max: number) => Math.round(100 * Math.max(-max, Math.min(max, n))) / 100
  chart.onpointerdown = (e) => {
    if (!e.isPrimary || e.button !== 0) return
    ;[x, y] = xy(e)
    const h = m.handles[active]
    turning = !!h && Math.hypot(x - h[0], y - h[1]) < 17
    if (turning) {
      remember()
      chart.setPointerCapture(e.pointerId)
      return
    }
    if (y > 463) {
      pause()
      tick.value = String(((x - 40) * 192) / 720)
      paint()
      return
    }
    const hit = m.centers.findIndex(([a, b]) => Math.hypot(x - a, y - b) < 22)
    if (hit < 0 && pins.length === 3) {
      q('[role=status]').textContent = 'Three pins in use. Move or remove one.'
      return
    }
    remember()
    if (hit < 0) {
      active = pins.length
      pins.push({
        ...initial,
        x: limit((x - 400) / 93, 3.5),
        y: limit((230 - y) / (raised ? 57 : 78), 2.5),
        height: 0,
      })
    } else active = hit
    start = { ...pins[active] }
    moving = e.shiftKey || move
    chart.setPointerCapture(e.pointerId)
    rebuild()
  }
  chart.onpointermove = (e) => {
    if (!chart.hasPointerCapture(e.pointerId) || !pins[active]) return
    const [a, b] = xy(e),
      p = pins[active]
    if (turning) {
      const [cx, cy] = m.centers[active],
        dx = a - cx,
        dy = cy - b
      p.angle = Math.round((Math.atan2(dy, dx) * 180) / Math.PI)
      p.stretch = Math.max(0, limit((Math.hypot(dx, dy) - 32) / 144, 0.25))
    } else if (moving) {
      p.x = limit(start.x + (a - x) / 93, 3.5)
      p.y = limit(start.y + (y - b) / (raised ? 57 : 78), 2.5)
    } else p.height = limit(start.height + (y - b) / 200, 0.4)
    rebuild()
  }
  function magnify(z: number) {
    zoom = Math.max(0.125, Math.min(100, z))
    paint()
  }
  cloud.onwheel = (e) => {
    e.preventDefault()
    magnify(zoom * Math.exp(-0.002 * e.deltaY))
  }
  q('[data-smaller]').onclick = () => magnify(zoom / 1.3)
  q('[data-bigger]').onclick = () => magnify(zoom * 1.3)
  q('[data-fit]').onclick = () =>
    magnify(115 / (scale * Math.max(1, Math.abs(m.central[+tick.value].j))))
  q('[data-wide]').onclick = () => {
    const wide = q('[data-bundle]').classList.toggle('wideCloud')
    q('[data-wide]').textContent = wide ? 'Compact' : 'Enlarge'
  }
  q('[data-camera]').onclick = () => {
    yaw = 0.55
    pitch = 0.26
    magnify(1)
  }
  cloud.onpointerdown = (e) => {
    cloud.setPointerCapture(e.pointerId)
    x = e.clientX
    y = e.clientY
  }
  cloud.onpointermove = (e) => {
    if (cloud.hasPointerCapture(e.pointerId)) {
      yaw += (e.clientX - x) / 100
      pitch += (e.clientY - y) / 100
      x = e.clientX
      y = e.clientY
      paint()
    }
  }
  tick.oninput = () => {
    pause()
    paint()
  }
  q('[data-end]').onclick = () => {
    pause()
    tick.value = '192'
    paint()
  }
  q('[data-focus-time]').onclick = () => {
    pause()
    tick.value = String(Math.round(m.focus[0]))
    paint()
  }
  q('[data-play]').onclick = () => {
    if (playing) return pause()
    let i = +tick.value === 192 ? 0 : +tick.value
    playing = true
    q('[data-play]').textContent = 'Pause'
    play((dt) => {
      i += dt / 38
      tick.value = String(Math.floor(i))
      paint()
      if (i >= 192) pause()
      return playing
    })
  }
  q('[data-insert]').onclick = () => {
    pause()
    q('[role=status]').textContent = insert(
      'Cloud = matrix(1,0,0,0,' + Number(m.central[+tick.value].j.toFixed(12)) + ',0,0,0,1)',
    )
  }
  q('[data-send]').onclick = () => {
    pause()
    document.getElementById('bench')!.dispatchEvent(
      new CustomEvent('sculpted-field', {
        detail: { ...m.field, source: q('[data-code]').textContent },
      }),
    )
  }
  q('[data-save]').onclick = () => {
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([q('[data-code]').textContent!], { type: 'text/plain' }))
    a.download = 'sculpted-metric.tsr'
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 4000)
  }
  document.getElementById('bench')!.addEventListener('metric-sculpt', (event) => {
    const i = (event as CustomEvent<number>).detail
    if (i >= 0) {
      if (m) remember()
      load(i)
    } else if (!m) load(0)
    open()
  })
  studioFile.register(
    'sculptor',
    () => ({
      pins: m ? pins : [initial],
      active,
      raised,
      yaw,
      pitch,
      zoom,
      tick: +tick.value,
      preset: preset.selectedIndex,
      field: !fieldBox.hidden,
      gram: !gramBox.hidden,
      wide: q('[data-bundle]').classList.contains('wideCloud'),
    }),
    (raw) => {
      check(
        Array.isArray(raw.pins) &&
          raw.pins.length <= 3 &&
          Number.isInteger(raw.active) &&
          raw.active >= 0 &&
          raw.active < Math.max(1, raw.pins.length),
      )
      relief(raw.pins)
      check(
        [raw.yaw, raw.pitch, raw.zoom].every(Number.isFinite) &&
          raw.zoom >= 0.125 &&
          raw.zoom <= 100 &&
          Number.isInteger(raw.tick) &&
          raw.tick >= 0 &&
          raw.tick <= 192 &&
          [raw.field, raw.gram, raw.wide, raw.raised].every((v) => typeof v === 'boolean') &&
          Number.isInteger(raw.preset) &&
          raw.preset >= 0 &&
          raw.preset < preset.options.length,
      )
      return () => {
        history.length = 0
        pins = raw.pins
        active = raw.active
        raised = raw.raised
        yaw = raw.yaw
        pitch = raw.pitch
        zoom = raw.zoom
        tick.value = String(raw.tick)
        preset.selectedIndex = raw.preset
        q('[data-top]').setAttribute('aria-pressed', String(!raised))
        showField(raw.field)
        showGram(raw.gram)
        if (raw.wide !== q('[data-bundle]').classList.contains('wideCloud'))
          q('[data-wide]').click()
        rebuild()
      }
    },
  )
  new MutationObserver(() => {
    if (panel.hidden) pause()
    else if (!m) load(0)
  }).observe(panel, { attributes: true, attributeFilter: ['hidden'] })
}
