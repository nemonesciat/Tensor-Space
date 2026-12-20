import { iterateField } from '../geometry/iteration.ts'
import * as T from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { ambientField, interpolate, lattice, localProbe, type Field } from '../geometry/ambient.ts'
import type { Module, Point } from '../algebra/model.ts'

const get = (id: string) => document.getElementById(id)!
const input = (id: string) => get(id) as HTMLInputElement
const fmt = (v: number) => String(+v.toPrecision(4))
const vector = (p: number[]) => '(' + p.map(fmt).join(', ') + ')'
export function ambientView() {
  const host = get('ambientView')
  const gl = new T.WebGLRenderer({ antialias: true, alpha: true })
  gl.setPixelRatio(Math.min(2, devicePixelRatio))
  const canvas = gl.domElement
  host.prepend(canvas)
  canvas.tabIndex = 0
  canvas.setAttribute('aria-label', 'Ambient lattice. Drag to look. W A S D to fly, Q down, E up.')
  const scene = new T.Scene(),
    eye = new T.PerspectiveCamera(78, 1, 0.008, 500),
    outside = new T.PerspectiveCamera(47, 1, 0.01, 500)
  const orbit = new OrbitControls(outside, canvas)
  orbit.enabled = false
  const grid = lattice(),
    palette = [0x71c6ff, 0xbb98ff, 0x54f2c6, 0xffcf83].map((c) => new T.Color(c))
  const original = new T.BufferGeometry()
  original.setAttribute('position', new T.Float32BufferAttribute(grid.points.flat(), 3))
  original.setIndex(grid.indices)
  const geometry = original.clone()
  geometry.setAttribute(
    'color',
    new T.Float32BufferAttribute(
      grid.kinds.flatMap((i) => palette[i].toArray()),
      3,
    ),
  )
  const ghost = new T.LineSegments(
    original,
    new T.LineBasicMaterial({
      color: 0xf4f6ff,
      transparent: true,
      opacity: 0.17,
      depthWrite: false,
    }),
  )
  const lines = new T.LineSegments(
    geometry,
    new T.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.84 }),
  )
  const marker = new T.Mesh(
    new T.SphereGeometry(0.085),
    new T.MeshBasicMaterial({ color: 0xff796b }),
  )
  scene.add(ghost, lines, marker)
  let anchor = new T.Vector3(0.32, 0.28, 2.55),
    yaw = 0,
    pitch = 0
  let field: Field = (p) => p,
    valid = false,
    frame = 0
  const held = new Set<string>()
  const render = () => {
    if (host.clientWidth && host.clientHeight) gl.render(scene, orbit.enabled ? outside : eye)
  }
  orbit.addEventListener('change', render)
  function resize() {
    const w = host.clientWidth,
      h = host.clientHeight
    if (!w || !h) return
    gl.setSize(w, h)
    for (const c of [eye, outside]) {
      c.aspect = w / h
      c.updateProjectionMatrix()
    }
    render()
  }
  new ResizeObserver(resize).observe(host)
  function observe() {
    if (!valid) return
    const p = anchor.toArray() as Point
    eye.rotation.set(pitch, yaw, 0, 'YXZ')
    eye.position.copy(anchor)
    try {
      const probe = localProbe(field, p)
      if (input('ride3').checked) eye.position.fromArray(probe.position)
      const d = probe.signedVolume
      get('probe3').textContent =
        'Probe ' +
        vector(p) +
        ' → ' +
        vector(probe.position) +
        '   ·   axis lengths ≈ ' +
        vector(probe.lengths) +
        '   ·   det J ≈ ' +
        fmt(d) +
        (Math.abs(d) < 1e-7 ? '   ·   near collapse' : d < 0 ? '   ·   reversed orientation' : '')
    } catch {
      get('probe3').textContent =
        'Field undefined near this probe. Using the fixed camera. Move or choose Home.'
    }
    marker.position.copy(eye.position)
    marker.visible = orbit.enabled
    ghost.visible = input('reference3').checked
    render()
  }
  function fit() {
    const bounds = new T.Box3().setFromObject(lines)
    if (ghost.visible) bounds.expandByObject(ghost)
    bounds.expandByPoint(eye.position)
    bounds.getCenter(orbit.target)
    const r = Math.max(1, bounds.getSize(new T.Vector3()).length() / 2)
    const d = (3 * r) / Math.min(1, outside.aspect)
    outside.near = d / 10000
    outside.far = d * 500
    outside.updateProjectionMatrix()
    outside.position.copy(orbit.target).addScaledVector(new T.Vector3(1, 0.65, 1.5).normalize(), d)
    orbit.update()
  }
  let current: Module
  function redraw() {
    try {
      const s = +input('amount3').value
      get('mix3').textContent = Math.round(s * 100) + '%'
      field = interpolate(
        iterateField(
          ambientField(current),
          input('factor3').valueAsNumber,
          input('steps3').valueAsNumber,
        ),
        s,
      )
      const attr = geometry.getAttribute('position')
      grid.points.forEach((p, i) => {
        const [x, y, z] = field(p)
        attr.setXYZ(i, x, y, z)
      })
      attr.needsUpdate = true
      geometry.computeBoundingSphere()
      valid = true
      lines.visible = true
      observe()
    } catch (e) {
      valid = false
      lines.visible = ghost.visible = marker.visible = false
      get('probe3').textContent = 'Cannot sample this volume. ' + (e as Error).message
      render()
    }
  }
  function mode(exterior: boolean) {
    held.clear()
    orbit.enabled = exterior
    get('inside3').classList.toggle('on', !exterior)
    get('outside3').classList.toggle('on', exterior)
    get('fly3').hidden = exterior
    get('flyHint').textContent = exterior
      ? 'Drag to orbit · scroll to zoom · coral dot marks the observer'
      : 'Drag to look · W A S D move · Q/E down/up'
    observe()
    if (exterior && valid) fit()
    canvas.focus({ preventScroll: true })
  }
  get('inside3').onclick = () => mode(false)
  get('outside3').onclick = () => mode(true)
  get('home3').onclick = () => {
    anchor.set(0.32, 0.28, 2.55)
    yaw = pitch = 0
    mode(false)
  }
  input('ride3').onchange = observe
  input('reference3').onchange = observe
  input('factor3').oninput = input('steps3').oninput = redraw
  get('fitVolume').onclick = () => mode(true)
  get('resetSteps').onclick = () => {
    input('factor3').value = input('steps3').value = '1'
    redraw()
  }
  input('amount3').oninput = redraw
  function move(keys: Set<string>, distance: number) {
    const axis = (a: string, b: string) => Number(keys.has(a)) - Number(keys.has(b))
    const v = new T.Vector3(axis('d', 'a'), 0, axis('s', 'w')).applyQuaternion(eye.quaternion)
    v.y += axis('e', 'q')
    anchor.addScaledVector(v.normalize(), distance).clampScalar(-3, 3)
    observe()
  }
  let last = 0
  function fly(now: number) {
    frame = 0
    if (!held.size || orbit.enabled || !host.clientWidth) return
    move(held, Math.min(0.05, (now - last) / 1000) * 1.45)
    last = now
    frame = requestAnimationFrame(fly)
  }
  canvas.onkeydown = (e) => {
    const key = e.key.toLowerCase()
    if (
      orbit.enabled ||
      e.altKey ||
      e.ctrlKey ||
      e.metaKey ||
      !['w', 'a', 's', 'd', 'q', 'e'].includes(key)
    )
      return
    e.preventDefault()
    held.add(key)
    if (!frame) {
      last = performance.now() - 16
      frame = requestAnimationFrame(fly)
    }
  }
  canvas.onkeyup = (e) => {
    held.delete(e.key.toLowerCase())
  }
  canvas.onblur = () => held.clear()
  window.addEventListener('blur', () => held.clear())
  for (const b of host.querySelectorAll<HTMLButtonElement>('[data-fly]')) {
    b.onclick = () => {
      move(new Set([b.dataset.fly!]), 0.24)
      canvas.focus({ preventScroll: true })
    }
  }
  let drag: { id: number; x: number; y: number } | undefined
  canvas.onpointerdown = (e) => {
    if (orbit.enabled || drag) return
    canvas.focus({ preventScroll: true })
    canvas.setPointerCapture(e.pointerId)
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY }
  }
  canvas.onpointermove = (e) => {
    if (!drag || drag.id !== e.pointerId || orbit.enabled) return
    yaw -= (e.clientX - drag.x) * 0.005
    pitch = T.MathUtils.clamp(pitch - (e.clientY - drag.y) * 0.005, -1.54, 1.54)
    drag.x = e.clientX
    drag.y = e.clientY
    observe()
  }
  canvas.onlostpointercapture = () => {
    drag = undefined
  }
  return (m: Module, reset = false) => {
    current = m
    resize()
    redraw()
    if (reset && valid && orbit.enabled) fit()
  }
}
