import { Vector3 as V, Quaternion, Matrix4, CubicBezierCurve3 } from 'three'

// Orthographic CSS and wire endpoints share the same local axes.
// Put the interactive panel on the nearer broad face after a half-turn.
export function blockFrame(q: Quaternion) {
  const back = new V(0, 0, 1).applyQuaternion(q).z < 0
  const face = back
    ? q.clone().multiply(new Quaternion().setFromAxisAngle(new V(0, 1, 0), Math.PI))
    : q.clone()
  if (new V(0, 1, 0).applyQuaternion(face).y < 0)
    face.multiply(new Quaternion().setFromAxisAngle(new V(0, 0, 1), Math.PI))
  return face
}
export function blockPose(q: Quaternion, zoom: number) {
  return (
    'scale3d(' +
    [zoom, zoom, zoom] +
    ') matrix3d(' +
    new Matrix4().makeRotationFromQuaternion(q).elements +
    ')'
  )
}
export function buildBlock(card: HTMLElement) {
  if (card.querySelector('.blockFront')) return
  const face = document.createElement('div')
  face.className = 'blockFront'
  face.append(...card.childNodes)
  card.append(face)
  for (const side of ['Back', 'Left', 'Right', 'Top', 'Bottom']) {
    const wall = document.createElement('div')
    wall.className = 'blockWall block' + side
    wall.setAttribute('aria-hidden', 'true')
    wall.textContent = card.dataset.name!
    wall.onclick = () => card.querySelector<HTMLButtonElement>('.nodeHead')!.click()
    card.append(wall)
  }
}
export function cable(
  source: V,
  target: V,
  fromHeight: number,
  toHeight: number,
  slot: number,
  orientation: Quaternion,
  zoom: number,
  lane: number,
) {
  const axis = (x: number, y: number, z: number) =>
    new V(x, y, z).applyQuaternion(orientation).multiplyScalar(zoom)
  const a = source.clone().add(axis(89, 20 - fromHeight / 2, 24))
  const b = target.clone().add(axis(-89, 75 + slot * 24 - toHeight / 2, 24))
  const forward =
    b
      .clone()
      .sub(a)
      .dot(axis(1, 0, 0).normalize()) / zoom
  const reach = Math.min(160, Math.max(40, forward * 0.42))
  const lift = forward < 26 ? -Math.max(fromHeight, toHeight) - 55 - Math.abs(lane) * 20 : lane * 14
  const excursion = forward < 26 ? 95 : 30
  const curve = new CubicBezierCurve3(
    a,
    a.clone().add(axis(reach, lift, excursion)),
    b.clone().add(axis(-reach, lift, excursion)),
    b,
  )
  const mid = curve.getPoint(0.55),
    dir = curve.getTangent(0.55)
  const angle = (Math.atan2(dir.y, dir.x) * 180) / Math.PI
  const pt = (v: V) => v.x.toFixed(2) + ',' + v.y.toFixed(2)
  return {
    a,
    b,
    d: 'M' + pt(a) + ' C' + pt(curve.v1) + ' ' + pt(curve.v2) + ' ' + pt(b),
    arrow: 'translate(' + pt(mid) + ') rotate(' + angle + ')',
    depth: mid.z,
  }
}
