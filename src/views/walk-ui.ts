import { studioFile } from '../project/archive.ts'
import { Vector3 as V } from 'three'
import { journey, defaultWalk, readWalk, type Walk } from '../geometry/journey.ts'
const $ = (id: string) => document.getElementById(id)!
const f = (id: string) => $(id) as HTMLInputElement
const fmt = (x: number) => String(+x.toFixed(4))
const deg = (x: number) => fmt((x * 180) / Math.PI) + '°'
const mint = '#70f0cd',
  gold = '#ffbd75'
type Trip = ReturnType<typeof journey>
export function diagram(w: Walk, j: Trip, local: boolean) {
  const sphere = w.surface === 'sphere'
  const [a, b, c] = j.flags
  const center = sphere ? a.clone().add(b).add(c).normalize() : new V(0, 0, 1)
  const north = sphere ? a.clone().projectOnPlane(center).normalize() : new V(0, 1, 0)
  const right = new V().crossVectors(north, center)
  const origin = sphere ? new V() : b.clone().add(c).multiplyScalar(0.37)
  const scale = local ? 75 : sphere ? 175 : 127
  function xy(p: V) {
    if (local) {
      const v = j.local(p)
      return [250 + scale * v.x, 212 - scale * v.y]
    }
    const v = p.clone().sub(origin)
    return [250 + scale * v.dot(right), 212 - scale * v.dot(north)]
  }
  function path(points: V[], color: string, width: number, opacity = 1) {
    return (
      '<polyline fill="none" stroke-linejoin="round" stroke-linecap="round" stroke="' +
      color +
      '" stroke-width="' +
      width +
      '" opacity="' +
      opacity +
      '" points="' +
      points.map((p) => xy(p).map(fmt).join(',')).join(' ') +
      '"/>'
    )
  }
  let svg =
    '<defs><radialGradient id="ball" cx=".34" cy=".28" r=".76"><stop stop-color="#224a60"/><stop offset="1" stop-color="#0c1b31"/></radialGradient></defs>'
  if (local || !sphere) {
    for (let i = -6; i <= 6; i++) {
      const n = (i * scale) / 2
      if (local && i > 0)
        svg += '<circle cx="250" cy="212" r="' + n + '" fill="none" stroke="#294057"/>'
      if (!local || !i) {
        const [x, y] = local ? [250, 212] : xy(a)
        svg += '<path d="M' + (x + n) + ' 0v424 M0 ' + (y + n) + 'h500" stroke="#21394f"/>'
      }
    }
  } else {
    svg += '<circle cx="250" cy="212" r="175" fill="url(#ball)" stroke="#548098"/>'
    for (let i = -4; i <= 4; i++) {
      const v = i * 0.2,
        r = Math.sqrt(1 - v * v)
      for (const axis of [north, right]) {
        const other = axis === north ? right : north
        svg += path(
          Array.from({ length: 49 }, (_, n) =>
            axis
              .clone()
              .multiplyScalar(v)
              .addScaledVector(other, r * Math.cos((n * Math.PI) / 48))
              .addScaledVector(center, r * Math.sin((n * Math.PI) / 48)),
          ),
          '#638fa7',
          0.85,
          0.32,
        )
      }
    }
  }
  const route = j.legs.map((l) => Array.from({ length: 49 }, (_, i) => l.at(i / 48).point))
  svg +=
    '<polygon points="' +
    route
      .flat()
      .map((v) => xy(v).map(fmt).join(','))
      .join(' ') +
    '" fill="#52d5ca" opacity=".09"/>'
  route.forEach((points, i) => {
    svg += path(points, '#99b7db', 2)
    const t = Math.max(0, Math.min(1, (w.progress - j.stops[i]) / (j.stops[i + 1] - j.stops[i])))
    if (t) svg += path([...points.slice(0, Math.ceil(48 * t)), j.legs[i].at(t).point], mint, 4)
  })
  j.flags.forEach((p, i) => {
    const [x, y] = xy(p)
    svg +=
      '<circle cx="' +
      x +
      '" cy="' +
      y +
      '" r="5" fill="#eef4ff"/><text x="' +
      (x + 9) +
      '" y="' +
      (y - 9) +
      '" fill="#fff" font-size="17" stroke="#091725" stroke-width="4" paint-order="stroke">' +
      'ABC'[i] +
      '</text>'
  })
  const [x, y] = local ? [250, 212] : xy(j.point)
  function arrow(v: V, color: string, len: number, dashed: boolean) {
    const dx = local ? (dashed ? 1 : Math.cos(j.bearing)) : v.dot(right)
    const dy = local ? (dashed ? 0 : -Math.sin(j.bearing)) : -v.dot(north)
    const end = Math.hypot(dx, dy) * len
    return (
      '<g transform="translate(' +
      x +
      ' ' +
      y +
      ') rotate(' +
      (Math.atan2(dy, dx) * 180) / Math.PI +
      ')"><path d="M0 0H' +
      end +
      '" stroke="' +
      color +
      '" stroke-width="4" ' +
      (dashed ? 'stroke-dasharray="6 4"' : '') +
      '/><path d="M' +
      end +
      ' 0l-10 -6v12Z" fill="' +
      color +
      '"/></g>'
    )
  }
  svg +=
    arrow(j.direct, gold, 80, true) +
    arrow(j.vector, mint, 57, false) +
    '<circle cx="' +
    x +
    '" cy="' +
    y +
    '" r="5" fill="#091725" stroke="' +
    mint +
    '" stroke-width="3"/>'
  return svg
}
export function walkUI() {
  let w = { ...defaultWalk },
    local = false,
    frame = 0,
    last = 0
  const lab = $('walkLab')
  const params = [
    ['radius', 'Radius / scale', 0.5, 5, 0.1],
    ['b', 'Arc AB', 35, 90, 1],
    ['c', 'Arc AC', 35, 90, 1],
    ['opening', 'Angle at A', 30, 105, 1],
  ] as const
  function stop() {
    cancelAnimationFrame(frame)
    frame = 0
    $('walkPlay').textContent = w.progress === 1 ? 'Replay' : 'Play'
  }
  function seek(t: number) {
    stop()
    w.progress = t
    refresh()
  }
  function refresh() {
    const j = journey(w)
    $('walkDiagram').innerHTML = diagram(w, j, local)
    f('walkTime').value = String(w.progress)
    $('travelled').textContent =
      j.legs[j.legIndex].name + ' · ' + fmt(w.progress * j.perimeter) + ' / ' + fmt(j.perimeter)
    $('bearing').textContent = deg(j.bearing)
    $('walkPlay').textContent = frame ? 'Pause' : w.progress === 1 ? 'Replay' : 'Play'
    for (const [i, b] of Array.from($('walkStops').children).entries())
      b.classList.toggle('on', Math.abs(w.progress - j.stops[i]) < 1e-6)
  }
  function sync() {
    const j = journey(w)
    for (const [key, title, min, max, step] of params) {
      let control = f('walk-' + key)
      if (!control) {
        const line = document.createElement('label')
        line.innerHTML =
          title +
          '<input type="range" min="' +
          min +
          '" max="' +
          max +
          '" step="' +
          step +
          '" id="walk-' +
          key +
          '"><output></output>'
        $('walkParams').append(line)
        control = f('walk-' + key)
        control.oninput = () => {
          w[key] = +control.value
          stop()
          sync()
        }
      }
      control.value = String(w[key])
      control.nextElementSibling!.textContent = fmt(w[key]) + (key === 'radius' ? '' : '°')
    }
    for (const [id, active] of [
      ['sphereWalk', w.surface === 'sphere'],
      ['planeWalk', w.surface === 'plane'],
      ['reverseWalk', w.reverse],
      ['localMap', local],
      ['globe', !local],
    ] as const) {
      $(id).classList.toggle('on', active)
      $(id).setAttribute('aria-pressed', String(active))
    }
    $('walkCaption').textContent = local
      ? 'You are at the center. Rings are ' +
        fmt(0.5 * w.radius) +
        ' units apart. Bearings and distances from you are preserved. The direct arrow points right.'
      : 'The arrows share a tangent plane. Projection can shorten them. Open Traveler’s map to compare directions from your position.'
    $('walkStops').replaceChildren(
      ...j.stops.map((s, i) => {
        const b = document.createElement('button')
        b.textContent = ['A · Start', w.reverse ? 'C' : 'B', w.reverse ? 'B' : 'C', 'A · Finish'][i]
        b.onclick = () => seek(s)
        return b
      }),
    )
    const row = (label: string, value: string) =>
      '<div class="vline">' + label + '<b>' + value + '</b></div>'
    $('loopStats').innerHTML =
      row('Angles A, B, C', j.angles.map(deg).join(' · ')) +
      row('Sum − 180°', deg(j.excess)) +
      row('Area', fmt(j.area)) +
      row('Curvature K', fmt(j.curvature)) +
      row('Signed K × area', deg(j.predicted)) +
      row('Transport rotation', deg(j.rotation)) +
      row(
        'Difference',
        Math.abs(j.predicted - j.rotation) < 1e-10
          ? 'Below 10⁻¹⁰ rad'
          : deg(j.rotation - j.predicted),
      )
    $('walkReason').textContent =
      w.surface === 'plane'
        ? 'In the plane the carried vector is constant. The path turns at each flag, but the arrow never turns. The three angles sum to 180°.'
        : w.b === 90 && w.c === 90 && w.opening === 90
          ? 'The triangle covers one eighth of a sphere. Its area is πR²/2. Multiply by 1/R² to predict a quarter turn. Reverse the route to change the sign.'
          : 'Each great-circle leg rotates the arrow about the normal to its plane. Composing these rotations gives the measured turn. Gauss–Bonnet predicts the signed angle excess for this geodesic loop.'
    refresh()
  }
  function animate(now: number) {
    if (!lab.clientWidth) {
      stop()
      return
    }
    w.progress = Math.min(1, w.progress + Math.min(100, now - last) / 12000)
    last = now
    refresh()
    if (w.progress === 1) stop()
    else frame = requestAnimationFrame(animate)
  }
  $('walkPlay').onclick = () => {
    if (frame) return stop()
    if (w.progress === 1) w.progress = 0
    last = performance.now()
    frame = requestAnimationFrame(animate)
  }
  f('walkTime').oninput = () => seek(+f('walkTime').value)
  $('walkEnd').onclick = () => seek(1)
  $('reverseWalk').onclick = () => {
    stop()
    w.reverse = !w.reverse
    sync()
  }
  $('planeWalk').onclick = () => {
    w.surface = 'plane'
    sync()
  }
  $('sphereWalk').onclick = () => {
    w.surface = 'sphere'
    sync()
  }
  $('globe').onclick = () => {
    local = false
    sync()
  }
  $('localMap').onclick = () => {
    local = true
    sync()
  }
  $('octant').onclick = () => {
    stop()
    w = { ...defaultWalk }
    sync()
  }
  $('walkSave').onclick = () => {
    const a = document.createElement('a')
    a.href = URL.createObjectURL(
      new Blob([JSON.stringify(w, null, 2)], { type: 'application/json' }),
    )
    a.download = 'tensor-walk.json'
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 3000)
  }
  $('walkOpen').onclick = () => {
    stop()
    f('walkFile').click()
  }
  f('walkFile').onchange = async () => {
    const file = f('walkFile').files?.[0]
    f('walkFile').value = ''
    if (!file) return
    try {
      if (file.size > 4096) throw Error('Walk file exceeds 4 KB.')
      w = readWalk(JSON.parse(await file.text()))
      $('walkError').textContent = ''
      sync()
    } catch (e) {
      $('walkError').textContent = (e as Error).message
    }
  }
  function show(open: boolean, reset = false) {
    stop()
    if (reset) {
      w = { ...defaultWalk }
      local = false
    }
    lab.hidden = !open
    $('modelSpace').classList.toggle('walking', open)
    if (open) {
      $('walkError').textContent = ''
      sync()
      lab.scrollTop = 0
    }
  }
  $('walk3').onclick = () => show(true)
  $('exitWalk').onclick = () => show(false)
  studioFile.register(
    'walk',
    () => w,
    (raw) => {
      const saved = readWalk(raw)
      return () => {
        stop()
        w = saved
        sync()
      }
    },
  )
  return show
}
