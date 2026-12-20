import type { Diagram, Comparison } from '../geometry/diagram-environment.ts'
import { itinerary, place, blank, type Placement } from '../geometry/network-atlas.ts'
import { names, type Atlas } from '../geometry/atlas.ts'
import { edges } from '../tensorscript/fields/atlas.ts'
import type { UV } from '../tensorscript/fields/paths.ts'

export const panel = `<div data-atools hidden>
<div class="controls"><strong>Atlas editor</strong><button data-empty>New square</button><button data-more>+ Patch</button>
<select data-first aria-label="Free exit edge"></select><span>↔</span><select data-second aria-label="Free entry edge"></select><label><input type="checkbox" data-reverse> Reverse</label><button data-glue>Stitch</button><select data-pair aria-label="Existing joins"></select><button data-togglejoin>Flip join</button><button data-cut>Unstitch</button></div>
<div class="controls"><label>Tool <select data-tool><option>Move nodes</option><option>Paint metric</option><option>Erase stamp</option></select></label><label>Strength <input type="range" min="-.6" max=".6" step=".05" value=".45" data-power><output data-powerout></output></label><label>Radius <input type="range" min=".2" max="1" step=".05" value=".5" data-radius><output data-radiusout></output></label><button data-clearone>Flatten selected patch</button><button data-wash>Flatten all</button><button data-arrange>Spread nodes</button></div>
<div class="controls"><label>Node <select data-anode></select></label><label>Patch <select data-tile></select></label><label>Wire <select data-awire></select></label><label>Exits <input data-exits size="17" placeholder="AE@0.3 BN@0"></label><button data-runpath>Apply route</button><button data-auto>Auto</button></div>
<small data-pathinfo></small><small>Drag a node onto another connected patch or paint by clicking My atlas. Each sign controls the edge parameter. Specify exits in order, e.g. AE@0.3 BN@0. Avoid corners. Moving a node between patches resets its incident routes. Save project keeps both panels.</small></div>`

export function atlasControls(
  el: (id: string) => HTMLInputElement,
  menu: (id: string) => HTMLSelectElement,
  read: () => Diagram,
  apply: (s: Diagram) => void,
  attempt: (fn: () => void) => void,
  studio: () => Atlas,
  setWire: (key: string) => void,
) {
  const edit = (fn: (p: Placement) => void) =>
    attempt(() => {
      const s = structuredClone(read())
      fn(s.map!)
      apply(s)
    })
  function load(empty: boolean) {
    const s = read()
    apply({ ...s, map: empty ? blank(s) : place(s, studio()), left: 8, right: 7 })
  }
  el('loadatlas').onclick = () => attempt(() => load(false))
  el('empty').onclick = () => attempt(() => load(true))
  el('more').onclick = () => edit((p) => p.atlas.tiles.push([]))
  el('glue').onclick = () =>
    edit((p) =>
      p.atlas.joins.push({
        a: menu('first').value,
        b: menu('second').value,
        sign: el('reverse').checked ? -1 : 1,
      }),
    )
  el('togglejoin').onclick = () =>
    edit((p) => {
      const j = p.atlas.joins[menu('pair').selectedIndex]
      j.sign *= -1
    })
  el('clearone').onclick = () =>
    edit((p) => {
      const i = p.tiles[read().focus]
      p.atlas.tiles[i] = []
      if (p.atlas.shapes) delete p.atlas.shapes[names[i]]
    })
  el('cut').onclick = () =>
    edit((p) => {
      const [removed] = p.atlas.joins.splice(menu('pair').selectedIndex, 1)
      for (const [k, path] of Object.entries(p.paths))
        if (path.split(/\s+/).some((x) => [removed.a, removed.b].includes(x.slice(0, 2))))
          delete p.paths[k]
      p.atlas.route = [{ tile: 0, via: [0, 0], exit: '', t: 0 }]
    })
  el('wash').onclick = () =>
    edit((p) => {
      p.atlas.tiles = p.atlas.tiles.map(() => [])
      p.atlas.shapes = {}
    })
  el('arrange').onclick = () => edit((p) => Object.assign(p, place(read(), p.atlas)))
  menu('anode').onchange = () => apply({ ...read(), focus: menu('anode').selectedIndex })
  menu('awire').onchange = () => setWire(menu('awire').value)
  menu('tile').onchange = () => edit((p) => relocate(p, read().focus, menu('tile').selectedIndex))
  el('runpath').onclick = () =>
    edit((p) => {
      p.paths[menu('awire').value] = el('exits').value.trim().toUpperCase()
    })
  el('auto').onclick = () =>
    edit((p) => {
      delete p.paths[menu('awire').value]
    })
  for (const key of ['power', 'radius']) {
    const show = () => {
      el(key + 'out').textContent = el(key).value
    }
    el(key).oninput = show
    show()
  }
  function brush(tile: number, uv: UV) {
    if (!menu('tool').selectedIndex) return false
    edit((p) => {
      const marks = p.atlas.tiles[tile]
      if (p.atlas.shapes?.[names[tile]])
        throw Error(
          'This patch uses a sculpted surface. Select a node on the patch and choose Flatten selected patch before painting.',
        )
      if (menu('tool').selectedIndex === 1)
        marks.push([...uv, +el('radius').value, +el('power').value])
      else if (marks.length) {
        const ds = marks.map(([x, y]) => Math.hypot(uv[0] - x, uv[1] - y))
        marks.splice(ds.indexOf(Math.min(...ds)), 1)
      }
    })
    return true
  }
  function refresh(c: Comparison, wire: string) {
    const s = read(),
      p = s.map
    el('atools').hidden = !p || Math.max(s.left, s.right) < 7
    if (!p) return
    const a = p.atlas,
      tiles = Array.from(names.slice(0, a.tiles.length))
    const free = tiles
      .flatMap((k) => edges.map((x) => k + x))
      .filter((k) => !a.joins.some((j) => j.a === k || j.b === k))
    function options(k: string, rows: string[], i = 0) {
      menu(k).replaceChildren(...rows.map((x) => new Option(x, x)))
      menu(k).selectedIndex = i
    }
    options('first', free)
    options(
      'second',
      free,
      Math.max(
        1,
        free.findIndex((x) => x[0] !== free[0]?.[0] && x[1] === 'W'),
      ),
    )
    const previous = menu('pair').selectedIndex
    options(
      'pair',
      a.joins.map((j, i) => i + 1 + ' · ' + j.a + ' ↔ ' + j.b + (j.sign < 0 ? ' −' : ' +')),
    )
    if (previous >= 0 && previous < a.joins.length) menu('pair').selectedIndex = previous
    el('glue').disabled = free.length < 2
    el('togglejoin').disabled = !a.joins.length
    el('cut').disabled = !a.joins.length
    el('more').disabled = tiles.length >= 6
    options('tile', tiles, p.tiles[s.focus])
    options(
      'anode',
      c.nodes.map((n) => n.name),
      s.focus,
    )
    menu('awire').replaceChildren(
      ...Array.from(menu('wire').options, (o) => new Option(o.text, o.value)),
    )
    menu('awire').value = wire
    const edge = c.links.find((e) => e.id === wire)
    const hops = edge ? itinerary(p, edge) : []
    el('exits').value = p.paths[wire] || hops.map((h) => h.key + '@' + h.t).join(' ')
    el('runpath').disabled = el('auto').disabled = !edge
    el('pathinfo').textContent = edge
      ? (p.paths[wire] ? 'Manual' : 'Auto') +
        ' · ' +
        names[p.tiles[edge.from]] +
        hops.map((j) => ' → ' + j.key + ' ↔ ' + j.target + ' → ' + names[j.to]).join('') +
        ' · ' +
        hops.length +
        ' crossings'
      : 'Select a diagram with wires.'
  }
  return { brush, refresh }
}
export function relocate(p: Placement, node: number, tile: number) {
  if (p.tiles[node] === tile) return
  p.tiles[node] = tile
  for (const k of Object.keys(p.paths))
    if (k.split('-').map(Number).includes(node)) delete p.paths[k]
}
