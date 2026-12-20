import { studioFile } from '../project/archive.ts'
import { modelData, readModel } from '../project/model.ts'
import { walkUI } from './walk-ui.ts'
import { ambientView } from './ambient-ui.ts'
import * as T from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { TransformControls } from 'three/examples/jsm/controls/TransformControls.js'
import { models, readPoints, sample, unit, type Module, type Point } from '../algebra/model.ts'
const $ = (id: string) => document.getElementById(id)!
const input = (id: string) => $(id) as HTMLInputElement
const fmt = (n: number) => String(+n.toPrecision(6))
function download(file: string, content: string) {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([content], { type: 'text/plain' }))
  a.download = file
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 3000)
}
function viewport() {
  const view = $('modelView'),
    scene = new T.Scene(),
    cam = new T.PerspectiveCamera(42, 1, 0.01, 10000)
  const gl = new T.WebGLRenderer({ antialias: true, alpha: true })
  gl.setPixelRatio(Math.min(devicePixelRatio, 2))
  view.prepend(gl.domElement)
  const orbit = new OrbitControls(cam, gl.domElement),
    gizmo = new TransformControls(cam, gl.domElement),
    group = new T.Group()
  scene.add(group, gizmo.getHelper(), new T.HemisphereLight(0xe1faff, 0x8585cc, 1.65))
  const sun = new T.DirectionalLight(0xffefdf, 2.3)
  sun.position.set(4, 7, 4)
  scene.add(sun)
  const plane = new T.GridHelper(20, 40, 0x476777, 0x263246)
  scene.add(plane)
  const axes = new T.AxesHelper(1)
  scene.add(axes)
  let renderId = 0
  function paint() {
    if (!renderId)
      renderId = requestAnimationFrame(() => {
        renderId = 0
        if (view.clientWidth) gl.render(scene, cam)
      })
  }
  orbit.addEventListener('change', paint)
  gizmo.addEventListener('change', paint)
  gizmo.addEventListener('dragging-changed', (e) => {
    orbit.enabled = !e.value
  })
  const tools = ['orbit', 'translate', 'rotate', 'scale'] as const
  for (const mode of tools)
    $(mode + '3').onclick = () => {
      for (const key of tools) $(key + '3').classList.toggle('on', key === mode)
      if (mode === 'orbit') gizmo.detach()
      else {
        gizmo.attach(group)
        gizmo.setMode(mode)
        gizmo.setSpace('local')
      }
      paint()
    }
  function resize() {
    if (!view.clientWidth || !view.clientHeight) return
    cam.aspect = view.clientWidth / view.clientHeight
    cam.updateProjectionMatrix()
    gl.setSize(view.clientWidth, view.clientHeight)
    paint()
  }
  new ResizeObserver(resize).observe(view)
  const pinned = new T.Group()
  scene.add(pinned)
  function dispose(obj: T.Object3D) {
    const geometries = new Set<T.BufferGeometry>(),
      materials = new Set<T.Material>()
    obj.traverse((o) => {
      if (o instanceof T.Mesh || o instanceof T.Points || o instanceof T.Line) {
        geometries.add(o.geometry)
        materials.add(o.material)
      }
    })
    geometries.forEach((g) => g.dispose())
    materials.forEach((m) => m.dispose())
    obj.clear()
  }
  function pinList() {
    $('pinned3').replaceChildren()
    for (const obj of pinned.children) {
      const row = document.createElement('div'),
        toggle = document.createElement('button'),
        remove = document.createElement('button')
      row.className = 'tools3'
      toggle.textContent = (obj.visible ? '● ' : '○ ') + obj.name
      toggle.title = 'Show or hide this comparison'
      toggle.onclick = () => {
        obj.visible = !obj.visible
        pinList()
        paint()
      }
      remove.textContent = '×'
      remove.title = 'Remove this comparison'
      remove.onclick = () => {
        pinned.remove(obj)
        dispose(obj)
        pinList()
        paint()
      }
      row.append(toggle, remove)
      $('pinned3').append(row)
    }
    ;($('pin3') as HTMLButtonElement).disabled = pinned.children.length >= 6
  }
  $('pin3').onclick = () => {
    const first = group.children[0] as T.Mesh | T.Points
    if (!first) return
    const layer = new T.Group()
    layer.position.copy(group.position)
    layer.quaternion.copy(group.quaternion)
    layer.scale.copy(group.scale)
    const color = [0xffb873, 0xab9aff, 0x76deff, 0xff91bc][pinned.children.length % 4]
    layer.add(
      first instanceof T.Points
        ? new T.Points(
            first.geometry.clone(),
            new T.PointsMaterial({ color, size: 3, sizeAttenuation: false }),
          )
        : new T.Mesh(
            first.geometry.clone(),
            new T.MeshBasicMaterial({
              color,
              wireframe: true,
              transparent: true,
              opacity: 0.29,
              depthWrite: false,
            }),
          ),
    )
    layer.name = $('modelTitle').textContent + ' · ' + $('t3').textContent
    pinned.add(layer)
    pinList()
    paint()
  }
  $('clear3').onclick = () => {
    dispose(pinned)
    pinList()
    paint()
  }
  function fit() {
    resize()
    const box = new T.Box3().setFromObject(group)
    for (const p of pinned.children) if (p.visible) box.expandByObject(p)
    const radius = Math.max(0.01, box.getSize(new T.Vector3()).length() / 2)
    box.getCenter(orbit.target)
    const distance = (radius * 3.35) / Math.min(1, cam.aspect)
    cam.position
      .copy(orbit.target)
      .addScaledVector(new T.Vector3(1, 0.68, 1.48).normalize(), distance)
    cam.near = distance / 5000
    cam.far = distance * 1000
    cam.updateProjectionMatrix()
    plane.position.copy(orbit.target)
    plane.position.y = box.min.y - radius * 0.1
    plane.scale.setScalar(radius / 2)
    axes.position.copy(plane.position)
    axes.scale.setScalar(radius * 0.35)
    orbit.update()
    paint()
  }
  function reset() {
    group.position.set(0, 0, 0)
    group.rotation.set(0, 0, 0)
    group.scale.setScalar(1)
    fit()
  }
  $('reset3').onclick = reset
  $('fit3').onclick = fit
  return (data: ReturnType<typeof sample>, frame: boolean) => {
    dispose(group)
    const { vertices: vs, faces } = data,
      ws = vs.map((v) => v.w),
      min = Math.min(...ws),
      max = Math.max(...ws)
    const colors = ws.flatMap((w) =>
      new T.Color(0x9a83ff)
        .lerp(new T.Color(0x43ebbc), max === min ? 0.75 : (w - min) / (max - min))
        .toArray(),
    )
    function geometry(k: 'p' | 'q') {
      const g = new T.BufferGeometry()
      g.setAttribute(
        'position',
        new T.Float32BufferAttribute(
          vs.flatMap((v) => v[k]),
          3,
        ),
      )
      g.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
      if (faces.length) {
        g.setIndex(faces)
        g.computeVertexNormals()
      }
      return g
    }
    const style = input('style3').value
    if (faces.length && style !== 'Points') {
      const g = geometry('q')
      group.add(
        new T.Mesh(
          g,
          new T.MeshStandardMaterial({
            side: T.DoubleSide,
            vertexColors: true,
            roughness: 0.43,
            metalness: 0.16,
            wireframe: style === 'Wireframe',
          }),
        ),
      )
      if (style === 'Surface')
        group.add(
          new T.Mesh(
            g,
            new T.MeshBasicMaterial({
              color: 0x0c2644,
              wireframe: true,
              transparent: true,
              opacity: 0.14,
              depthWrite: false,
            }),
          ),
        )
    } else {
      const g = geometry('q')
      g.setIndex(null)
      group.add(
        new T.Points(
          g,
          new T.PointsMaterial({ size: 5, vertexColors: true, sizeAttenuation: false }),
        ),
      )
    }
    if (input('ghost3').checked) {
      const g = geometry('p')
      group.add(
        faces.length
          ? new T.Mesh(
              g,
              new T.MeshBasicMaterial({
                wireframe: true,
                transparent: true,
                color: 0xffbf78,
                opacity: 0.24,
              }),
            )
          : new T.Points(
              g,
              new T.PointsMaterial({ color: 0xffbd67, size: 4, sizeAttenuation: false }),
            ),
      )
    }
    if (input('arrows3').checked) {
      const stride = Math.max(1, Math.floor(vs.length / 65))
      for (let i = 0; i < vs.length; i += stride) {
        const v = vs[i],
          start = new T.Vector3(...v.p),
          delta = new T.Vector3(...v.q).sub(start),
          len = delta.length()
        if (len > 1e-8)
          group.add(
            new T.ArrowHelper(delta.normalize(), start, len, 0xffb969, len * 0.2, len * 0.075),
          )
      }
    }
    $('read3').textContent =
      (faces.length
        ? faces.length + ' triangles   ·   Area ≈ ' + fmt(data.area) + '   ·   ∫ f dA ≈ '
        : vs.length + ' data rows   ·   Σ f = ') +
      fmt(data.integral) +
      '   ·   f ∈ [' +
      fmt(min) +
      ', ' +
      fmt(max) +
      ']'
    if (frame) reset()
    else paint()
  }
}
export function modelUI(
  selected: () => string[] | undefined,
  network: () => ReturnType<typeof import('../geometry/ambient.ts').networkField>,
  webgl: boolean,
) {
  const walk = walkUI()
  if (!webgl) {
    $('modelTab').textContent = 'Walk'
    $('exitWalk').textContent = '← Spaces'
    $('exitWalk').onclick = () => $('spaces').click()
  }
  let volume: ReturnType<typeof ambientView> | undefined
  let inside = false
  let show: ReturnType<typeof viewport> | undefined
  let current = models.mobius,
    points: Point[] | undefined,
    result: ReturnType<typeof sample> | undefined,
    active = false
  const undo: { m: Module; p?: Point[] }[] = []
  const err = (s: string) => ($('error3').textContent = s)
  const plugins = new Map(Object.entries(models))
  const menu = $('module3') as HTMLSelectElement
  for (const [id, m] of plugins) menu.add(new Option(m.name, id))
  const fields = (id: string, n: number) =>
    Array.from({ length: n }, (_, i) => {
      const el = document.createElement('input')
      el.setAttribute(
        'aria-label',
        id === 'chart3'
          ? 'xyz'[i] + ' equation'
          : 'T ' + (1 + Math.floor(i / 3)) + ', ' + (1 + (i % 3)),
      )
      el.spellcheck = false
      $(id).append(el)
      return el
    })
  const chart = fields('chart3', 3),
    tensor = fields('field3', 9)
  function fill(m: Module) {
    $('modelTitle').textContent = m.name
    input('vars3').value = m.vars
    input('res3').value = String(m.res)
    input('slider3').value = String(m.t)
    input('density3').value = m.density
    chart.forEach((f, i) => (f.value = m.surface[i]))
    tensor.forEach((f, i) => (f.value = m.tensor[i]))
    menu.value = [...plugins].find(([, v]) => v.name === m.name)?.[0] || ''
  }
  const draft = (): Module => ({
    name: current.name,
    format: 'tensor-space.model/1',
    vars: input('vars3').value,
    t: +input('slider3').value,
    res: +input('res3').value,
    surface: chart.map((f) => f.value),
    tensor: tensor.map((f) => f.value),
    density: input('density3').value,
  })
  function remember() {
    undo.push({ m: current, p: points })
    if (undo.length > 25) undo.shift()
  }
  const stage = $('stage3') as HTMLSelectElement
  let stages: ReturnType<typeof network>['stages'] = []
  function apply(m: Module, p: Point[] | undefined, frame = false, save = true) {
    try {
      const data = sample(m, p)
      if (!show) show = viewport()
      if (save) remember()
      points = p
      result = data
      current = m
      fill(m)
      show(data, frame)
      if (inside) volume?.(m, frame)
      $('chainInfo3').hidden = true
      err('')
      $('t3').textContent = fmt(m.t)
      $('source3').textContent = p
        ? p.length +
          ' rows · first three columns become x, y, z. ' +
          (p[0].data ? 'Variables: ' + Object.keys(p[0].data).join(', ') : '')
        : 'Parametric surface · x, y, z in order'
      return true
    } catch (e) {
      err((e as Error).message)
      return false
    }
  }
  function changeView(value: boolean) {
    try {
      if (value && !volume) volume = ambientView()
      inside = value
      $('modelView').hidden = value
      $('ambientView').hidden = !value
      $('ambientInfo').hidden = !value
      $('modelSpace').classList.toggle('ambient', value)
      $('volume3').classList.toggle('on', value)
      $('surfaceView3').classList.toggle('on', !value)
      if (value) {
        volume!(current, true)
        $('ambientView').querySelector('canvas')?.focus({ preventScroll: true })
      }
    } catch (e) {
      err((e as Error).message)
    }
  }
  $('volume3').onclick = () => changeView(true)
  $('surfaceView3').onclick = () => changeView(false)
  $('room3').onclick = () => {
    input('factor3').value = input('steps3').value = '1'
    if (apply({ ...models.helicoid, t: 0.65 }, undefined, true)) {
      input('ride3').checked = true
      input('reference3').checked = false
      input('amount3').value = '1'
      volume?.(current)
      $('home3').click()
    }
  }
  $('chain3').onclick = () => {
    try {
      const chain = network()
      if (apply({ ...draft(), tensor: chain.tensor }, points, true)) {
        stages = chain.stages
        stage.replaceChildren(...stages.map((s, i) => new Option(i + ' · ' + s.path, String(i))))
        stage.selectedIndex = stages.length - 1
        $('chainInfo3').hidden = false
      }
    } catch (e) {
      err((e as Error).message)
    }
  }
  stage.onchange = () => {
    const item = stages[stage.selectedIndex]
    if (apply({ ...draft(), tensor: item.tensor }, points, false)) $('chainInfo3').hidden = false
    else
      stage.selectedIndex = stages.findIndex((s) =>
        s.tensor.every((x, i) => x === current.tensor[i]),
      )
  }
  function activate(on: boolean) {
    active = on
    document.body.classList.toggle('modeling', on)
    $('modelSpace').hidden = !on
    $('modelTab').classList.toggle('on', on)
    if (on) ($('settings') as HTMLDialogElement).close()
  }
  const load = (id: string) => {
    activate(true)
    if (!apply(plugins.get(id)!, id.startsWith('plugin') ? points : undefined, true))
      menu.value = [...plugins].find(([, v]) => v.name === current.name)?.[0] || ''
  }
  $('modelTab').onclick = () => {
    activate(true)
    if (!webgl) walk(true)
    else if (!result) apply(current, points, true, false)
  }
  for (const id of ['branchTab', 'curvature', 'network', 'spaces', 'proofTab'])
    $(id).addEventListener('click', () => activate(false))
  menu.onchange = () => load(menu.value)
  $('apply3').onclick = () => apply(draft(), points)
  $('undo3').onclick = () => {
    const u = undo.pop()
    if (u) apply(u.m, u.p, true, false)
  }
  for (const id of ['style3', 'ghost3', 'arrows3'])
    $(id).onchange = () => {
      if (result) show?.(result, false)
    }
  let tick = 0
  input('slider3').onpointerdown = remember
  input('slider3').onkeydown = remember
  input('slider3').oninput = () => {
    if (!tick)
      tick = requestAnimationFrame(() => {
        tick = 0
        if (active) apply(draft(), points, false, false)
      })
  }
  for (const id of ['identity3', 'twist3', 'from3']) {
    $(id).onclick = () => {
      const a = id === 'from3' ? selected() : id === 'twist3' ? models.helicoid.tensor : unit
      if (!a) {
        err('Select a real 3 × 3 map in Network or Spaces first.')
        return
      }
      apply({ ...draft(), tensor: a.slice() }, points)
    }
  }
  $('csv3').onclick = () => input('points3').click()
  $('surface3').onclick = () => apply(draft(), undefined, true)
  $('install3').onclick = () => input('json3').click()
  for (const id of ['points3', 'json3']) {
    const file = input(id)
    file.onchange = async () => {
      const f = file.files?.[0]
      if (!f) return
      file.value = ''
      try {
        if (f.size > (id === 'points3' ? 3000000 : 16384)) throw Error('File exceeds size limit.')
        const text = await f.text()
        if (id === 'points3') apply(draft(), readPoints(text), true)
        else {
          const m: Module = JSON.parse(text)
          const key = 'plugin' + plugins.size
          if (typeof m.name === 'string' && m.name.length <= 80) {
            const base = m.name.trim() || 'Untitled'
            m.name = base
            let i = 1
            while ([...plugins.values()].some((v) => v.name === m.name))
              m.name = base.slice(0, 64) + ' (' + ++i + ')'
          }
          if (apply(m, points, true)) {
            plugins.set(key, current)
            menu.add(new Option(current.name + ' · plugin', key))
            menu.value = key
          }
        }
      } catch (e) {
        err((e as Error).message)
      }
    }
  }
  $('save3').onclick = () => {
    if (apply(draft(), points, false, false))
      download('tensor-model.json', JSON.stringify(current, null, 2))
  }
  $('data3').onclick = () => {
    if (apply(draft(), points, false, false) && result)
      download(
        'tensor-output.csv',
        'x,y,z,X,Y,Z,density\n' +
          result.vertices.map((v) => [...v.p, ...v.q, v.w].join(',')).join('\n'),
      )
  }
  studioFile.register(
    'model',
    () => modelData(current, points),
    (raw) => {
      const saved = readModel(raw)
      return () => {
        if (webgl && result) {
          if (!apply(saved.model, saved.points, true, false)) throw Error('Model restore failed.')
        } else {
          current = saved.model
          points = saved.points
          fill(current)
        }
        undo.length = 0
      }
    },
  )
  return (id: string, computed?: number[]) => {
    walk(id === 'walk', id === 'walk')
    if (id === 'walk') return
    if (computed) {
      input('factor3').value = input('steps3').value = '1'
      if (apply({ ...models.mobius, tensor: computed.map(String) }, undefined, true)) {
        changeView(true)
        input('amount3').value = '1'
        volume?.(current)
        $('home3').click()
        $('modelTitle').textContent = 'Workbench map · snapshot'
      }
    } else if (id === 'inside') {
      changeView(true)
      if (inside) $('room3').click()
    } else {
      changeView(false)
      load(id)
    }
    $('modelPanel').scrollTop = 0
  }
}
