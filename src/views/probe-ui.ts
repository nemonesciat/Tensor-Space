import { studioElement } from './lab-window.ts'
import { studioFile, check } from '../project/archive.ts'
import { zeroPairs } from '../schematic/compounds.ts'
import { Vector3 as V } from 'three'
import katex from 'katex'
import { measure, action, frame, formula } from '../schematic/probe.ts'
import { aimAlong, captureProjection } from '../schematic/camera.ts'
import { projectionMenu, type SplitView } from './camera-ui.ts'
import type { NodeResult } from '../schematic/schematic.ts'
const $ = (id: string) => studioElement(id)
const palette = ['#55ddff', '#ffbd66', '#bc96ff', '#72efd0', '#ff95b6']
const fmt = (n: number) => String(+n.toPrecision(4))
const vec = (v: V) => '(' + v.toArray().map(fmt).join(', ') + ')'
const white = '#f0f6ff'
const origin = new V()
function shape(lattice: boolean) {
  const paths: V[][] = []
  if (lattice) {
    for (let i = -2; i <= 2; i++)
      for (let j = -2; j <= 2; j++)
        for (let axis = 0; axis < 3; axis++) {
          paths.push(
            [-1, 1].map((k) =>
              new V()
                .setComponent(axis, k * 0.67)
                .setComponent((axis + 1) % 3, i * 0.335)
                .setComponent((axis + 2) % 3, j * 0.335),
            ),
          )
        }
  } else {
    for (let i = 0; i < 12; i++) {
      const u = (i * Math.PI) / 12
      const row = [],
        ring = []
      for (let j = 0; j <= 64; j++) {
        const a = (j * Math.PI) / 32
        row.push(new V(Math.sin(a) * Math.cos(u), Math.cos(a), Math.sin(a) * Math.sin(u)))
        ring.push(new V(Math.sin(u) * Math.cos(a), Math.cos(u), Math.sin(u) * Math.sin(a)))
      }
      paths.push(row, ring)
    }
  }
  return paths
}
const grids = [shape(false), shape(true)]
export function probeUI(pause: () => void, split: SplitView) {
  const canvas = $('probeCanvas') as HTMLCanvasElement,
    ctx = canvas.getContext('2d')!
  const sliders = Array.from($('probeControls').querySelectorAll('input'))
  let graph: NodeResult[] = [],
    chosen: NodeResult,
    tip = [0, 0],
    yaw = 0.52,
    pitch = 0.38,
    time = 0,
    cancellations = 0,
    lockedSize = 0,
    lastSize = 2,
    zoom = 1,
    scale = 1,
    chain = true
  let drag: { id: number; x: number; y: number; probe: boolean; scale: number } | undefined
  let component = -1
  const point = new V(1, 0.8, 0.5)
  function paint() {
    const w = canvas.clientWidth,
      h = canvas.clientHeight
    if (!chosen || w < 4 || h < 4) return
    const ratio = Math.min(2, devicePixelRatio)
    if (canvas.width !== Math.round(w * ratio) || canvas.height !== Math.round(h * ratio)) {
      canvas.width = Math.round(w * ratio)
      canvas.height = Math.round(h * ratio)
    }
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0)
    ctx.clearRect(0, 0, w, h)
    const { right, up, front } = frame(yaw, pitch)
    const xy = (v: V) => [w * 0.5 + scale * v.dot(right), h * 0.47 - scale * v.dot(up)]
    const legend = $('probeLegend')
    legend.replaceChildren()
    if (chosen.axes) {
      const [rows, cols] = chosen.axes.sizes,
        stride = chosen.value.length / (rows * cols)
      const data = Array.from({ length: rows * cols }, (_, i) => chosen.value[i * stride])
      const max = Math.max(1e-12, ...data.map(Math.abs))
      const side = Math.min((w - 24) / cols, (h - 50) / rows, 96)
      if (side < 3) return
      ctx.save()
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.font = '14px Consolas'
      data.forEach((v, i) => {
        const x = w / 2 + ((i % cols) - cols / 2) * side,
          y = h / 2 + (Math.floor(i / cols) - rows / 2) * side
        ctx.fillStyle = v < 0 ? '#ffb668' : '#55ddff'
        ctx.globalAlpha = 0.09 + (0.6 * Math.abs(v)) / max
        ctx.fillRect(x, y, side - 2, side - 2)
        ctx.fillStyle = white
        ctx.globalAlpha = 1
        if (side >= 30) ctx.fillText(fmt(v), x + side / 2, y + side / 2, side - 6)
      })
      ctx.restore()
      legend.textContent =
        'Rows ' +
        chosen.axes.labels[0] +
        ' · columns ' +
        chosen.axes.labels[1] +
        (stride > 1 ? ' · other indices fixed at 1' : '')
      $('probeResult').textContent =
        'Order ' +
        chosen.axes.labels.length +
        ' · ' +
        chosen.value.length +
        ' components · cyan positive · amber negative'
      return
    }
    let info: ReturnType<typeof measure>
    try {
      info = measure(graph, chosen.name, point)
    } catch (e) {
      $('probeResult').textContent = (e as Error).message
      return
    }
    const { terms, total } = info
    const ends: V[] = []
    let cursor = origin.clone()
    const arrows = terms.map((t, i) => {
      const start = chain ? cursor : origin
      cursor = start.clone().add(t.v)
      ends.push(cursor)
      const color = palette[i % palette.length]
      const tag = document.createElement('span')
      tag.style.color = color
      tag.textContent = (t.sign < 0 ? '−' : '') + t.name + ' ' + vec(t.v)
      legend.append(tag)
      return { start, end: cursor, color }
    })
    const extent = Math.max(
      1.35,
      point.length(),
      total.length(),
      ...ends.map((p) => p.length()),
      ...terms.map((t) => Math.hypot(...t.matrix) * 0.59),
    )
    lastSize = extent
    const size = lockedSize || extent
    scale = drag?.probe ? drag.scale : (zoom * Math.min(w, h) * 0.375) / size
    const text = (p: V, label: string, color: string, dx = 8, dy = -8) => {
      const [x, y] = xy(p)
      ctx.font = '600 13px Consolas, monospace'
      ctx.fillStyle = color
      ctx.strokeStyle = '#071224'
      ctx.lineWidth = 3
      ctx.strokeText(label, x + dx, y + dy)
      ctx.fillText(label, x + dx, y + dy)
    }
    const line = (a: V, b: V, c: string, width = 1) => {
      const [x, y] = xy(a),
        [u, v] = xy(b)
      ctx.beginPath()
      ctx.moveTo(x, y)
      ctx.lineTo(u, v)
      ctx.strokeStyle = c
      ctx.lineWidth = width
      ctx.stroke()
    }
    const dot = (p: V, r: number, c: string) => {
      const [x, y] = xy(p)
      ctx.beginPath()
      ctx.arc(x, y, r, 0, 2 * Math.PI)
      ctx.fillStyle = c
      ctx.fill()
    }
    if (lockedSize && scale < Math.hypot(w, h)) {
      ctx.save()
      ctx.setLineDash([3, 6])
      ctx.strokeStyle = '#ecf5ff99'
      ctx.beginPath()
      ctx.arc(w * 0.5, h * 0.47, scale, 0, 2 * Math.PI)
      ctx.stroke()
      ctx.restore()
    }
    const limit = size * 1.02
    for (let j = -4; j <= 4; j++) {
      const u = (j * limit) / 4
      line(new V(-limit, 0, u), new V(limit, 0, u), '#23394e')
      line(new V(u, 0, -limit), new V(u, 0, limit), '#23394e')
    }
    for (let i = 0; i < 3; i++) {
      const v = new V().setComponent(i, limit)
      line(v.clone().negate(), v, '#557089')
      text(v, 'xyz'[i], '#adc9df')
    }
    const mode = ($('probeShape') as HTMLSelectElement).selectedIndex
    if (mode < 2)
      for (const [i, t] of terms.entries()) {
        if (!t.matrix.length) continue
        ctx.strokeStyle = palette[i % palette.length]
        ctx.lineWidth = 0.95
        for (const path of grids[mode]) {
          ctx.beginPath()
          let depth = 0
          path.forEach((p, j) => {
            const v = action(t.matrix, p)
            depth += v.dot(front)
            const [x, y] = xy(v)
            if (j) ctx.lineTo(x, y)
            else ctx.moveTo(x, y)
          })
          ctx.globalAlpha = Math.max(
            0.07,
            Math.min(0.48, 0.24 + (depth / path.length / size) * 0.22),
          )
          ctx.stroke()
        }
        ctx.globalAlpha = 1
      }
    if (chain && terms.length === 3) {
      ctx.beginPath()
      ;[origin, ...ends].forEach((v, i) => {
        const [x, y] = xy(v)
        if (i) ctx.lineTo(x, y)
        else ctx.moveTo(x, y)
      })
      ctx.fillStyle = '#84e8ff12'
      ctx.fill()
    }
    ctx.setLineDash([4, 5])
    line(origin, point, '#ecf5ff9c', 1.5)
    ctx.setLineDash([])
    function arrow(a: V, b: V, c: string) {
      const [x, y] = xy(a),
        [u, v] = xy(b)
      const len = Math.hypot(u - x, v - y)
      if (len < 1) return
      const head = Math.min(13, len * 0.35)
      ctx.save()
      ctx.translate(x, y)
      ctx.rotate(Math.atan2(v - y, u - x))
      ctx.shadowBlur = 10
      ctx.shadowColor = c
      ctx.fillStyle = c
      ctx.fillRect(0, -1.8, len - head + 2, 3.6)
      ctx.beginPath()
      ctx.moveTo(len, 0)
      ctx.lineTo(len - head, -head * 0.43)
      ctx.lineTo(len - head, head * 0.43)
      ctx.closePath()
      ctx.fill()
      ctx.restore()
    }
    if (!cancellations && terms.length > 1 && total.length() > 1e-10)
      arrow(origin, total, '#ff658a')
    for (const { start, end, color } of arrows) arrow(start, end, color)
    if (chosen.kind === 'map' && component >= 0 && component < 9) {
      const i = Math.floor(component / 3),
        j = component % 3
      const contribution = chosen.value[component] * point.getComponent(j)
      const v = new V().setComponent(i, contribution)
      arrow(origin, v, '#ffce63')
      text(
        v,
        chosen.name + (i + 1) + (j + 1) + ' p' + (j + 1) + ' = ' + fmt(contribution),
        '#ffce63',
        8,
        -14,
      )
    }
    dot(origin, 3, white)
    text(origin, 'O', '#b0c0dc', -15, 16)
    dot(point, 9, '#ebfcff55')
    dot(point, 5, white)
    tip = xy(point)
    text(point, 'p', white)
    const result = $('probeResult')
    result.textContent =
      terms.length > 1
        ? 'Sum ' +
          vec(total) +
          '   ·   3D gap ' +
          fmt(total.length()) +
          '   ·   projected gap ' +
          fmt(Math.hypot(total.dot(right), total.dot(up))) +
          '   ·   ' +
          (total.length() < 1e-10 ? 'closed at this probe (10⁻¹⁰)' : 'open at this probe')
        : info.pairing !== undefined
          ? 'Covector shown via Euclidean dual · α(p) = ' + fmt(info.pairing)
          : chosen.kind === 'bilinear'
            ? 'Arrows show T(p,p). Geometry uses the bound map T(p, ·).'
            : chosen.kind === 'map'
              ? 'Image of p · length ' + fmt(total.length())
              : chosen.kind === 'vector'
                ? 'Vector length ' + fmt(total.length())
                : 'Scalar action on p'
    if (cancellations)
      result.textContent =
        chosen.name +
        ' = 0 exactly at this t · ' +
        cancellations +
        ' cancelling pairs · floating-point residual ' +
        fmt(total.length())
    else if (['map', 'scalar'].includes(chosen.kind) && point.length())
      result.textContent += ' · length ratio ' + fmt(total.length() / point.length()) + '×'
    if (lockedSize)
      result.textContent +=
        ' · dashed unit circle · ' +
        fmt(scale) +
        ' px/unit' +
        (extent * scale > Math.min(w, h) * 0.45 ? ' · zoom out for extent' : '')
  }
  function update() {
    sliders.forEach((s, i) => {
      s.value = String(point.getComponent(i))
      s.nextElementSibling!.textContent = (+s.value).toFixed(2)
    })
    paint()
  }
  sliders.forEach(
    (s, i) =>
      (s.oninput = () => {
        point.setComponent(i, +s.value)
        update()
      }),
  )
  $('probeShape').onchange = paint
  function sumMode(value: boolean) {
    chain = value
    $('sumView').classList.toggle('on', chain)
    $('originView').classList.toggle('on', !chain)
    paint()
  }
  $('sumView').onclick = () => sumMode(true)
  $('originView').onclick = () => sumMode(false)
  function lock(v: boolean) {
    lockedSize = v ? lastSize : 0
    $('fixedProbe').classList.toggle('on', v)
    $('fixedProbe').setAttribute('aria-pressed', String(v))
    $('fixedProbe').textContent = v ? 'Scale locked' : 'Lock scale'
  }
  $('fixedProbe').onclick = () => {
    lock(!lockedSize)
    paint()
  }
  $('probeFit').onclick = () => {
    lock(false)
    yaw = 0.52
    pitch = 0.38
    zoom = 1
    point.set(1, 0.8, 0.5)
    update()
  }
  const shapeSelect = $('probeShape') as HTMLSelectElement
  projectionMenu(
    split,
    () => {
      pause()
      return captureProjection(
        {
          yaw,
          pitch,
          zoom,
          lockedSize,
          chain,
          mode: shapeSelect.selectedIndex,
          probe: point.toArray(),
        },
        { width: canvas.clientWidth, height: canvas.clientHeight, scale },
        chosen,
        time,
        measure(graph, chosen.name, point),
      )
    },
    (vector) => {
      const direction = aimAlong(new V().fromArray(vector))
      yaw = direction.yaw
      pitch = direction.pitch
      sumMode(true)
    },
    (view) => {
      yaw = view.yaw
      pitch = view.pitch
      zoom = view.zoom
      point.fromArray(view.probe)
      shapeSelect.selectedIndex = view.mode
      lock(Boolean(view.lockedSize))
      lockedSize = view.lockedSize
      sumMode(view.chain)
      update()
    },
  )
  canvas.onpointerdown = (e) => {
    if (drag || e.button !== 0) return
    canvas.setPointerCapture(e.pointerId)
    drag = {
      id: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      probe: Math.hypot(e.offsetX - tip[0], e.offsetY - tip[1]) < 18,
      scale,
    }
  }
  canvas.onpointermove = (e) => {
    if (!drag || e.pointerId !== drag.id) return
    const dx = e.clientX - drag.x,
      dy = e.clientY - drag.y
    drag.x = e.clientX
    drag.y = e.clientY
    if (drag.probe) {
      const { right, up } = frame(yaw, pitch)
      point
        .addScaledVector(right, dx / drag.scale)
        .addScaledVector(up, -dy / drag.scale)
        .clampScalar(-2, 2)
      update()
    } else {
      yaw -= dx * 0.008
      pitch = Math.max(-Math.PI / 2, Math.min(Math.PI / 2, pitch + dy * 0.008))
      paint()
    }
  }
  canvas.onlostpointercapture = () => {
    drag = undefined
    paint()
  }
  canvas.onwheel = (e) => {
    e.preventDefault()
    zoom = Math.max(1e-12, Math.min(1000, zoom * Math.exp(-e.deltaY * 0.001)))
    paint()
  }
  studioFile.register(
    'camera',
    () => ({
      yaw,
      pitch,
      zoom,
      lockedSize,
      chain,
      mode: shapeSelect.selectedIndex,
      probe: point.toArray(),
    }),
    (v) => {
      check(
        Array.isArray(v.probe) &&
          v.probe.length === 3 &&
          [...v.probe, v.yaw, v.pitch, v.zoom, v.lockedSize].every(Number.isFinite) &&
          v.zoom >= 1e-12 &&
          v.zoom <= 1000 &&
          v.lockedSize >= 0 &&
          typeof v.chain === 'boolean' &&
          [0, 1, 2].includes(v.mode),
      )
      return () => {
        yaw = v.yaw
        pitch = v.pitch
        zoom = v.zoom
        point.fromArray(v.probe)
        shapeSelect.selectedIndex = v.mode
        lock(!!v.lockedSize)
        lockedSize = v.lockedSize
        sumMode(v.chain)
        update()
      }
    },
  )
  new ResizeObserver(paint).observe(canvas)
  return {
    camera: (key: string) => {
      if (key === '+' || key === '−')
        zoom = Math.max(1e-12, Math.min(1000, zoom * (key === '+' ? 1.25 : 0.8)))
      else if (['XY', 'XZ', 'YZ'].includes(key)) {
        yaw = key === 'YZ' ? -Math.PI / 2 : 0
        pitch = key === 'XZ' ? -Math.PI / 2 : 0
      } else point.set(+(key === 'x'), +(key === 'y'), +(key === 'z'))
      update()
    },
    highlight: (index: number) => {
      if (component !== index) {
        component = index
        paint()
      }
    },
    normal: () => frame(yaw, pitch).front.toArray(),
    snapshot: () => ({
      probe: point.toArray(),
      yaw: ((yaw * 180) / Math.PI) % 360,
      pitch: (pitch * 180) / Math.PI,
    }),
    draw: (nodes: NodeResult[], n: NodeResult, at: number) => {
      graph = nodes
      time = at
      chosen = n
      cancellations = n.kind === 'map' ? zeroPairs(graph, n.name, at) : 0
      for (const id of ['probeTools', 'probeNote', 'probeControls'])
        $(id).style.display = n.axes ? 'none' : ''
      const eq = $('nodeFormula')
      katex.render(formula(n, graph), eq, { throwOnError: false, trust: false, strict: false })
      const keys = $('indexKeys')
      keys.replaceChildren()
      for (const key of n.indices?.sum ?? []) {
        const b = document.createElement('button')
        b.textContent = 'Σ ' + key + ' · trace wires'
        const highlight = (on: boolean) => {
          for (const card of $('benchCards').querySelectorAll<HTMLElement>('.mathCard')) {
            const name = card.dataset.name!
            card.classList.toggle(
              'traced',
              on && n.args.some((v, i) => v === name && n.indices!.slots[i].includes(key)),
            )
          }
          for (const wire of $('cables').querySelectorAll<SVGPathElement>('path'))
            wire.classList.toggle(
              'traced',
              on &&
                wire.dataset.to === n.name &&
                n.indices!.slots[Number(wire.dataset.port)]?.includes(key),
            )
        }
        b.onmouseenter = b.onfocus = () => highlight(true)
        b.onmouseleave = b.onblur = () => highlight(false)
        keys.append(b)
      }
      update()
    },
  }
}
export function panelControls() {
  const panels = $('benchPanels'),
    surface = $('benchSurface')
  for (const key of ['bothPanes', 'graphPane', 'plotPane']) {
    $(key).onclick = () => {
      panels.classList.toggle('graphOnly', key === 'graphPane')
      panels.classList.toggle('plotOnly', key === 'plotPane')
      for (const id of ['bothPanes', 'graphPane', 'plotPane'])
        $(id).classList.toggle('on', id === key)
    }
  }
  $('toggleDock').onclick = () =>
    $('toggleDock').classList.toggle('on', !panels.classList.toggle('noDock'))
  for (const id of ['plotHandle', 'dockHandle']) {
    const divider = $(id),
      dock = id === 'dockHandle'
    function adjust(x: number, y: number) {
      if (dock) {
        const r = panels.getBoundingClientRect()
        const width = panels.classList.contains('flipped') ? x - r.left : r.right - x
        panels.style.setProperty(
          '--dockWidth',
          Math.max(260, Math.min(width, r.width * 0.53)) + 'px',
        )
      } else {
        const r = surface.getBoundingClientRect(),
          stacked = matchMedia('(max-width:1650px)').matches
        const size = stacked ? (y - r.top) / r.height : (r.right - x) / r.width
        panels.style.setProperty(
          stacked ? '--probeHeight' : '--probeWidth',
          100 * Math.max(0.25, Math.min(size, 0.82)) + '%',
        )
      }
    }
    divider.onpointerdown = (e) => {
      divider.setPointerCapture(e.pointerId)
      divider.onpointermove = (m) => adjust(m.clientX, m.clientY)
      divider.onlostpointercapture = () => (divider.onpointermove = null)
    }
    divider.onkeydown = (e) => {
      if (!e.key.startsWith('Arrow')) return
      e.preventDefault()
      const r = divider.getBoundingClientRect()
      adjust(
        r.x + r.width / 2 + (e.key === 'ArrowLeft' ? -24 : e.key === 'ArrowRight' ? 24 : 0),
        r.y + r.height / 2 + (e.key === 'ArrowUp' ? -24 : e.key === 'ArrowDown' ? 24 : 0),
      )
    }
  }
}
