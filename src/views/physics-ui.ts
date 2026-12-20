import { labTransfer } from './lab-kit.ts'
import { physics } from '../library/physics.ts'
import { runProgram } from '../schematic/schematic.ts'
import { toolbox } from './toolboxes.ts'
export function physicsUI(insert: (code: string) => string) {
  const panel = document.createElement('div')
  panel.id = 'physicsPanel'
  panel.hidden = true
  panel.innerHTML =
    '<div class="kit"><input type="search" aria-label="Search physics" placeholder="Search by tensor, field or basis…"><select size="6" aria-label="Physics examples"></select><strong></strong><small></small><div></div><output></output><pre></pre><details><summary>Source</summary><pre></pre></details><button>＋ Insert into project</button><span role="status"></span></div>'
  document.getElementById('bench')!.append(panel)
  const search = panel.querySelector('input')!,
    list = panel.querySelector('select')!,
    add = panel.querySelector('button')!,
    status = panel.querySelector('span')!
  toolbox(panel, 'Physics', document.getElementById('physicsOpen')!, 440, 725, true)
  labTransfer(panel, panel.querySelector('.kit')!, 'Selected physics example', () => add.click())
  let t = 0
  function draw() {
    const item = physics[+list.value],
      ok = list.selectedIndex >= 0
    add.disabled = !ok
    panel.querySelector('strong')!.textContent = ok ? item.name : 'No matches'
    panel.querySelector('strong + small')!.textContent = ok ? item.basis : ''
    panel.querySelector('.kit>div')!.textContent = ok ? item.note : ''
    panel.querySelector('details')!.hidden = !ok
    panel.querySelector('details pre')!.textContent = ok ? item.source : ''
    panel.querySelector('output')!.textContent = ok ? 'Project t = ' + Number(t.toPrecision(5)) : ''
    panel.querySelector('pre')!.textContent = ok
      ? runProgram(item.source, t)
          .map((n) => {
            const size = n.axes?.sizes.at(-1) ?? 3
            const grid = Array.from({ length: size }, (_, i) =>
              n.value
                .slice(i * size, (i + 1) * size)
                .map((x) => String(+x.toFixed(3)).padStart(7))
                .join(''),
            ).join('\n')
            return (
              n.name +
              '  ·  ' +
              (n.axes?.sizes.join('×') || n.kind) +
              '\n' +
              (n.axes?.sizes.length === 4
                ? 'First slice (1,1,:,: )\n' + grid
                : n.kind === 'vector'
                  ? n.value.join('   ')
                  : grid)
            )
          })
          .join('\n\n')
      : ''
  }
  search.oninput = () => {
    list.replaceChildren()
    physics.forEach((p, i) => {
      if (
        [p.area, p.name, p.basis, p.note]
          .join(' ')
          .toLowerCase()
          .includes(search.value.trim().toLowerCase())
      )
        list.add(new Option(p.area + ' · ' + p.name, String(i)))
    })
    list.selectedIndex = 0
    status.textContent = ''
    draw()
  }
  list.onchange = () => {
    status.textContent = ''
    draw()
  }
  add.onclick = () => {
    status.textContent = insert(physics[+list.value].source)
  }
  search.dispatchEvent(new Event('input'))
  return (value: number) => {
    if (t !== value) {
      t = value
      draw()
    }
  }
}
