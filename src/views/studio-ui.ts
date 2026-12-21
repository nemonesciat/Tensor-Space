import { worldEligible } from './world-ui.ts'
import { labPane, isLabView } from './studio-labs.ts'
import { studioFile } from '../project/archive.ts'
import {
  editors,
  initialDesk,
  preset,
  presets,
  panes,
  groups,
  removeTab,
  dock,
  validateDesk,
  type Group,
  type Tree,
  type Tab,
  type Floating,
  type Editor,
} from '../project/studio.ts'
import type { NodeResult } from '../schematic/schematic.ts'
import { button, menu, tag, content } from './studio-editors.ts'

export function studioUI(
  root: HTMLElement,
  select: (name: string) => void,
  edit: (n: NodeResult) => void,
) {
  const launch = document.getElementById('launchDesk')!,
    desk = tag('div'),
    bar = tag('div', 'sdBar'),
    main = tag('div', 'sdMain'),
    side = tag('div', 'sdSide'),
    stage = tag('div', 'sdStage'),
    scroll = tag('div', 'sdScroll')
  desk.id = 'studioDesk'
  desk.hidden = true
  root.insertBefore(desk, document.getElementById('benchPanels'))
  desk.append(bar, main)
  main.append(side, stage)
  stage.append(scroll)
  let d = initialDesk(),
    nodes: NodeResult[] = [],
    selected = '',
    scope = '',
    max: Group | undefined,
    drag: Group | undefined,
    sort = 'Source',
    query = '',
    prior: typeof d.layout | undefined
  const clean: (() => void)[] = []
  const copy = <T>(x: T): T => JSON.parse(JSON.stringify(x))
  const save = () => {
    prior = copy(d.layout)
  }
  function toggle(open: boolean) {
    d.open = open
    desk.hidden = !open
    root.classList.toggle('studioMode', open)
    launch.classList.toggle('on', open)
    if (open) root.dataset.focus = '0'
    render()
    if (!open) window.dispatchEvent(new Event('resize'))
  }
  root.addEventListener('leave-studio', () => toggle(false))
  root.addEventListener('geometry-studio', () => {
    save()
    max = undefined
    d.layout = preset('Geometry')
    toggle(true)
  })
  launch.onclick = () => toggle(true)
  function followPins() {
    if (scope) return
    for (const layout of [d.layout, ...d.saved.map((s) => s.layout)])
      for (const g of panes(layout))
        for (const t of g.tabs) {
          if (!t.pin || t.pin.includes('/')) continue
          const node = nodes.find((n) =>
            t.objectId ? n.objectId === t.objectId : n.name === t.pin,
          )
          if (node) {
            t.objectId = node.objectId
            t.pin = node.name
          }
        }
  }
  root.addEventListener('object-change', (e) => {
    const info = (e as CustomEvent).detail
    nodes = info.list
    selected = info.selected
    scope = info.path.length ? info.path.join('/') + '/' : ''
    followPins()
    if (d.open) render()
  })
  studioFile.register(
    'studioDesk',
    () => copy(d),
    (raw) => {
      const next = validateDesk(copy(raw))
      return () => {
        d = next
        followPins()
        sorting.value = sort = d.layout.order.length ? 'Custom' : 'Source'
        max = prior = undefined
        toggle(d.open)
      }
    },
    initialDesk,
  )
  const search = tag('input'),
    list = tag('div', 'sdList')
  search.placeholder = 'Find an object…'
  search.setAttribute('aria-label', 'Find an object')
  search.oninput = () => {
    query = search.value
    objects()
  }
  const sorting = menu('Object order', ['Source', 'Name', 'Type', 'Custom'], sort, (v) => {
    sorting.value = sort = v
    objects()
  })
  side.append(search, sorting, list)
  function objects() {
    list.replaceChildren()
    const order = d.layout.order
    const ordered = nodes.slice()
    if (sort === 'Custom')
      ordered.sort(
        (a, b) => (order.indexOf(a.name) + 1 || Infinity) - (order.indexOf(b.name) + 1 || Infinity),
      )
    if (sort === 'Name' || sort === 'Type')
      ordered.sort((a, b) =>
        (sort === 'Name' ? a.name : a.kind).localeCompare(sort === 'Name' ? b.name : b.kind),
      )
    let kind = ''
    for (const [i, n] of ordered.entries()) {
      if (![n.name, n.op, n.kind].join(' ').toLowerCase().includes(query.toLowerCase())) continue
      if (sort === 'Type' && kind !== n.kind) list.append(tag('small', '', (kind = n.kind)))
      const row = tag('div', 'sdObject'),
        b = button(n.name, () => select(n.name))
      if (worldEligible(n)) {
        b.draggable = true
        b.ondragstart = (e) => {
          e.dataTransfer?.setData('application/x-workbench-map', n.name)
        }
        b.setAttribute('aria-description', 'Drag this tensor to Explorer to add it to World.')
      }
      b.append(tag('small', '', n.op))
      b.classList.toggle('on', selected === n.name)
      row.append(b)
      if (n.name === selected)
        for (const delta of [-1, 1]) {
          const move = button(
            delta < 0 ? '↑' : '↓',
            () => {
              ordered.splice(i, 1)
              ordered.splice(i + delta, 0, n)
              d.layout.order = ordered.map((a) => a.name)
              sorting.value = sort = 'Custom'
              objects()
            },
            delta < 0 ? 'Move object up' : 'Move object down',
          )
          move.disabled = !ordered[i + delta]
          row.append(move)
        }
      list.append(row)
    }
  }
  function render() {
    followPins()
    clean.splice(0).forEach((f) => f())
    if (!d.open) return
    const focus = document.activeElement
    const index =
      focus && desk.contains(focus) ? Array.from(desk.querySelectorAll('*')).indexOf(focus) : -1
    const l = d.layout,
      all = panes(l),
      base = groups(l.root),
      room = all.length < 8,
      extra = all.reduce((s, g) => s + g.tabs.length, 0) < 24
    side.hidden = !l.sidebar
    objects()
    const restore = () => {
      if (l !== d.layout) sorting.value = sort = d.layout.order.length ? 'Custom' : 'Source'
      max = undefined
      render()
    }
    const name = tag('input')
    name.placeholder = 'Layout name'
    name.maxLength = 48
    name.setAttribute('aria-label', 'Layout name')
    const layouts = menu(
      'Choose layout',
      ['Layouts…', ...presets, ...d.saved.map((s) => '◆ ' + s.name)],
      'Layouts…',
      (v) => {
        if (v === 'Layouts…') return
        save()
        d.layout = copy(d.saved.find((s) => '◆ ' + s.name === v)?.layout ?? preset(v))
        restore()
      },
    )
    const undo = button(
      'Restore',
      () => {
        if (prior) {
          ;[d.layout, prior] = [prior, l]
          restore()
        }
      },
      'Restore previous arrangement',
    )
    undo.disabled = !prior
    bar.replaceChildren(
      button('← Workbench', () => root.dispatchEvent(new Event('leave-studio'))),
      button('Objects', () => {
        l.sidebar = !l.sidebar
        render()
      }),
      tag(
        'b',
        '',
        all.every((g) => isLabView(g.tabs[g.active].view))
          ? 'Geometry'
          : scope + (selected || 'No selection'),
      ),
      layouts,
      name,
      button('Save layout', () => {
        const title = name.value.trim()
        if (!title) {
          name.focus()
          return
        }
        const old = d.saved.find((s) => s.name === title)
        if (old) old.layout = copy(l)
        else if (d.saved.length < 12) d.saved.push({ name: title, layout: copy(l) })
        else {
          name.setCustomValidity('Remove a saved layout first.')
          name.reportValidity()
          return
        }
        render()
      }),
      undo,
      button('Reset', () => {
        save()
        d.layout = preset('Guided')
        restore()
      }),
    )
    if (d.saved.length)
      bar.append(
        menu(
          'Forget saved layout',
          ['Forget…', ...d.saved.map((s) => '◆ ' + s.name)],
          'Forget…',
          (v) => {
            d.saved = d.saved.filter((s) => '◆ ' + s.name !== v)
            render()
          },
        ),
      )
    if (max) bar.append(button('Show all', restore))
    function swap(a: Group, b: Group) {
      const v = a.tabs[a.active]
      a.tabs[a.active] = b.tabs[b.active]
      b.tabs[b.active] = v
    }
    function pane(g: Group) {
      const box = tag('div', 'sdPane'),
        tabs = tag('div', 'sdTabs'),
        tools = tag('div', 'sdTools'),
        body = tag('div', 'sdBody'),
        t = g.tabs[g.active],
        floating = l.floats.some((f) => f === g)
      tabs.append(tag('small', 'sdNumber', String(all.indexOf(g) + 1)))
      box.append(tabs, tools, body)
      const canRemove = g.tabs.length > 1 || base.length > 1 || floating
      g.tabs.forEach((v, i) => {
        const b = button(
          '⠿ ' + v.view,
          () => {
            g.active = i
            render()
          },
          'Show ' + v.view + ' · drag to another pane',
        )
        b.classList.toggle('on', i === g.active)
        b.draggable = true
        b.ondragstart = (e) => {
          drag = g
          g.active = i
          e.dataTransfer?.setData('text/plain', v.view)
        }
        b.ondragend = () => {
          drag = undefined
          desk.querySelectorAll('[data-drop]').forEach((el) => el.removeAttribute('data-drop'))
        }
        tabs.append(b)
      })
      const full = button(
        max ? '↙' : '⛶',
        () => {
          max = max ? undefined : g
          render()
        },
        max ? 'Restore panes' : 'Maximize pane',
      )
      const target = base.find((other) => other !== g)
      if (target && g.tabs.length === 1) {
        const minimize = button(
          '−',
          () => {
            save()
            if (removeTab(l, g)) target.tabs.push(t)
            restore()
          },
          'Minimize into pane ' + (all.indexOf(target) + 1),
        )
        tabs.append(minimize)
      }
      tabs.append(full)
      const remove = button(
        '×',
        () => {
          save()
          removeTab(l, g)
          restore()
        },
        'Close editor',
      )
      remove.disabled = !canRemove
      tabs.append(remove)
      const n = nodes.find((a) =>
        t.objectId
          ? a.objectId === t.objectId
          : t.pin
            ? scope + a.name === t.pin
            : a.name === selected,
      )
      const choose = menu('Editor', Array.from(editors), t.view, (v) => {
        save()
        t.view = v as Editor
        render()
      })
      const pins = ['Follow selection', ...nodes.map((a) => 'Pin · ' + scope + a.name)]
      const current = t.pin ? (n ? 'Pin · ' : 'Missing · ') + t.pin : pins[0]
      if (!pins.includes(current)) pins.push(current)
      const pin = menu('Linked object', pins, current, (v) => {
        if (v.startsWith('Missing · ')) return
        t.pin = v === pins[0] ? '' : v.slice(6)
        t.objectId = scope ? undefined : nodes.find((a) => a.name === t.pin)?.objectId
        render()
      })
      const commands = ['Arrange…']
      if (extra) commands.push('New tab')
      if (g.active > 0) commands.push('Tab left')
      if (g.active < g.tabs.length - 1) commands.push('Tab right')
      if (room && extra && !floating) commands.push('Split right', 'Split below')
      if (floating) commands.push('Dock')
      else if (room && canRemove) commands.push('Float')
      all.forEach((other, i) => {
        if (other !== g) {
          commands.push('Swap with ' + (i + 1))
          if (canRemove) commands.push('Move to ' + (i + 1))
        }
      })
      tools.append(
        choose,
        pin,
        menu('Arrange pane ' + (all.indexOf(g) + 1), commands, commands[0], (v) => {
          if (v === commands[0]) return
          save()
          if (v === 'Tab left' || v === 'Tab right') {
            g.tabs.splice(g.active, 1)
            g.active += v === 'Tab left' ? -1 : 1
            g.tabs.splice(g.active, 0, t)
          } else if (v === 'New tab')
            dock(
              l,
              g,
              { ...copy(t), view: t.view === 'Components' ? 'Expression' : 'Components' },
              'Tab',
            )
          else if (v.startsWith('Split'))
            dock(l, g, copy(t), v === 'Split right' ? 'Right' : 'Below')
          else if (v === 'Float' || v === 'Dock') {
            if (removeTab(l, g)) dock(l, base[0], t, v === 'Dock' ? 'Tab' : 'Float')
          } else {
            const other = all[Number(v.split(' ').at(-1)) - 1]
            if (v.startsWith('Swap')) swap(g, other)
            else if (removeTab(l, g)) dock(l, other, t, 'Tab')
          }
          restore()
        }),
      )
      box.ondragover = (e) => {
        if (!drag || drag === g) return
        e.preventDefault()
        const r = box.getBoundingClientRect(),
          x = (e.clientX - r.left) / r.width,
          y = (e.clientY - r.top) / r.height
        box.dataset.drop =
          !floating && (room || drag.tabs.length === 1)
            ? x < 0.2
              ? 'Left'
              : x > 0.8
                ? 'Right'
                : y < 0.2
                  ? 'Above'
                  : y > 0.8
                    ? 'Below'
                    : 'Tab'
            : 'Tab'
      }
      box.ondragleave = (e) => {
        if (!box.contains(e.relatedTarget as Node | null)) box.removeAttribute('data-drop')
      }
      box.ondrop = (e) => {
        e.preventDefault()
        if (!drag || drag === g) return
        save()
        const v = drag.tabs[drag.active]
        if (removeTab(l, drag)) dock(l, g, v, box.dataset.drop || 'Tab')
        else swap(g, drag)
        drag = undefined
        restore()
      }
      if (isLabView(t.view)) {
        pin.remove()
        clean.push(labPane(body, t.view, d, nodes, select))
      } else if (!n)
        body.append(
          tag(
            'p',
            '',
            t.pin
              ? 'Pinned object unavailable in this scope. Choose Follow selection to reconnect.'
              : 'Add an object or load a schematic to begin.',
          ),
        )
      else {
        try {
          const dispose = content(
            body,
            n,
            nodes,
            t,
            d,
            select,
            !scope && n.kind === 'map' ? () => edit(n) : undefined,
            render,
          )
          if (dispose) clean.push(dispose)
        } catch (e) {
          body.replaceChildren(tag('p', '', (e as Error).message))
        }
      }
      return box
    }
    function tree(t: Tree): HTMLElement {
      if ('tabs' in t) return pane(t)
      const row = t.axis === 'row',
        wrap = tag('div', 'sdSplit'),
        a = tree(t.a),
        b = tree(t.b),
        grip = tag('div', 'sdGrip')
      wrap.style.flexDirection = t.axis
      wrap.append(a, grip, b)
      for (const dim of ['minWidth', 'minHeight'] as const) {
        const sizes = [a, b].map(
          (el) => parseInt(el.style[dim]) || (dim === 'minWidth' ? 300 : 232),
        )
        wrap.style[dim] =
          ((dim === 'minWidth') === row ? sizes[0] + sizes[1] + 8 : Math.max(...sizes)) + 'px'
      }
      grip.tabIndex = 0
      grip.setAttribute('role', 'separator')
      grip.setAttribute('aria-orientation', row ? 'vertical' : 'horizontal')
      const size = (ratio: number) => {
        t.ratio = Math.max(0.15, Math.min(0.85, ratio))
        a.style.flex = t.ratio + ' 1 0'
        b.style.flex = 1 - t.ratio + ' 1 0'
        grip.setAttribute('aria-valuenow', String(Math.round(t.ratio * 100)))
      }
      size(t.ratio)
      grip.onpointerdown = (e) => {
        save()
        undo.disabled = false
        grip.setPointerCapture(e.pointerId)
      }
      grip.onpointermove = (e) => {
        if (grip.hasPointerCapture(e.pointerId)) {
          const r = wrap.getBoundingClientRect()
          size(row ? (e.clientX - r.left) / r.width : (e.clientY - r.top) / r.height)
        }
      }
      grip.onkeydown = (e) => {
        if (e.key.startsWith('Arrow')) {
          e.preventDefault()
          save()
          undo.disabled = false
          size(t.ratio + (['ArrowUp', 'ArrowLeft'].includes(e.key) ? -0.05 : 0.05))
        }
      }
      return wrap
    }
    scroll.replaceChildren(tree(max || l.root))
    stage.replaceChildren(scroll)
    function float(f: Floating) {
      const panel = tag('div', 'sdFloat'),
        handle = tag('div', 'sdHandle', '⠿   Floating editor   ·   ' + (all.indexOf(f) + 1))
      handle.tabIndex = 0
      handle.title = 'Arrow keys move · Shift and arrows resize'
      handle.onkeydown = (e) => {
        if (!e.key.startsWith('Arrow')) return
        e.preventDefault()
        const x = e.key === 'ArrowRight' ? 16 : e.key === 'ArrowLeft' ? -16 : 0
        const y = e.key === 'ArrowDown' ? 16 : e.key === 'ArrowUp' ? -16 : 0
        if (e.shiftKey) {
          f.w = Math.max(300, panel.offsetWidth + x)
          f.h = Math.max(220, panel.offsetHeight + y)
        } else {
          f.x = Math.max(0, panel.offsetLeft + x)
          f.y = Math.max(0, panel.offsetTop + y)
        }
        place()
      }
      panel.append(handle, pane(f))
      stage.append(panel)
      function place() {
        const w = Math.min(stage.clientWidth, Math.max(300, f.w)),
          h = Math.min(stage.clientHeight, Math.max(220, f.h))
        Object.assign(panel.style, {
          left: Math.min(f.x, stage.clientWidth - w) + 'px',
          top: Math.min(f.y, stage.clientHeight - h) + 'px',
          width: w + 'px',
          height: h + 'px',
        })
      }
      place()
      const watch = new ResizeObserver(place)
      watch.observe(stage)
      clean.push(() => watch.disconnect())
      let dx = 0,
        dy = 0
      handle.onpointerdown = (e) => {
        dx = e.clientX - panel.offsetLeft
        dy = e.clientY - panel.offsetTop
        handle.setPointerCapture(e.pointerId)
      }
      handle.onpointermove = (e) => {
        if (handle.hasPointerCapture(e.pointerId)) {
          f.x = Math.max(0, e.clientX - dx)
          f.y = Math.max(0, e.clientY - dy)
          place()
        }
      }
      panel.onpointerdown = () => {
        for (const p of stage.querySelectorAll<HTMLElement>('.sdFloat')) p.style.zIndex = '1'
        panel.style.zIndex = '2'
      }
      const resized = new ResizeObserver(() => {
        if (
          panel.offsetWidth &&
          panel.offsetHeight &&
          panel.offsetWidth <= stage.clientWidth &&
          panel.offsetHeight <= stage.clientHeight
        ) {
          f.w = panel.offsetWidth
          f.h = panel.offsetHeight
        }
      })
      resized.observe(panel)
      clean.push(() => resized.disconnect())
      panel.onpointerup = () => {
        f.w = panel.offsetWidth
        f.h = panel.offsetHeight
        place()
      }
    }
    if (!max) l.floats.forEach(float)
    if (index >= 0)
      (desk.querySelectorAll('*')[index] as HTMLElement)?.focus?.({ preventScroll: true })
  }
}
