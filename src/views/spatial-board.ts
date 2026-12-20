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
    'Drag background to orbit · Shift to pan · wheel to zoom · drag title to move · Alt-drag for depth'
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
  tools.prepend(toggle, controls)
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
    if (active && changed) fit()
  }
  function switchMode(on: boolean) {
    active = on
    toggle.textContent = on ? '2D board' : '3D board'
    controls.hidden = help.hidden = !on
    graph.classList.toggle('spatial', on)
    if (on) {
      scroll = [graph.scrollLeft, graph.scrollTop]
      graph.scrollTo(0, 0)
      fit()
    } else {
      for (const c of Array.from(cards.children) as HTMLElement[]) {
        const [x, y] = flat.get(c.dataset.name!)!
        Object.assign(c.style, {
          left: x + 'px',
          top: y + 'px',
          transform: '',
          zIndex: '',
          opacity: '',
        })
      }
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
        (graph.clientWidth - 22) / (hi.x - lo.x + 210),
        (graph.clientHeight - 22) / (hi.y - lo.y + 165),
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
    if (!active || !nodes.length) return
    const q = rotation(yaw, pitch)
    const w = graph.clientWidth,
      h = graph.clientHeight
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
    order.forEach((n, i) => {
      const c = byName.get(n.name)!,
        p = pos(n.name)
      Object.assign(c.style, {
        opacity: tracing && !upstream.has(n.name) && !downstream.has(n.name) ? '.24' : '',
        left: p.x + 'px',
        top: p.y + 'px',
        transform: 'scale(' + zoom + ') translate(-50%,-50%)',
        zIndex: String(n.name === selected() ? nodes.length + 1 : i + 1),
      })
      for (const k of n.deps) {
        const src = pos(k),
          hot = selected() === k || selected() === n.name,
          dim = tracing && !upstream.has(n.name) && !downstream.has(k)
        const slots = n.args.flatMap((a, j) => (a === k ? [j] : []))
        for (const j of slots.length ? slots : [-1]) {
          const x = src.x + 74 * zoom,
            y = src.y - (byName.get(k)!.offsetHeight / 2 - 20) * zoom
          const u = p.x - 78 * zoom,
            v =
              p.y + (74 + Math.max(0, n.inputs.length > 3 ? 0 : j) * 24 - c.offsetHeight / 2) * zoom
          const bend = Math.max(48 * zoom, Math.abs(x - u) * 0.42)
          wires +=
            '<path data-to="' +
            n.name +
            '" data-port="' +
            j +
            '" stroke="' +
            (hot ? '#ffc570' : '#71e3d9') +
            '" opacity="' +
            (dim ? 0.075 : hot ? 1 : 0.68) +
            '" d="M' +
            x +
            ' ' +
            y +
            ' C' +
            (x + bend) +
            ' ' +
            y +
            ' ' +
            (u - bend) +
            ' ' +
            v +
            ' ' +
            u +
            ' ' +
            v +
            '"/>'
        }
      }
    })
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
    if (!active || e.button !== 0 || (e.target as Element).closest('.mathCard')) return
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
      if (!active) return
      e.preventDefault()
      const box = graph.getBoundingClientRect(),
        x = e.clientX - box.left - graph.clientWidth / 2,
        y = e.clientY - box.top - graph.clientHeight / 2
      const z = Math.min(3, Math.max(0.08, zoom * Math.exp(-0.001 * e.deltaY)))
      pan = [x + ((pan[0] - x) * z) / zoom, y + ((pan[1] - y) * z) / zoom]
      zoom = z
      draw()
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
