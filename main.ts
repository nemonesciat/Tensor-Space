import { projectUI } from './src/views/project-ui.ts'
import { studioFile } from './src/project/archive.ts'
import { validate as validateSpaces } from './src/views/lab.ts'
import { validateCurve } from './src/geometry/curvature.ts'
import { workstation } from './src/views/workstation.ts'
import { launchJourney } from './src/workshops/feedback.ts'
import { workshop } from './src/views/workshop.ts'
import { installToolboxes } from './src/views/toolboxes.ts'
import { benchUI } from './src/views/bench-ui.ts'
import { networkField } from './src/geometry/ambient.ts'
import { modelUI } from './src/views/model-ui.ts'
import { preset as curvePreset } from './src/geometry/curvature.ts'
import { matrixProfile, vertexLab, validateVertex } from './src/views/vertex.ts'
import { library } from './src/views/library.ts'
import { camera as viewCamera } from './src/geometry/projection.ts'
import { determinantZ } from './src/algebra/exact.ts'
import { desk } from './src/views/desk.ts'
import { curveLab } from './src/views/curve-ui.ts'
import { laboratory } from './src/views/lab.ts'
import * as T from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import katex from 'katex'
import {
  chain,
  rank,
  det,
  mod,
  parse,
  fmt,
  norm,
  type Tensor,
  type Z,
  type Mat,
} from './src/algebra/math.ts'
const $ = (id: string) => document.getElementById(id)!
const stage = $('stage'),
  overlay = $('overlay'),
  panel = $('panel')
const V = T.Vector3,
  scene = new T.Scene(),
  camera = new T.PerspectiveCamera(34, 1, 0.05, 500)
const renderer = (() => {
  try {
    return new T.WebGLRenderer({ alpha: true, antialias: true })
  } catch {
    return null
  }
})()
renderer?.setPixelRatio(Math.min(2, devicePixelRatio))
const canvas = renderer?.domElement ?? document.createElement('canvas')
stage.prepend(canvas)
const controls = new OrbitControls(camera, canvas)
controls.minDistance = 3
controls.maxDistance = 180
const grid = new T.GridHelper(100, 100, 0x446078, 0x263953)
grid.position.y = -1.72
grid.material.transparent = true
grid.material.opacity = 0.44
scene.fog = new T.FogExp2(0x0a1120, 0.024)
scene.add(grid)
const world = new T.Group()
scene.add(world)
const colors = ['#61e5cd', '#ac98ff', '#ffbd72', '#70bfff', '#fc86b1']
let nodes: Tensor[] = [],
  selected = '',
  mode = 'real',
  prime = 2,
  pending = '',
  playing = true
const p = () => (mode === 'modular' ? prime : 0)
const current = () => nodes.find((a) => a.id === selected)!
const color = (a: Tensor) => colors[(a.id.charCodeAt(0) - 65) % colors.length]
const kind = (m: Mat) =>
  m.length === 3
    ? m[0].length === 3
      ? 'Map'
      : 'Vector'
    : m[0].length === 3
      ? 'Covector'
      : 'Scalar'
const pos = (a: Tensor) => new V(a.x, a.y, a.z)
const port = (a: Tensor, out: boolean) => pos(a).add(new V(out ? 1.47 : -1.47, 0, 0))
const view = (a: Tensor): Tensor => ({
  ...a,
  m: a.m.map((r) => r.map(([x, y]): Z => (p() ? [mod(x, p()), 0] : [x, mode === 'real' ? 0 : y]))),
})
const matrix = (rows: number[][]): Mat => rows.map((r) => r.map((x) => [x, 0]))
const identity = [
  [1, 0, 0],
  [0, 1, 0],
  [0, 0, 1],
]
const historyStack: string[] = []
const snapshot = () =>
  JSON.stringify({
    nodes,
    selected,
    mode,
    prime,
    spaces: lab.get(),
    curvature: curves.get(),
    vertex: vertex.get(),
  })
function remember() {
  historyStack.push(snapshot())
  if (historyStack.length > 80) historyStack.shift()
}
function message(t = '') {
  if (!renderer) t = 'WebGL 2 unavailable. Use Spaces for projections.'
  $('hint').textContent =
    t || 'Drag to orbit  ·  Scroll to zoom  ·  Connect filled to hollow sockets'
}
function fit() {
  if (!stage.clientWidth || !stage.clientHeight) return
  const box = new T.Box3().setFromPoints(nodes.map(pos))
  if (!nodes.length) box.setFromCenterAndSize(new V(), new V(4, 2, 0))
  const size = box.getSize(new V()),
    c = box.getCenter(new V())
  const d = Math.max((size.x + 4.2) / camera.aspect, size.y + 6.1) * 1.78 + size.z
  controls.target.copy(c)
  camera.position.copy(c).add(new V(0.085, 0.28, 1).normalize().multiplyScalar(d))
  controls.update()
}
new ResizeObserver(() => {
  if (!stage.clientWidth || !stage.clientHeight) return
  camera.aspect = stage.clientWidth / stage.clientHeight
  camera.updateProjectionMatrix()
  renderer?.setSize(stage.clientWidth, stage.clientHeight)
  fit()
}).observe(stage)
function example(i: number) {
  mode = i === 2 ? 'complex' : i === 3 ? 'modular' : 'real'
  prime = 2
  const data =
    i === 1
      ? [
          [[1], [1], [1]],
          [
            [2, 0, 0],
            [0, 1, 0],
            [0, 0, 1],
          ],
          [
            [1, 1, 0],
            [0, 1, 0],
            [0, 0, 1],
          ],
        ]
      : i === 2
        ? [[[1], [1], [0]], [[0, 0, 1]]]
        : i === 3
          ? [
              [
                [1, 0, 0],
                [0, 2, 0],
                [0, 0, 1],
              ],
              identity,
            ]
          : [
              [
                [2, 1, 0],
                [0, 1, 1],
                [1, 0, 3],
              ],
            ]
  nodes = data.map((m, j) => ({
    id: String.fromCharCode(65 + j),
    m: matrix(m),
    x: (j - (data.length - 1) / 2) * 4.65,
    y: 0,
    z: 0,
    next: i === 4 ? 'A' : j < data.length - 1 ? String.fromCharCode(66 + j) : '',
  }))
  if (i === 2) {
    nodes[1].m[0][0] = [0, 1]
    nodes[1].m[0][1] = [0, -1]
  }
  selected = i <= 2 ? 'B' : 'A'
  refresh()
  fit()
}
let labels: { el: HTMLElement; v: T.Vector3 }[] = [],
  hits: T.Mesh[] = [],
  flows: { curve: T.Curve<T.Vector3>; mesh: T.Mesh }[] = []
function line(points: T.Vector3[], c: string, opacity: number) {
  world.add(
    new T.Line(
      new T.BufferGeometry().setFromPoints(points),
      new T.LineBasicMaterial({
        color: c,
        transparent: true,
        opacity,
        depthWrite: false,
        fog: false,
      }),
    ),
  )
}
function ball(v: T.Vector3, r: number, c: string, alpha = 1) {
  const b = new T.Mesh(
    new T.SphereGeometry(r, 24, 16),
    new T.MeshBasicMaterial({
      color: c,
      transparent: true,
      opacity: alpha,
      depthWrite: false,
      fog: false,
    }),
  )
  b.position.copy(v)
  world.add(b)
  return b
}
function ring(f: (t: number) => T.Vector3, c: string, o: number) {
  line(
    Array.from({ length: 81 }, (_, j) => f((j * Math.PI) / 40)),
    c,
    o,
  )
}
function ink(z: Z) {
  const hue = p() ? z[0] / p() : Math.atan2(z[1], z[0]) / (2 * Math.PI)
  return norm(z)
    ? '#' + new T.Color().setHSL((hue + 1) % 1, 0.85, 0.59, T.SRGBColorSpace).getHexString()
    : '#384559'
}
function body(a: Tensor) {
  const m = view(a).m,
    c = color(a),
    v = pos(a),
    active = a.id === selected
  const hit = ball(v, 1.08, c, 0)
  hit.userData.id = a.id
  hits.push(hit)
  const xy = (x: number, y: number, z: number) => new V(x, y, z).add(v)
  const floor = (r: number, t: number) => xy(r * Math.cos(t), -1.22, r * Math.sin(t))
  for (const r of [1.05, 1.21]) ring((t) => floor(r, t), c, active ? 0.78 : 0.22)
  if (active)
    for (let k = 0; k < 48; k++)
      line(
        [floor(1.24, (k * Math.PI) / 24), floor(k % 4 ? 1.29 : 1.36, (k * Math.PI) / 24)],
        c,
        0.75,
      )
  for (const s of [-1, 1]) line([xy(0.88 * s, 0, 0), xy(1.47 * s, 0, 0)], c, 0.55)
  if (mode !== 'real') {
    const max = Math.max(1, ...m.flat().map(norm))
    m.forEach((r, i) =>
      r.forEach((z, j) => {
        const center = xy((j - (r.length - 1) / 2) * 0.72, ((m.length - 1) / 2 - i) * 0.72, 0)
        ball(
          center,
          0.11 + (0.16 * norm(z)) / max,
          ink(z),
          norm(z) ? 0.5 + (0.5 * norm(z)) / max : 0.65,
        )
        if (norm(z)) ball(center, 0.34, ink(z), 0.1)
      }),
    )
    ring((t) => xy(1.32 * Math.cos(t), 1.32 * Math.sin(t), 0), c, 0.34)
    return
  }
  if (kind(m) === 'Scalar') {
    ball(v, 0.45, c, m[0][0][0] ? 1 : 0.15)
    return
  }
  if (kind(m) !== 'Map') {
    const dir = new V(...m.flat().map((z) => z[0])).normalize()
    if (!dir.length()) {
      ball(v, 0.08, c)
      return
    }
    const u = new V(Math.abs(dir.x) < 0.8 ? 1 : 0, Math.abs(dir.x) < 0.8 ? 0 : 1, 0)
        .cross(dir)
        .normalize(),
      w = u.clone().cross(dir)
    for (let i = -4; i <= 4; i++) {
      const r = Math.sqrt(1 - (i / 5) ** 2)
      ring(
        (t) =>
          v
            .clone()
            .addScaledVector(dir, i / 5)
            .addScaledVector(u, r * Math.cos(t))
            .addScaledVector(w, r * Math.sin(t)),
        c,
        m.length === 1 ? 0.7 : 0.19,
      )
    }
    const tip = v.clone().addScaledVector(dir, 1.23)
    const shaft = new T.Mesh(
      new T.CylinderGeometry(0.04, 0.04, 1.95),
      new T.MeshBasicMaterial({ color: c }),
    )
    shaft.position.copy(v)
    shaft.quaternion.setFromUnitVectors(new V(0, 1, 0), dir)
    world.add(shaft)
    const cone = new T.Mesh(new T.ConeGeometry(0.15, 0.39, 24), shaft.material)
    cone.position.copy(tip).addScaledVector(dir, -0.16)
    cone.quaternion.copy(shaft.quaternion)
    world.add(cone)
    ball(v, 0.095, '#ffffff')
    return
  }
  const mat = new T.Matrix3().fromArray(m.flat().map((z) => z[0])).transpose()
  const transform = (v: T.Vector3) => v.applyMatrix3(mat)
  const geo = new T.SphereGeometry(1, 64, 40)
  const attr = geo.getAttribute('position')
  let scale = 0
  for (let i = 0; i < attr.count; i++)
    scale = Math.max(scale, transform(new V().fromBufferAttribute(attr, i)).length())
  const factor = 1.24 / (scale || 1)
  const F = (x: number, y: number, z: number) =>
    transform(new V(x, y, z))
      .multiplyScalar(factor)
      .add(v)
  for (let i = 0; i < attr.count; i++) {
    const q = transform(new V().fromBufferAttribute(attr, i)).multiplyScalar(factor)
    attr.setXYZ(i, q.x, q.y, q.z)
  }
  const shell = new T.Mesh(
    geo,
    new T.MeshBasicMaterial({
      color: c,
      side: T.DoubleSide,
      transparent: true,
      opacity: 0.09,
      depthWrite: false,
      fog: false,
    }),
  )
  shell.position.copy(v)
  world.add(shell)
  for (let i = 0; i < 14; i++) {
    const a = (i * Math.PI) / 14
    ring((t) => F(Math.cos(t) * Math.cos(a), Math.sin(t), Math.cos(t) * Math.sin(a)), c, 0.46)
    const h = (i - 7) / 7,
      r = Math.sqrt(1 - h * h)
    ring((t) => F(r * Math.cos(t), h, r * Math.sin(t)), c, 0.49)
  }
  for (let i = -2; i <= 2; i++)
    for (let j = -2; j <= 2; j++) {
      const a = i * 0.3,
        b = j * 0.3,
        r = Math.sqrt(1 - a * a - b * b)
      line([F(a, b, -r), F(a, b, r)], c, 0.22)
      line([F(-r, a, b), F(r, a, b)], c, 0.22)
      line([F(a, -r, b), F(a, r, b)], c, 0.22)
    }
  for (const q of [F(1, 0, 0), F(0, 1, 0), F(0, 0, 1)]) {
    line([v, q], '#ffffff', 0.85)
    ball(q, 0.045, '#ffffff')
  }
  ball(v, 0.065, c)
}
function wire(a: Tensor, b: Tensor) {
  const start = port(a, true),
    end = port(b, false),
    back = end.x <= start.x
  const curve = new T.CatmullRomCurve3([
    start,
    start.clone().add(new V(0.48, 0, 0)),
    start
      .clone()
      .lerp(end, 0.5)
      .add(new V(0, back ? 2.15 : -0.28, 0.25)),
    end.clone().add(new V(-0.48, 0, 0)),
    end,
  ])
  for (const r of [0.035, 0.094])
    world.add(
      new T.Mesh(
        new T.TubeGeometry(curve, 80, r, 10),
        new T.MeshBasicMaterial({
          color: color(a),
          opacity: r < 0.04 ? 0.95 : 0.13,
          transparent: true,
          fog: false,
        }),
      ),
    )
  flows.push({ curve, mesh: ball(start, 0.086, '#ffffff') })
}
function geometry() {
  world.traverse((o) => {
    if (o instanceof T.Mesh || o instanceof T.Line) {
      o.geometry.dispose()
      o.material.dispose()
    }
  })
  world.clear()
  hits = []
  flows = []
  for (const a of nodes) {
    body(a)
    if (a.next)
      wire(
        a,
        nodes.find((b) => b.id === a.next)!,
      )
  }
}
function render() {
  if (!stage.clientWidth || !renderer) {
    requestAnimationFrame(render)
    return
  }
  controls.update()
  camera.updateMatrixWorld()
  for (const { el, v } of labels) {
    const q = v.clone().project(camera)
    el.hidden = q.z > 1 || q.z < -1
    el.style.left = (q.x + 1) * 50 + '%'
    el.style.top = (1 - q.y) * 50 + '%'
  }
  for (const { curve, mesh } of flows) {
    mesh.visible = playing
    if (playing) mesh.position.copy(curve.getPointAt((performance.now() / 2200) % 1))
  }
  renderer?.render(scene, camera)
  requestAnimationFrame(render)
}
function connect(id: string, out: boolean) {
  const a = nodes.find((t) => t.id === id)!
  const source = out ? a : nodes.find((t) => t.next === id)
  if (source?.next) {
    remember()
    source.next = ''
    refresh()
    return
  }
  if (!out && !pending) {
    message('Choose a filled output first')
    return
  }
  if (out) {
    pending = pending === id ? '' : id
    ports()
    message(pending ? 'Choose a hollow input  ·  Esc to cancel' : '')
    return
  }
  remember()
  nodes.find((t) => t.id === pending)!.next = id
  selected = id
  refresh()
}
let dragging = '',
  origin = [0, 0]
function ports() {
  labels = []
  overlay.replaceChildren()
  for (const a of nodes) {
    function button(v: T.Vector3, cls: string, title: string) {
      const el = document.createElement('button')
      el.className = cls
      el.title = title
      el.setAttribute('aria-label', title)
      el.style.color = color(a)
      overlay.append(el)
      labels.push({ el, v })
      return el
    }
    const tag = button(pos(a).add(new V(0, -1.69, 0)), 'tag', 'Inspect ' + a.id)
    tag.removeAttribute('title')
    tag.dataset.tip =
      a.id +
      ' · ' +
      kind(a.m) +
      ' · ' +
      a.m.length +
      ' × ' +
      a.m[0].length +
      ' · matrix rank ' +
      rank(view(a).m, p()) +
      '. ' +
      (a.next ? 'Feeds ' + a.next + '. ' : '') +
      'Select to inspect the connected expression.'
    tag.innerHTML = '<b>' + a.id + '</b>' + kind(a.m)
    if (a.id === selected) tag.style.borderColor = color(a)
    tag.onclick = () => {
      selected = a.id
      refresh()
    }
    for (const out of [true, false]) {
      if ((out ? a.m.length : a.m[0].length) !== 3) continue
      const el = button(
        port(a, out),
        'port ' + (out ? 'out ' : '') + (pending === a.id && out ? 'active' : ''),
        a.id + (out ? ' output' : ' input'),
      )
      el.removeAttribute('title')
      const peer = out ? a.next : nodes.find((t) => t.next === a.id)?.id
      el.dataset.tip =
        a.id +
        (out ? ' · upper index · output' : ' · lower index · input') +
        ' (dimension 3). ' +
        (peer
          ? 'Contracted with ' + peer + '. Click to detach.'
          : out
            ? 'Choose an input to contract with.'
            : 'Accepts a vector output.')
      el.dataset.socket = a.id
      el.dataset.out = String(out)
      el.onpointerdown = (e) => {
        if (out && !a.next) {
          dragging = a.id
          origin = [e.clientX, e.clientY]
        }
      }
      el.onclick = () => connect(a.id, out)
    }
  }
}
window.addEventListener('pointerup', (e) => {
  if (!dragging) return
  const id = dragging
  dragging = ''
  if (Math.hypot(e.clientX - origin[0], e.clientY - origin[1]) < 5) return
  const el = document.elementFromPoint(e.clientX, e.clientY) as HTMLElement
  if (el?.dataset.out === 'false' && !nodes.some((a) => a.next === el.dataset.socket)) {
    pending = id
    connect(el.dataset.socket!, false)
  }
})
const ray = new T.Raycaster(),
  plane = new T.Plane(),
  offset = new V()
let moving: Tensor | undefined,
  moved = false
function pointer(e: PointerEvent) {
  const b = canvas.getBoundingClientRect()
  ray.setFromCamera(
    new T.Vector2(
      (2 * (e.clientX - b.left)) / b.width - 1,
      1 - (2 * (e.clientY - b.top)) / b.height,
    ),
    camera,
  )
}
canvas.addEventListener(
  'pointerdown',
  (e) => {
    if (e.button !== 0) return
    pointer(e)
    const hit = ray.intersectObjects(hits)[0]
    if (!hit) return
    e.stopImmediatePropagation()
    canvas.setPointerCapture(e.pointerId)
    selected = hit.object.userData.id
    moving = current()
    moved = false
    plane.setFromNormalAndCoplanarPoint(camera.getWorldDirection(new V()), pos(moving!))
    offset.copy(pos(moving!)).sub(ray.ray.intersectPlane(plane, new V())!)
    refresh()
  },
  true,
)
canvas.addEventListener('pointermove', (e) => {
  if (!moving) {
    if (e.buttons) {
      canvas.title = ''
      return
    }
    pointer(e)
    const hit = ray.intersectObjects(hits)[0]
    const a = hit && nodes.find((t) => t.id === hit.object.userData.id)
    const hint = a
      ? a.id +
        ' · ' +
        kind(a.m) +
        ' · matrix rank ' +
        rank(view(a).m, p()) +
        '. ' +
        (a.next ? 'Feeds ' + a.next + '. ' : '') +
        'Select to inspect, drag to move.'
      : ''
    if (canvas.title !== hint) canvas.title = hint
    return
  }
  pointer(e)
  const q = ray.ray.intersectPlane(plane, new V())
  if (!q) return
  if (!moved) {
    remember()
    moved = true
  }
  q.add(offset)
  moving.x = q.x
  moving.y = q.y
  moving.z = q.z
  geometry()
  ports()
})
canvas.onlostpointercapture = () => (moving = undefined)
function inspect() {
  const a = current()
  if (!a) {
    panel.innerHTML =
      '<section><h2>Empty scene</h2><p>Add a tensor or load an example.</p></section>'
    $('expr').textContent = '—'
    return
  }
  const m = view(a).m,
    k = kind(m),
    r = m.length,
    c = m[0].length
  const result = chain(nodes.map(view), view(a), p())
  const list = result.list.slice().reverse()
  let j = 0
  const index = () => String.fromCharCode(105 + (j % 18)) + (j++ >= 18 ? '_{' + j + '}' : '')
  let ix = index()
  const slots: { ix: string; id: string; out: boolean }[] = []
  function annotate(t: Tensor, out: boolean) {
    slots.push({ ix, id: t.id, out })
    return '\\htmlClass{wireidx idx' + (slots.length - 1) + '}{' + ix + '}'
  }
  const expr = list
    .map((t, i) => {
      let s = t.id
      if (t.m.length === 3) s += '^{' + annotate(t, true) + '}'
      if (t.m[0].length === 3) {
        ix = result.loop && i === list.length - 1 ? 'i' : index()
        s += '_{' + annotate(t, false) + '}'
      }
      return s
    })
    .join('\\,')
  $('expr').innerHTML = katex.renderToString(
    expr + (result.m.length === 1 && result.m[0].length === 1 ? ' = ' + fmt(result.m[0][0]) : ''),
    { throwOnError: false, trust: (ctx) => ctx.command === '\\htmlClass', strict: false },
  )
  slots.forEach(({ ix, id, out }, i) => {
    const e = $('expr').querySelector<HTMLElement>('.idx' + i)
    if (!e) return
    const peer = slots.find((x, j) => x.ix === ix && j !== i)
    e.dataset.wire = String(slots.findIndex((x) => x.ix === ix))
    const socket = overlay.querySelector<HTMLElement>(
      '[data-socket="' + id + '"][data-out="' + out + '"]',
    )
    if (socket) socket.dataset.wire = e.dataset.wire
    e.tabIndex = 0
    e.dataset.tip =
      id +
      (out ? ' output' : ' input') +
      ' · ' +
      ix.replace(/[{}_]/g, '') +
      '. ' +
      (peer
        ? 'Repeated with ' +
          peer.id +
          (out ? ' input' : ' output') +
          '. Sum over the three matching coordinates.'
        : 'Free index retained in the result.')
  })
  const grid = (b: Mat, edit = false) =>
    '<div class="matrix" style="grid-template-columns:repeat(' +
    b[0].length +
    ',minmax(0,1fr))">' +
    b
      .flat()
      .map((z, i) =>
        edit
          ? '<input aria-label="Entry ' +
            (i + 1) +
            '" data-i="' +
            i +
            '" value="' +
            fmt(z, String) +
            '">'
          : '<span title="' +
            fmt(z, String) +
            '" style="color:' +
            (mode === 'real' || !norm(z) ? '#d5eeff' : ink(z)) +
            '">' +
            fmt(z) +
            '</span>',
      )
      .join('') +
    '</div>'
  const metric = (title: string, value: unknown) =>
    '<div class="metric">' + title + '<b>' + value + '</b></div>'
  const exactMap =
    k === 'Map' && a.m.flat().every(([x, y]) => !y && Number.isSafeInteger(x))
      ? a.m.map((r) => r.map((z) => BigInt(z[0])))
      : null
  panel.innerHTML =
    '<section><label>Inspector</label><h2 style="color:' +
    color(a) +
    '">' +
    a.id +
    ' &nbsp; ' +
    k +
    '</h2><small>Order ' +
    (Number(r === 3) + Number(c === 3)) +
    ' &nbsp; / &nbsp; ' +
    r +
    ' × ' +
    c +
    '</small></section>' +
    '<section><label>' +
    (mode === 'real'
      ? 'Components'
      : mode === 'complex'
        ? 'Complex components'
        : 'Components mod ' + prime) +
    '</label>' +
    grid(m, true) +
    '<small>' +
    (p()
      ? 'Integer residues mod ' + p()
      : mode === 'complex'
        ? 'Use a+bi, e.g. 2−3i'
        : 'Real parts · Enter to apply') +
    '</small><div id="error"></div>' +
    (k === 'Map'
      ? '<div class="row" style="margin-top:14px"><button id="identity">Identity</button><button id="transpose">Transpose</button></div>'
      : '') +
    '</section>' +
    '<section><label>Properties</label>' +
    metric('Matrix rank', rank(m, p())) +
    (k === 'Map'
      ? metric('Determinant', exactMap && !p() ? String(determinantZ(exactMap)) : fmt(det(m, p())))
      : '') +
    (!p() ? metric('Frobenius norm', +Math.hypot(...m.flat().map(norm)).toPrecision(5)) : '') +
    '</section>' +
    (exactMap ? '<section id="smith"></section>' : '') +
    '<section><label>Network result</label>' +
    list.map((t) => t.id).join(' · ') +
    (result.loop ? '  (trace)' : '') +
    grid(result.m) +
    (list.length > 1 || result.loop
      ? '<button id="collapse">Collapse in ' + mode + ' view</button>'
      : '') +
    '<p>' +
    (mode === 'real'
      ? 'Maps show the image of a unit sphere, scaled to fit. Arrows show direction. Covector planes use the Euclidean metric.'
      : p()
        ? 'Each bead shows one residue. Dark beads are zero. Real parts are reduced modulo ' +
          p() +
          '.'
        : 'Hue shows phase. Size shows magnitude relative to max(1, largest entry). Dark beads are zero.') +
    '</p></section>' +
    '<section class="row"><button id="detach">Disconnect</button><button id="delete">Remove</button></section>'
  if (exactMap) matrixProfile(exactMap)
  const fields = Array.from(panel.querySelectorAll('input'))
  fields.forEach((input) => {
    const n = Number(input.dataset.i)
    input.dataset.tip =
      a.id +
      ' · row ' +
      (Math.floor(n / c) + 1) +
      ', column ' +
      ((n % c) + 1) +
      '. ' +
      (k === 'Map'
        ? 'Contribution of input ' + ((n % c) + 1) + ' to output ' + (Math.floor(n / c) + 1) + '. '
        : '') +
      'Enter applies the edit.'
    input.onkeydown = (e) => {
      if (e.key === 'Enter') input.blur()
      if (e.key === 'Escape') {
        input.value = input.defaultValue
        input.blur()
      }
    }
    input.onchange = (e) => {
      try {
        const z = parse(input.value)
        if (
          z.some((x) => !Number.isFinite(x) || Math.abs(x) > 1e6) ||
          (mode !== 'complex' && z[1]) ||
          (p() && !Number.isInteger(z[0]))
        )
          throw Error()
        const i = Number(input.dataset.i),
          row = a.m[Math.floor(i / c)]
        remember()
        if (mode !== 'complex') z[1] = row[i % c][1]
        row[i % c] = z
        const swap = () => {
          if (current() === a && panel.contains(input)) refresh()
        }
        setTimeout(() => {
          const index = fields.indexOf(document.activeElement as HTMLInputElement)
          swap()
          if (index >= 0) {
            const next = panel.querySelectorAll('input')[index]
            next?.focus()
            next?.select()
          }
        }, 140)
      } catch {
        input.value = input.defaultValue
        $('error').textContent =
          'Invalid entry. Use ' +
          (p() ? 'integers' : mode === 'real' ? 'real numbers' : 'a+bi') +
          ' within ±1,000,000.'
      }
    }
  })
  if (k === 'Map') {
    $('identity').onclick = () => {
      remember()
      a.m = matrix(identity)
      refresh()
    }
    $('transpose').onclick = () => {
      remember()
      a.m = a.m[0].map((_, i) => a.m.map((r) => r[i]))
      refresh()
    }
  }
  if ($('collapse'))
    $('collapse').onclick = () => {
      if (result.m.flat().some((z) => z.some((x) => !Number.isFinite(x) || Math.abs(x) > 1e6))) {
        message('Result exceeds editable range')
        return
      }
      remember()
      const ids = new Set(list.map((t) => t.id))
      nodes = nodes.filter((t) => !ids.has(t.id) || t === a)
      a.m = result.m
      a.next = ''
      refresh()
      fit()
    }
  function detach() {
    remember()
    a.next = ''
    nodes.forEach((t) => {
      if (t.next === a.id) t.next = ''
    })
  }
  $('detach').onclick = () => {
    detach()
    refresh()
  }
  $('delete').onclick = () => {
    detach()
    nodes = nodes.filter((t) => t !== a)
    selected = nodes[0]?.id || ''
    refresh()
  }
}
function refresh() {
  lab.sync()
  pending = ''
  message()
  geometry()
  ports()
  inspect()
  $('prime').hidden = !p()
  ;($('prime') as HTMLSelectElement).value = String(prime)
  for (const key of ['real', 'complex', 'modular']) $(key).classList.toggle('on', mode === key)
  $('legend').innerHTML =
    mode === 'real'
      ? '● Output &nbsp; ○ Input &nbsp; · &nbsp; Shapes scaled to fit'
      : p()
        ? Array.from(
            { length: p() },
            (_, j) => '<b style="color:' + (j ? ink([j, 0]) : '#899ab1') + '">● ' + j + '</b>',
          ).join(' ')
        : '<i class="swatch" style="background:linear-gradient(90deg,red,yellow,lime,cyan,blue,magenta,red)"></i>Phase 0 → 2π'
  ;($('undo') as HTMLButtonElement).disabled = !historyStack.length
}
function restore(s: string, validateOnly = false) {
  const d = JSON.parse(s),
    ns: Tensor[] = d.nodes
  if (
    !['real', 'complex', 'modular'].includes(d.mode) ||
    ![2, 3, 5, 7, 11].includes(d.prime) ||
    !Array.isArray(ns) ||
    ns.length > 26 ||
    new Set(ns.map((a) => a.id)).size !== ns.length ||
    !(ns.length ? ns.some((a) => a.id === d.selected) : d.selected === '')
  )
    throw Error()
  for (const a of ns) {
    if (
      typeof a.id !== 'string' ||
      !/^[A-Z]$/.test(a.id) ||
      ![a.x, a.y, a.z].every((v) => Number.isFinite(v) && Math.abs(v) < 10000) ||
      !Array.isArray(a.m) ||
      ![1, 3].includes(a.m.length) ||
      ![1, 3].includes(a.m[0].length) ||
      !a.m.every(
        (r) =>
          Array.isArray(r) &&
          r.length === a.m[0].length &&
          r.every(
            (z) =>
              Array.isArray(z) &&
              z.length === 2 &&
              z.every((x) => Number.isFinite(x) && Math.abs(x) <= 1e6) &&
              (d.mode !== 'modular' || Number.isInteger(z[0])),
          ),
      )
    )
      throw Error()
    if (
      a.next !== '' &&
      (a.m.length !== 3 ||
        !ns.some((t) => t.id === a.next && t.m[0].length === 3) ||
        ns.filter((t) => t.next === a.next).length > 1)
    )
      throw Error()
  }
  if (d.vertex !== undefined) validateVertex(d.vertex)
  if (validateOnly) {
    validateSpaces(d.spaces)
    validateCurve(d.curvature)
    validateVertex(d.vertex)
    return
  }
  lab.restore(d.spaces)
  curves.restore(d.curvature)
  vertex.restore(d.vertex)
  nodes = ns
  selected = d.selected
  mode = d.mode
  prime = d.prime
  refresh()
  fit()
}
$('undo').onclick = () => {
  if (historyStack.length) restore(historyStack.pop()!)
}
$('save').onclick = () => {
  const link = document.createElement('a')
  link.href = URL.createObjectURL(new Blob([snapshot()], { type: 'application/json' }))
  link.download = 'Tensor Space.json'
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 5000)
}
$('load').onclick = () => $('file').click()
const file = $('file') as HTMLInputElement
file.onchange = async () => {
  if (!file.files?.length) return
  const s = await file.files[0].text()
  file.value = ''
  remember()
  try {
    restore(s)
  } catch {
    restore(historyStack.pop()!)
    message('Could not read this Tensor Space scene')
  }
}
for (const [key, m] of Object.entries({
  map: identity,
  vector: [[1], [1], [0]],
  dual: [[1, 0, 0]],
  scalar: [[1]],
})) {
  $(key).onclick = () => {
    const id = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'].find((x) => !nodes.some((t) => t.id === x))
    if (!id) {
      message('Maximum 26 objects')
      return
    }
    remember()
    selected = id
    let x = 0,
      y = 0
    for (let j = 0; nodes.some((a) => Math.abs(a.x - x) < 3.5 && Math.abs(a.y - y) < 3.5); j++) {
      x = ((j % 3) - 1) * 4.65
      y = Math.floor(j / 3) * 4.4
    }
    nodes.push({ id, m: matrix(m), x, y, z: 0, next: '' })
    refresh()
    fit()
  }
}
for (const key of ['real', 'complex', 'modular'])
  $(key).onclick = () => {
    if (key === 'modular' && nodes.some((a) => a.m.flat().some((z) => !Number.isInteger(z[0])))) {
      message('Modular view requires integer real parts')
      return
    }
    remember()
    mode = key
    refresh()
  }
$('prime').onchange = (e) => {
  remember()
  prime = Number((e.target as HTMLSelectElement).value)
  refresh()
}
$('examples').onchange = (e) => {
  const el = e.target as HTMLSelectElement
  if (el.selectedIndex) {
    remember()
    example(el.selectedIndex)
    el.selectedIndex = 0
  }
}
$('fit').onclick = fit
function zoom(r: number) {
  camera.position.sub(controls.target).multiplyScalar(r).add(controls.target)
}
$('plus').onclick = () => zoom(0.8)
$('minus').onclick = () => zoom(1.25)
$('play').onclick = () => {
  playing = !playing
  $('play').textContent = playing ? 'Ⅱ Flow' : '▷ Flow'
}
$('help').onclick = () => ($('guide') as HTMLDialogElement).showModal()
$('close').onclick = () => ($('guide') as HTMLDialogElement).close()
window.onkeydown = (e) => {
  if (e.key === 'Escape') {
    pending = ''
    ports()
    message()
  }
}
const lab = laboratory(
  () => ({ nodes, selected }),
  (id) => {
    selected = id
    refresh()
  },
  (i) => {
    mode = 'real'
    const matrices =
      i === 1
        ? [
            [
              [2, 0, 0],
              [0, 3, 0],
              [0, 0, 5],
            ],
          ]
        : i === 2
          ? [
              [
                [2, 0, 0],
                [0, 1, 0],
                [0, 0, 1],
              ],
              [
                [1, 1, 0],
                [0, 1, 0],
                [0, 0, 1],
              ],
            ]
          : i === 3
            ? [
                [
                  [2, 1, 0],
                  [1, 1, 0],
                  [0, 0, 1],
                ],
              ]
            : [
                [
                  [1.25, 0, 0.75],
                  [0, 1, 0],
                  [0.75, 0, 1.25],
                ],
              ]
    nodes = matrices.map((m, j) => ({
      id: String.fromCharCode(65 + j),
      m: matrix(m),
      x: j * 4.65,
      y: 0,
      z: 0,
      next: j + 1 < matrices.length ? String.fromCharCode(66 + j) : '',
    }))
    selected = 'A'
    refresh()
    fit()
  },
  remember,
)
if (!renderer) ($('network') as HTMLButtonElement).disabled = true
const curves = curveLab(remember)
desk()
const vertex = vertexLab(remember)
const loadModel = modelUI(
  () => {
    const a = current()
    if (!a || kind(a.m) !== 'Map' || a.m.flat().some((z) => z[1])) return
    return a.m.flat().map((z) => String(z[0]))
  },
  () => {
    if (mode !== 'real') throw Error('Switch Network to Real before copying the chain.')
    return networkField(nodes, selected)
  },
  !!renderer,
)
const loadBench = benchUI(
  renderer
    ? (matrix) => {
        $('modelTab').click()
        loadModel('computed', matrix)
      }
    : undefined,
)
studioFile.register(
  'network',
  () => JSON.parse(snapshot()),
  (raw) => {
    const data = JSON.stringify(raw)
    restore(data, true)
    return () => {
      restore(data)
      historyStack.length = 0
    }
  },
)
installToolboxes()
workstation()
projectUI(
  () => nodes.map((n) => n.id),
  (id) => {
    if (!nodes.some((n) => n.id === id)) return
    selected = id
    $(renderer ? 'network' : 'spaces').click()
    refresh()
  },
)
workshop(
  renderer
    ? (matrix) => {
        $('modelTab').click()
        loadModel('computed', matrix)
      }
    : undefined,
)
lab.preset(1)
library((l) => {
  if (l.kind === 'feedback') {
    $('benchTab').click()
    launchJourney(l.preset ?? 0)
  } else if (l.kind === 'blankBoard') {
    $('benchTab').click()
    $('newBlank').click()
  } else if (l.kind === 'spatialBoard') {
    $('benchTab').click()
    loadBench('contraction')
    if (!$('benchGraph').classList.contains('spatial')) $('spatialToggle').click()
  } else if (l.kind === 'tensorGluing') {
    $('benchTab').click()
    $('bench').dispatchEvent(new Event('gluing-workshop'))
  } else if (l.kind === 'world' || l.kind === 'liveWorld') {
    $('bench').dispatchEvent(new Event('open-world'))
  } else if (l.kind === 'geometryStudio') {
    $('benchTab').click()
    $('bench').dispatchEvent(new Event('geometry-studio'))
  } else if (l.kind === 'studio') {
    $('benchTab').click()
    $('launchDesk').click()
  } else if (l.kind === 'geodesicAtlas') {
    $('benchTab').click()
    $('bench').dispatchEvent(new Event('geodesic-atlas-workshop'))
  } else if (l.kind === 'neighborhood') {
    $('benchTab').click()
    $('bench').dispatchEvent(new Event('neighborhood-workshop'))
  } else if (l.kind === 'covariantTaylor') {
    $('benchTab').click()
    $('bench').dispatchEvent(new Event('covariant-workshop'))
  } else if (l.kind === 'inspector') {
    $('benchTab').click()
    $('bench').dispatchEvent(new Event('inspector-workshop'))
  } else if (l.kind === 'eversion' || l.kind === 'intersections') {
    $('benchTab').click()
    $('bench').dispatchEvent(
      new Event(l.kind === 'intersections' ? 'intersection-workshop' : 'eversion-workshop'),
    )
  } else if (l.kind === 'spacetime') {
    $('benchTab').click()
    $('bench').dispatchEvent(new Event('spacetime-workshop'))
  } else if (l.kind === 'metricEinstein') {
    $('benchTab').click()
    $('bench').dispatchEvent(new Event('metric-einstein-workshop'))
  } else if (l.kind === 'connection') {
    $('benchTab').click()
    $('bench').dispatchEvent(new Event('connection-workshop'))
  } else if (l.kind === 'bianchi') {
    $('benchTab').click()
    $('bench').dispatchEvent(new Event('bianchi-workshop'))
  } else if (l.kind === 'algebra') {
    $('benchTab').click()
    $('bench').dispatchEvent(new Event('algebra-workshop'))
  } else if (l.kind === 'phase') {
    $('benchTab').click()
    $('bench').dispatchEvent(new Event('phase-workshop'))
  } else if (l.kind === 'discovery') {
    $('benchTab').click()
    $('bench').dispatchEvent(new Event('discovery-workshop'))
  } else if (l.kind === 'notebook') {
    $('benchTab').click()
    $('bench').dispatchEvent(new Event('notebook-workshop'))
  } else if (l.kind === 'proofCanvas') {
    $('benchTab').click()
    $('bench').dispatchEvent(new Event('proof-workshop'))
  } else if (l.kind === 'surgeryProof') {
    $('benchTab').click()
    $('bench').dispatchEvent(new Event('surgery-workshop'))
  } else if (l.kind === 'ricciFlow') {
    $('benchTab').click()
    $('bench').dispatchEvent(new Event('flow-workshop'))
  } else if (l.kind === 'sharedGeometry') {
    $('benchTab').click()
    $('bench').dispatchEvent(new Event('shared-workshop'))
  } else if (l.kind === 'dynamicGeometry') {
    $('benchTab').click()
    $('bench').dispatchEvent(new Event('dynamic-workshop'))
  } else if (l.kind === 'livingAtlas') {
    $('benchTab').click()
    $('bench').dispatchEvent(new Event('living-workshop'))
  } else if (l.kind === 'atlasNetwork') {
    $('benchTab').click()
    $('bench').dispatchEvent(new Event('atlas-network-workshop'))
  } else if (l.kind === 'ribbonNetwork') {
    $('benchTab').click()
    $('bench').dispatchEvent(new Event('ribbon-workshop'))
  } else if (l.kind === 'diagramGeometry') {
    $('benchTab').click()
    $('bench').dispatchEvent(new Event('diagram-workshop'))
  } else if (l.kind === 'sculptor') {
    $('benchTab').click()
    $('bench').dispatchEvent(new Event('sculptor-workshop'))
  } else if (l.kind === 'atlas') {
    $('benchTab').click()
    $('bench').dispatchEvent(new Event('atlas-workshop'))
  } else if (l.kind === 'paths') {
    $('benchTab').click()
    $('bench').dispatchEvent(new CustomEvent('paths-workshop', { detail: l.preset }))
  } else if (l.kind === 'holonomy') {
    $('benchTab').click()
    $('bench').dispatchEvent(new Event('loops-workshop'))
  } else if (l.kind === 'seams') {
    $('benchTab').click()
    $('bench').dispatchEvent(new Event('seams-workshop'))
  } else if (l.kind === 'film') {
    $('benchTab').click()
    $('bench').dispatchEvent(new Event('film-workshop'))
  } else if (l.kind === 'stokes') {
    $('benchTab').click()
    $('bench').dispatchEvent(new Event('stokes-workshop'))
  } else if (l.kind === 'sheets') {
    $('benchTab').click()
    $('bench').dispatchEvent(new CustomEvent('sheet-workshop'))
  } else if (l.kind === 'relief') {
    $('benchTab').click()
    $('bench').dispatchEvent(new CustomEvent('metric-sculpt', { detail: l.preset }))
  } else if (l.kind === 'tides') {
    $('benchTab').click()
    $('bench').dispatchEvent(new CustomEvent('tidal-lesson', { detail: l.id }))
  } else if (l.kind === 'manifold') {
    $('benchTab').click()
    $('showManifold').click()
  } else if (l.kind === 'bench') {
    $('benchTab').click()
    loadBench(l.id)
  } else if (l.kind === 'model' || l.kind === 'walk') {
    $('modelTab').click()
    loadModel(l.id)
  } else if (l.t) {
    remember()
    $('branchTab').click()
    vertex.load(l.t)
  } else if (l.kind === 'network') {
    remember()
    $('network').click()
    example(l.preset!)
  } else if (l.kind === 'curvature') {
    remember()
    $('curvature').click()
    const lorentz = l.id === 'weyl' || l.id === 'flat'
    curves.restore({
      open: true,
      lorentz,
      m: curvePreset(l.preset! - 1, lorentz),
      indices: [0, 1, 0, 1],
      layers: [true, true, true],
    })
  } else if (l.kind === 'memory') {
    $('proofTab').click()
    $('memoryMode').click()
    $('memoryDesk').querySelectorAll<HTMLButtonElement>('[data-tab]')[l.preset ?? 0].click()
    $('memoryDesk').querySelector<HTMLButtonElement>('[data-reset]')!.click()
  } else if (l.kind === 'pair' || l.kind === 'lean') {
    $('proofTab').click()
    if (l.kind === 'pair') {
      $('bilinearMode').click()
      $('restartProof').click()
    } else {
      $('leanMode').click()
      $('leanExample').click()
    }
  } else if (l.kind === 'exterior' || l.kind === 'proof') {
    $('curvature').click()
    for (const id of ['proof', 'exterior']) ($(id) as HTMLDetailsElement).open = id === l.kind
  } else {
    remember()
    $('spaces').click()
    if (l.map) {
      lab.restore()
      const next = lab.get()
      next.open = true
      next.views = (
        l.group === 'Arithmetic'
          ? ['Sphere', 'Integers', 'Finite field', 'Finite field']
          : ['Sphere', 'Cube', 'Grid', 'Basis']
      ).map((t, i) => viewCamera(t, i === 3 ? 3 : 2))
      nodes = [{ id: 'A', x: 0, y: 0, z: 0, next: '', m: matrix(l.map) }]
      selected = 'A'
      mode = 'real'
      refresh()
      fit()
    } else lab.preset(l.preset!)
  }
  document.querySelector('main')!.scrollTop = 0
  panel.scrollTop = 0
}, !!renderer)
render()
