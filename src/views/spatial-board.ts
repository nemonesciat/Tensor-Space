import { blockFrame, blockPose, buildBlock, cable } from './board-geometry.ts'
import { Vector3 as V, Quaternion, Euler } from 'three'
import type { NodeResult } from '../schematic/schematic.ts'
export type Space = Record<string, [number, number, number]>
type Point = [number, number]
export function rotation(yaw: number, pitch: number) {
  return new Quaternion().setFromEuler(new Euler(pitch, yaw, 0, 'XYZ'))
}
export function spatialBoard(
  graph: HTMLElement,
  sheet: HTMLElement,
  flat: Map<string, Point>,
  selected: () => string,
  save: (p: Space) => void,
  clean: () => boolean,
) {
  const cards = document.getElementById('benchCards')!,
    cables = document.getElementById('cables')!
  const tools = document.querySelector<HTMLElement>('#diagramWindow .quickTools')!
  const button = (text: string, fn: () => void) => {
    const b = document.createElement('button')
    b.textContent = text
    b.onclick = fn
    return b
  }
  const toggle = button('3D board', () => switchMode(!active))
  toggle.id = 'spatialToggle'
  const controls = document.createElement('span')
  controls.className = 'boardControls'
  const depth = document.createElement('output')
  const help = document.createElement('small')
  help.textContent =
    'Drag to orbit · Shift to pan · wheel to zoom · drag title to move · Alt-drag for depth · gold enters selection · mint leaves'
  help.className = 'boardHelp'
  let tracing = false
  const trace = button('Trace', () => {
    tracing = !tracing
    trace.setAttribute('aria-pressed', String(tracing))
    trace.textContent = tracing ? 'Show all' : 'Trace'
    draw()
  })
  trace.title = 'Highlight all upstream inputs and downstream results of the selected object'
  controls.append(
    trace,
    button('Fit', fit),
    button('Wires', () => {
      const on = graph.classList.toggle('wireFocus')
      wireFocus.setAttribute('aria-pressed', String(on))
    }),
    button('Front', () => {
      yaw = pitch = 0
      fit()
    }),
    button('Orbit view', () => {
      yaw = -0.46
      pitch = 0.3
      fit()
    }),
    button('Z −', () => shift(-100)),
    depth,
    button('Z +', () => shift(100)),
  )
  const wireFocus = controls.querySelectorAll('button')[2]
  wireFocus.title = 'Show wiring over translucent tensor boxes'
  tools.prepend(toggle, controls)
  let flatZoom = 1
  const resetZoom = button('100%', () => resize(1))
  resetZoom.title = 'Reset schematic zoom'
  const minus = button('−', () => resize((active ? zoom : flatZoom) / 1.2)),
    plus = button('+', () => resize((active ? zoom : flatZoom) * 1.2))
  minus.title = 'Zoom out of schematic'
  plus.title = 'Zoom into schematic'
  minus.style.marginLeft = 'auto'
  tools.append(minus, resetZoom, plus)
  function resize(value: number, x = graph.clientWidth / 2, y = graph.clientHeight / 2) {
    const z = Math.max(active ? 0.08 : 0.15, Math.min(3, value))
    resetZoom.textContent = Math.round(z * 100) + '%'
    if (active) {
      x -= graph.clientWidth / 2
      y -= graph.clientHeight / 2
      pan = [x + ((pan[0] - x) * z) / zoom, y + ((pan[1] - y) * z) / zoom]
      zoom = z
      draw()
    } else {
      const left = ((graph.scrollLeft + x) * z) / flatZoom - x,
        top = ((graph.scrollTop + y) * z) / flatZoom - y
      flatZoom = z
      sheet.style.zoom = String(z)
      graph.scrollTo(left, top)
    }
  }
  graph.before(help)
  controls.hidden = help.hidden = true
  let active = false,
    yaw = -0.46,
    pitch = 0.3,
    zoom = 1,
    pan: Point = [0, 0],
    pivot = new V(),
    points: Space = Object.create(null),
    nodes: NodeResult[] = [],
    locked = false,
    scroll: Point = [0, 0]
  const world = (key: string) => new V(...points[key])
  function reset(list: NodeResult[], stored: Space | undefined, inside: boolean) {
    const changed =
      list.map((n) => n.name).join('/') !== nodes.map((n) => n.name).join('/') || locked !== inside
    nodes = list
    locked = inside
    points = Object.create(null)
    for (const n of nodes) {
      const [x, y] = flat.get(n.name)!
      points[n.name] = stored?.[n.name] ?? [
        x,
        y,
        (((Math.round((y - 28) / 154) + n.depth) % 3) - 1) * 170,
      ]
    }
    if (active && !nodes.length) draw()
    if (active && changed) fit()
  }
  function switchMode(on: boolean) {
    active = on
    resetZoom.textContent = Math.round((on ? zoom : flatZoom) * 100) + '%'
    toggle.textContent = on ? '2D board' : '3D board'
    controls.hidden = help.hidden = !on
    graph.classList.toggle('spatial', on)
    if (on) {
      scroll = [graph.scrollLeft, graph.scrollTop]
      sheet.style.zoom = '1'
      graph.scrollTo(0, 0)
      fit()
    } else {
      for (const c of Array.from(cards.children) as HTMLElement[]) {
        const [x, y] = flat.get(c.dataset.name!)!
        c.style.removeProperty('--face-opacity')
        const face = c.querySelector('.blockFront')
        if (face) c.replaceChildren(...face.childNodes)
        Object.assign(c.style, {
          left: x + 'px',
          top: y + 'px',
          transform: '',
          zIndex: '',
          opacity: '',
        })
      }
      sheet.style.zoom = String(flatZoom)
      graph.dispatchEvent(new Event('flat-wires'))
      graph.scrollTo(...scroll)
    }
  }
  function fit() {
    if (!active || !nodes.length) return
    const q = rotation(yaw, pitch)
    const lo = new V(Infinity, Infinity, Infinity),
      hi = lo.clone().negate()
    for (const n of nodes) {
      const v = world(n.name).applyQuaternion(q)
      lo.min(v)
      hi.max(v)
    }
    pivot = lo.clone().lerp(hi, 0.5).applyQuaternion(q.invert())
    pan = [0, 0]
    zoom = Math.max(
      0.1,
      Math.min(
        1.15,
        (graph.clientWidth - 22) / (hi.x - lo.x + 242),
        (graph.clientHeight - 22) / (hi.y - lo.y + 232),
      ),
    )
    draw()
  }
  function center() {
    if (!points[selected()]) return
    pivot = world(selected())
    pan = [0, 0]
    zoom = Math.max(0.85, zoom)
    draw()
  }
  function draw() {
    if (!active) return
    if (!nodes.length) {
      cables.replaceChildren()
      depth.textContent = ''
      return
    }
    const q = rotation(yaw, pitch)
    const w = graph.clientWidth,
      h = graph.clientHeight
    resetZoom.textContent = Math.round(zoom * 100) + '%'
    sheet.style.width = '100%'
    sheet.style.height = '100%'
    const xy = (v: V) =>
      v
        .sub(pivot)
        .applyQuaternion(q)
        .multiplyScalar(zoom)
        .add(new V(w / 2 + pan[0], h / 2 + pan[1], 0))
    const pos = (k: string) => xy(world(k))
    const path = (a: V, b: V) => 'M' + a.x + ' ' + a.y + ' L' + b.x + ' ' + b.y
    let grid = '',
      wires = ''
    for (let i = -10; i <= 10; i++) {
      const p = (x: number, z: number) =>
        xy(new V(pivot.x + 100 * x, pivot.y + 260, pivot.z + 100 * z))
      grid += path(p(-10, i), p(10, i)) + path(p(i, -10), p(i, 10))
    }
    const upstream = new Set([selected()]),
      downstream = new Set([selected()])
    if (tracing) {
      for (let size = -1; size !== upstream.size + downstream.size;) {
        size = upstream.size + downstream.size
        for (const n of nodes) {
          if (upstream.has(n.name)) n.deps.forEach((k) => upstream.add(k))
          if (n.deps.some((k) => downstream.has(k))) downstream.add(n.name)
        }
      }
    }
    const order = nodes.slice().sort((a, b) => pos(a.name).z - pos(b.name).z)
    const byName = new Map(
      Array.from(cards.children, (c) => [(c as HTMLElement).dataset.name!, c as HTMLElement]),
    )
    const face = blockFrame(q)
    const routes: { depth: number; markup: string }[] = []
    const fan = new Map<string, number>()
    for (const n of nodes) for (const k of n.deps) fan.set(k, (fan.get(k) ?? 0) + 1)
    const used = new Map<string, number>()
    const heights = new Map<string, number>()
    for (const [key, c] of byName) {
      buildBlock(c)
      heights.set(key, c.offsetHeight || 88)
    }
    nodes.forEach((n) => {
      const i = order.indexOf(n)
      const c = byName.get(n.name)!,
        p = pos(n.name)
      c.style.setProperty(
        '--face-opacity',
        tracing && !upstream.has(n.name) && !downstream.has(n.name) ? '.24' : '',
      )
      Object.assign(c.style, {
        left: p.x + 'px',
        top: p.y + 'px',
        transform: 'translate(-50%,-50%) ' + blockPose(face, zoom),
        zIndex: String(i + 1),
      })
      for (const k of n.deps) {
        const src = pos(k),
          hot = selected() === k || selected() === n.name,
          dim = tracing && !upstream.has(n.name) && !downstream.has(k)
        const slots = n.args.flatMap((a, j) => (a === k ? [j] : []))
        const lane = (used.get(k) ?? 0) - ((fan.get(k) ?? 1) - 1) / 2
        used.set(k, (used.get(k) ?? 0) + 1)
        for (const j of slots.length ? slots : [-1]) {
          const path = cable(
            src,
            p,
            heights.get(k)!,
            heights.get(n.name)!,
            Math.max(0, n.inputs.length > 3 ? 0 : j),
            face,
            zoom,
            lane + j * 0.24,
          )
          const delayedWire = j === 1 && n.op.startsWith('delay')
          const tint = delayedWire
            ? '#ffc368'
            : selected() === n.name
              ? '#ffd274'
              : selected() === k
                ? '#69f8ea'
                : byName.get(k)!.style.getPropertyValue('--kind')
          const tip = (v: V) =>
            '<circle cx="' +
            v.x +
            '" cy="' +
            v.y +
            '" r="4" fill="' +
            tint +
            '" stroke="#081528" stroke-width="1.5"/>'
          routes.push({
            depth: path.depth,
            markup:
              '<g opacity="' +
              (dim ? 0.09 : hot ? 1 : 0.84) +
              '"><title>' +
              k +
              ' → ' +
              n.name +
              (j < 0 ? ' · expression' : ' · input ' + (j + 1)) +
              '</title><path d="' +
              path.d +
              '" stroke="#05101f" stroke-width="' +
              (hot ? 10 : 8) +
              '"/><path data-from="' +
              k +
              '" data-to="' +
              n.name +
              '" data-port="' +
              j +
              (delayedWire ? '" stroke-dasharray="7 4' : '') +
              '" d="' +
              path.d +
              '" stroke="' +
              tint +
              '" stroke-width="' +
              (hot ? 3.8 : 2.4) +
              '"/><path d="M-7,-6 L7,0 -7,6 -4,0 Z" transform="' +
              path.arrow +
              '" fill="' +
              tint +
              '" stroke="#081321" stroke-width="1.2"/>' +
              tip(path.a) +
              tip(path.b) +
              '</g>',
          })
        }
      }
    })
    wires = routes
      .sort((a, b) => a.depth - b.depth)
      .map((r) => r.markup)
      .join('')
    cables.innerHTML =
      '<path stroke="#426079" opacity=".45" stroke-width="1" d="' + grid + '"/>' + wires
    depth.textContent = 'Z ' + Math.round(points[selected()]?.[2] ?? 0)
  }
  function shift(d: number) {
    if (locked || !clean() || !points[selected()]) return
    const k = selected(),
      [x, y, z] = points[k]
    points[k] = [x, y, Math.min(99000, Math.max(-99000, z + d))]
    save({ ...points })
    draw()
  }
  function drag(e: PointerEvent, key: string) {
    if (!clean()) return
    const head = e.currentTarget as HTMLElement,
      origin = world(key),
      inv = rotation(yaw, pitch).invert()
    head.setPointerCapture(e.pointerId)
    let moved = false
    head.onpointermove = (m) => {
      const x = (m.clientX - e.clientX) / zoom,
        y = (m.clientY - e.clientY) / zoom
      const delta = e.altKey ? new V(0, 0, -y) : new V(x, y, 0).applyQuaternion(inv)
      const v = origin.clone().add(delta).clampScalar(-99000, 99000)
      moved = true
      points[key] = [v.x, v.y, v.z]
      draw()
    }
    head.onlostpointercapture = () => {
      head.onpointermove = null
      if (moved) save({ ...points })
    }
  }
  graph.addEventListener('pointerdown', (e) => {
    if (!active || e.button !== 0 || (e.target as Element).closest('.mathCard,.blankStart')) return
    graph.setPointerCapture(e.pointerId)
    const start = pan,
      a = yaw,
      b = pitch
    graph.onpointermove = (m) => {
      const x = m.clientX - e.clientX,
        y = m.clientY - e.clientY
      if (e.shiftKey) pan = [start[0] + x, start[1] + y]
      else {
        yaw = a + x * 0.008
        pitch = b - y * 0.008
      }
      draw()
    }
    graph.onlostpointercapture = () => {
      graph.onpointermove = null
    }
  })
  graph.addEventListener(
    'wheel',
    (e) => {
      if (!active && !e.ctrlKey && !e.metaKey) return
      e.preventDefault()
      const box = graph.getBoundingClientRect()
      resize(
        (active ? zoom : flatZoom) * Math.exp(-0.001 * e.deltaY),
        e.clientX - box.left,
        e.clientY - box.top,
      )
    },
    { passive: false },
  )
  new ResizeObserver(() => draw()).observe(graph)
  return {
    reset,
    draw,
    drag,
    fit,
    center,
    get active() {
      return active
    },
  }
}
