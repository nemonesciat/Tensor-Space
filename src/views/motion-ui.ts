import { runProgram, type NodeResult } from '../schematic/schematic.ts'
import { display, properties } from '../motion/properties.ts'
import {
  csv,
  frames,
  sample,
  steps,
  track,
  transition,
  type Frame,
  type Track,
} from '../motion/track.ts'
const get = (id: string) => document.getElementById(id)!
const input = (id: string) => get(id) as HTMLInputElement
function button(text: string, title: string, click: () => void) {
  const b = document.createElement('button')
  b.textContent = text
  b.title = title
  b.onclick = click
  return b
}
export function motionUI(api: {
  seek: (t: number, record: boolean) => boolean
  change: (tr: Track) => void
  clean: () => boolean
}) {
  const bar = get('motion'),
    inspector = get('properties'),
    toggle = get('motionToggle'),
    play = get('motionPlay'),
    scrub = input('motionScrub'),
    keys = input('motionKeys'),
    notice = get('motionNotice'),
    lanes = get('motionLanes')
  let source = '',
    focus = '',
    time = 0,
    config: Track | undefined,
    active = false
  let pos = 0,
    record = true,
    timer: number | undefined,
    signature = '',
    rows: Frame[] = [],
    events: number[] = [],
    generation = 0
  let current: ReturnType<typeof properties> = {}
  const stop = () => {
    window.clearTimeout(timer)
    timer = undefined
    play.textContent = '▶ Play'
    record = true
  }
  function configure(tr: Track) {
    stop()
    if (!api.clean()) return
    try {
      api.change(track(tr))
    } catch (e) {
      notice.textContent = (e as Error).message
    }
  }
  function defaults(): Track {
    const key = 'Rank' in current ? 'Rank' : 'Norm' in current ? 'Norm' : 'Value'
    return { focus, keys: [-1, 0, 1], pins: [focus + '.' + key] }
  }
  function open(value: boolean) {
    if (!value) {
      generation++
      signature = ''
    }
    active = value
    bar.hidden = !value
    toggle.classList.toggle('on', value)
    toggle.setAttribute('aria-expanded', String(value))
    if (!value) stop()
  }
  toggle.onclick = () => {
    if (active) {
      open(false)
      return
    }
    if (!api.clean()) return
    open(true)
    if (!config) configure(defaults())
    else refresh()
  }
  function pin(key: string) {
    if (!api.clean()) return
    const tr = config ?? { ...defaults(), pins: [] }
    const name = focus + '.' + key
    const pins = tr.pins.includes(name) ? tr.pins.filter((k) => k !== name) : tr.pins.concat(name)
    open(true)
    if (pins.length > 4) {
      refresh()
      notice.textContent = 'Remove a pin first. Four tracks fit on the timeline.'
      return
    }
    configure({ ...tr, pins, focus })
  }
  function seek(i: number) {
    if (!config || !api.clean()) {
      stop()
      return false
    }
    const times = frames(config.keys)
    i = Math.max(0, Math.min(times.length - 1, i))
    const old = pos
    pos = i
    if (!api.seek(times[i], record)) {
      stop()
      pos = old
      scrub.value = String(old)
      notice.textContent =
        'Cannot evaluate t = ' + display(times[i]) + '. See the workbench message.'
      return false
    }
    record = false
    return true
  }
  function jump(i: number) {
    stop()
    seek(i)
    record = true
  }
  function tick() {
    const next = pos + 1
    if (next > +scrub.max && !input('motionLoop').checked) {
      stop()
      return
    }
    if (!seek(next > +scrub.max ? 0 : next)) return
    if (input('motionHold').checked && events.includes(pos)) {
      stop()
      return
    }
    timer = window.setTimeout(tick, 1000 / +input('motionSpeed').value)
  }
  play.onclick = () => {
    if (timer !== undefined) {
      stop()
      return
    }
    if (!config) return
    play.textContent = 'Ⅱ Pause'
    const times = frames(config.keys)
    if (pos === times.length - 1 || time !== times[pos]) {
      if (!seek(0)) return
    }
    timer = window.setTimeout(tick, 1000 / +input('motionSpeed').value)
  }
  get('motionBack').onclick = () => jump(pos - 1)
  get('motionNext').onclick = () => jump(pos + 1)
  get('motionEvent').onclick = () => {
    if (events.length) jump(events.find((i) => i > pos) ?? events[0])
  }
  scrub.onpointerdown = stop
  scrub.oninput = () => {
    if (timer !== undefined) stop()
    seek(+scrub.value)
  }
  scrub.onchange = () => {
    record = true
  }
  const apply = () => {
    if (!config) return
    const list = keys.value.split(',').map((k) => (k.trim() ? Number(k) : NaN))
    configure({ ...config, keys: list, focus })
  }
  keys.onkeydown = (e) => {
    if (e.key === 'Enter') apply()
  }
  get('motionApply').onclick = apply
  get('motionAdd').onclick = () => {
    if (config) configure({ ...config, keys: [...config.keys, time], focus })
  }
  get('motionCsv').onclick = () => {
    if (!config || !rows.length) return
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([csv(rows, config.pins)], { type: 'text/csv' }))
    a.download = 'tensor-sweep.csv'
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 3000)
  }
  get('bench').addEventListener(
    'pointerdown',
    (e) => {
      if (
        e.target !== play &&
        e.target !== scrub &&
        e.target !== get('motionLoop') &&
        e.target !== get('motionSpeed')
      )
        stop()
    },
    true,
  )
  get('benchSource').addEventListener('input', stop)
  get('benchT').addEventListener('keydown', stop)
  get('bench').addEventListener(
    'keydown',
    (e) => {
      if (e.target !== play) stop()
    },
    true,
  )
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stop()
  })
  function updateCursor() {
    scrub.value = String(pos)
    get('motionTime').textContent = 't = ' + display(time)
    lanes.style.setProperty('--cursor', (100 * pos) / Number(scrub.max) + '%')
    for (const [i, el] of [...lanes.children].entries()) {
      const v = rows[pos]?.values[i]
      const b = el.firstElementChild!
      b.textContent =
        config!.pins[i] +
        '   ' +
        (rows[pos]?.t !== time ? 'off frame' : v === undefined ? '—' : display(v))
      b.classList.toggle(
        'changed',
        pos > 0 && transition(config!.pins[i], rows[pos - 1]?.values[i], v),
      )
    }
  }
  function refresh() {
    if (!config || !active) return
    const times = frames(config.keys)
    if (times[pos] !== time)
      pos = times.reduce(
        (best, x, i) => (Math.abs(x - time) < Math.abs(times[best] - time) ? i : best),
        0,
      )
    scrub.max = String(times.length - 1)
    const id = JSON.stringify([source, config.keys, config.pins])
    if (id === signature) {
      updateCursor()
      return
    }
    signature = id
    const token = ++generation
    const tr = config,
      program = source
    keys.value = tr.keys.join(', ')
    get('motionStops').replaceChildren(
      ...tr.keys.map((v, i) =>
        button('◆ ' + display(v), 'Jump to keyframe ' + (i + 1), () => jump(i * steps)),
      ),
    )
    lanes.replaceChildren()
    events = []
    rows = []
    input('motionCsv').disabled = input('motionEvent').disabled = true
    updateCursor()
    input('motionPlay').disabled = true
    notice.textContent = 'Sampling…'
    const pending: Frame[] = []
    function batch() {
      if (token !== generation) return
      const start = performance.now()
      do {
        pending.push(sample(times[pending.length], tr.pins, (t) => runProgram(program, t)))
      } while (pending.length < times.length && performance.now() - start < 10)
      if (pending.length < times.length) {
        window.setTimeout(batch, 0)
        return
      }
      input('motionPlay').disabled = false
      rows = pending
      events = rows.flatMap((r, i) =>
        i && tr.pins.some((name, j) => transition(name, rows[i - 1].values[j], r.values[j]))
          ? [i]
          : [],
      )
      input('motionEvent').disabled = !events.length
      input('motionCsv').disabled = false
      const invalid = rows.filter((r) => r.error).length
      notice.textContent =
        rows.length +
        ' samples · ' +
        events.length +
        ' transitions' +
        (invalid ? ' · ' + invalid + ' undefined' : '') +
        (tr.pins.length ? '' : ' · Pin properties in Inspector')
      for (const [j, name] of tr.pins.entries()) {
        const line = document.createElement('div'),
          plot = document.createElement('canvas')
        plot.width = 1200
        plot.height = 52
        plot.title = 'Click a sample to inspect it. Gold marks a transition.'
        const ctx = plot.getContext('2d')!
        const values = rows.map((r) => r.values[j])
        const labels = [...new Set(values.filter((x) => typeof x === 'string'))]
        const nums = values.map((v) => (typeof v === 'string' ? labels.indexOf(v) : v))
        const valid = nums.filter((v) => v !== undefined) as number[]
        const min = Math.min(...valid),
          max = Math.max(...valid)
        const x = (i: number) => (i * 1200) / (rows.length - 1)
        ctx.strokeStyle = '#365168'
        ctx.lineWidth = 1
        for (let k = 0; k < times.length; k += steps) {
          ctx.beginPath()
          ctx.moveTo(x(k), 0)
          ctx.lineTo(x(k), 52)
          ctx.stroke()
        }
        let prev: number | undefined
        nums.forEach((v, i) => {
          if (v === undefined) {
            prev = undefined
            return
          }
          const y = max > min ? 44 - (36 * (v - min)) / (max - min) : 26
          if (prev !== undefined) {
            ctx.strokeStyle = ['#74e6d2', '#92bfff', '#d4a2ff', '#ffa688'][j]
            ctx.lineWidth = 3
            ctx.beginPath()
            ctx.moveTo(x(i - 1), prev)
            ctx.lineTo(x(i), y)
            ctx.stroke()
          }
          if (i && transition(name, values[i - 1], values[i])) {
            ctx.fillStyle = '#ffcb71'
            ctx.fillRect(x(i) - 4, 0, 8, 52)
          }
          prev = y
        })
        plot.onclick = (e) => jump(Math.round((e.offsetX / plot.clientWidth) * (rows.length - 1)))
        plot.onmousemove = (e) => {
          const i = Math.round((e.offsetX / plot.clientWidth) * (rows.length - 1))
          plot.title =
            't = ' +
            display(times[i]) +
            ' · ' +
            name +
            ' = ' +
            (values[i] === undefined ? 'undefined' : display(values[i]!))
        }
        const rail = document.createElement('div')
        rail.append(plot)
        line.append(
          button(name, 'Remove pin ' + name, () =>
            configure({ ...tr, focus, pins: tr.pins.filter((p) => p !== name) }),
          ),
          rail,
        )
        lanes.append(line)
      }
      updateCursor()
    }
    batch()
  }
  return {
    stop,
    open,
    draw: (src: string, t: number, n: NodeResult, tr: Track | undefined, nested: boolean) => {
      source = src
      focus = n.name
      time = t
      config = tr
      current = properties(n)
      toggle.hidden = nested
      if ((!config || nested) && active) open(false)
      inspector.replaceChildren(
        ...Object.entries(current).map(([k, v]) => {
          const pinned = !!tr?.pins.includes(focus + '.' + k)
          const b = button(
            (pinned ? '◆ ' : '＋ ') + k + '  ' + display(v),
            (pinned ? 'Unpin ' : 'Pin ') + k,
            () => pin(k),
          )
          b.classList.toggle('on', pinned)
          b.disabled = nested || k === 'Eigenvalues'
          if (k === 'Eigenvalues')
            b.title =
              'Numerical spectrum. Eigenvalue order can change, so this readout is not pinned.'
          return b
        }),
      )
      refresh()
    },
  }
}
