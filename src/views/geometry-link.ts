import { studioFile } from '../project/archive.ts'
import { geometryRegistry, type Editor } from '../project/geometry.ts'
import { showWindow, tileWindows } from './toolboxes.ts'
export const registry = geometryRegistry()
studioFile.register('diskRegistry', registry.snapshot, registry.prepare, registry.fallback)
export const linkBar = `<div class="controls" style="background:#12293a;border-radius:7px;padding:6px;margin-bottom:8px">
<strong data-link-state></strong>
<button data-link></button><button data-pin>Pin</button><button data-detach>Detach</button>
<button data-tile>Tile labs</button><button data-redo>Redo</button>
<small data-link-note role="status">Share disk centers and radius. Each lab keeps its own tensors.</small>
</div>`
export function bindGeometry(
  id: Editor,
  panel: HTMLElement,
  render: (source: string, restore: boolean) => void,
  ready: () => boolean,
) {
  const button = (key: string) => panel.querySelector<HTMLButtonElement>('[data-' + key + ']')!
  const note = button('link-note')
  const atlas = id === 'atlas'
  function safe(action: () => void) {
    try {
      note.textContent = ''
      action()
    } catch (e) {
      note.textContent = String(e)
    }
  }
  function update() {
    const s = registry.current,
      linked = s.mode === 'linked'
    button('link-state').textContent =
      (linked ? 'Linked' : s.mode === 'pinned' ? 'Pinned' : 'Detached') +
      ' · Atlas r' +
      s.atlasDisk +
      ' / Gluing r' +
      s.gluingDisk
    button('link-state').style.color = linked ? '#62e8d4' : '#ffc782'
    button('link').textContent = (linked ? 'Open ' : 'Link ') + (atlas ? 'Gluing' : 'Atlas')
    button('link').title =
      'Use Atlas disk geometry in Gluing. Keep both programs and their own tensor data.'
    button('pin').disabled = !linked
    button('pin').title = 'Keep Gluing at this revision while Atlas changes.'
    button('detach').disabled = s.mode === 'detached'
    button('redo').disabled = !registry.redoable
    button('undo').disabled = !registry.undoable
    button('undo').title = 'Undo the last Atlas or Gluing edit'
    if (!atlas) button('radius').disabled = s.mode === 'pinned'
  }
  button('tile').onclick = () => tileWindows('geodesicAtlasLab', 'gluingLab')
  button('link').onclick = () =>
    safe(() => {
      if (!ready()) return
      if (registry.current.mode !== 'linked') registry.connect('linked')
      if (innerWidth >= 1080) tileWindows('geodesicAtlasLab', 'gluingLab')
      else showWindow(atlas ? 'gluingLab' : 'geodesicAtlasLab')
    })
  for (const [key, action] of [
    ['pin', () => registry.connect('pinned')],
    ['detach', () => registry.connect('detached')],
    ['undo', registry.undo],
    ['redo', registry.redo],
  ] as const)
    button(key).onclick = () =>
      safe(() => {
        if (ready()) action()
      })
  for (const el of panel.querySelectorAll('canvas,input[type=range]')) {
    el.addEventListener('pointerdown', () => registry.gesture(id, true))
    for (const event of ['pointerup', 'pointercancel', 'lostpointercapture'])
      el.addEventListener(event, () => registry.gesture(id, false))
  }
  registry.subscribe((s, prev, restore) => {
    if (restore || s[id] !== prev[id]) render(s[id], restore)
    update()
  })
  render(registry.current[id], true)
  update()
}
