import { studioElement } from './lab-window.ts'
import { lessons, type Lesson } from '../library/lessons.ts'
const $ = (id: string) => studioElement(id)
const starters = ['jacobi', 'walk', 'inside']
function art(id: string) {
  let shapes = ''
  if (id === 'jacobi') {
    shapes =
      '<path d="M38 19C64 19 48 36 73 36M38 54C64 54 48 36 73 36M97 36H127"/><rect x="13" y="9" width="25" height="20" rx="4"/><rect x="13" y="44" width="25" height="20" rx="4"/><rect x="73" y="25" width="24" height="22" rx="4" fill="#74edd133"/>'
  } else if (id === 'walk') {
    shapes =
      '<circle cx="68" cy="36" r="32"/><ellipse cx="68" cy="36" rx="19" ry="32"/><ellipse cx="68" cy="36" rx="32" ry="13"/><path d="M68 4Q45 12 49 44Q66 55 87 44Q89 12 68 4" fill="#65efcc33" stroke-width="2.4"/>'
  } else if (id === 'five') {
    for (let i = 0; i < 9; i++)
      shapes +=
        '<ellipse cx="68" cy="37" rx="46" ry="19" transform="rotate(' + (i * 6 - 26) + ' 68 37)"/>'
  } else if (id === 'inside') {
    for (let i = 0; i < 8; i++) {
      const r = 6 + i * i * 0.8
      shapes +=
        '<rect x="' +
        (70 - r) +
        '" y="' +
        (37 - r * 0.64) +
        '" width="' +
        2 * r +
        '" height="' +
        1.28 * r +
        '" transform="rotate(' +
        (i * 6 - 20) +
        ' 70 37)"/>'
    }
  } else if (id === 'mobius') {
    for (let i = 0; i < 10; i++) {
      const v = (i - 4.5) / 5
      const points = Array.from({ length: 101 }, (_, j) => {
        const u = (2 * Math.PI * j) / 100,
          r = 40 + 12 * v * Math.cos(u / 2)
        return [70 + r * Math.cos(u), 36 + 0.46 * r * Math.sin(u) + 12 * v * Math.sin(u / 2)].join(
          ',',
        )
      })
      shapes += '<polyline points="' + points.join(' ') + '"/>'
    }
  } else if (id === 'w') {
    shapes =
      '<path d="M12 10C12 44 70 8 70 40 M128 10C128 44 70 8 70 40V69"/><circle cx="70" cy="36" r="15" fill="#1c2244"/><text x="70" y="41" text-anchor="middle" fill="currentColor" stroke="none" font-size="16">W</text>'
  } else {
    shapes = '<path d="M35 17Q80 17 105 57M105 17Q60 17 35 57"/>'
    for (let i = 0; i < 3; i++)
      for (let j = 0; j < 3; j++)
        shapes +=
          '<rect x="' +
          (26 + i * 35) +
          '" y="' +
          (9 + j * 20) +
          '" width="18" height="15" rx="3" fill="' +
          (i + j === 2 && i !== j ? 'currentColor' : 'none') +
          '"/>'
  }
  return (
    '<svg viewBox="0 0 140 74" fill="none" stroke="currentColor" stroke-width="1.35" aria-hidden="true">' +
    shapes +
    '</svg>'
  )
}
export function library(launch: (l: Lesson) => void, webgl: boolean) {
  const dialog = $('library') as HTMLDialogElement,
    search = $('searchLessons') as HTMLInputElement,
    strip = $('lessonStrip')
  let group = 'All',
    current: Lesson | undefined,
    explaining = false
  const label = () => {
    if (!current) return
    $('lessonHash').textContent = '#' + current.id
    $('lessonName').textContent = current.name
    $('challenge').textContent = explaining ? current.why : current.tryIt
    $('reveal').textContent = explaining ? 'Try it' : 'Explain'
  }
  function hide() {
    strip.hidden = true
    current = undefined
  }
  function open(l: Lesson) {
    if (['model', 'network'].includes(l.kind || '') && !webgl) return
    if (dialog.open) dialog.close()
    launch(l)
    current = l
    explaining = false
    strip.hidden = false
    label()
    $('lessonList').scrollTop = 0
  }
  function links(items: Lesson[], starter: boolean) {
    return items
      .map(
        (l, i) =>
          '<button ' +
          (starter ? '' : 'id="launch-' + l.id + '" ') +
          'data-lesson="' +
          l.id +
          '" ' +
          (!webgl && ['model', 'network'].includes(l.kind || '') ? 'disabled' : '') +
          '>' +
          (starter ? art(l.id) : '') +
          '<small>' +
          (starter
            ? ['Create · Workbench', 'Walk · Geometry', 'Step inside · Model'][i]
            : l.group) +
          '</small><b>' +
          l.name +
          '</b><span>' +
          (!webgl && ['model', 'network'].includes(l.kind || '')
            ? 'This view needs WebGL 2.'
            : l.question) +
          '</span></button>',
      )
      .join('')
  }
  $('startHere').innerHTML = links(
    starters.map((id) => lessons.find((l) => l.id === id)!),
    true,
  )
  $('libcount').textContent = 'Tensor Space  /  ' + lessons.length + ' guided examples'
  $('lessonList').innerHTML = links(lessons, false)
  const buttons = Array.from($('lessonList').querySelectorAll('button'))
  function filter() {
    const q = search.value.trim().toLowerCase()
    let n = 0
    buttons.forEach((b, i) => {
      const l = lessons[i]
      b.hidden =
        (group !== 'All' && l.group !== group) ||
        ![l.id, l.name, l.question, l.why, l.group].join(' ').toLowerCase().includes(q)
      if (!b.hidden) n++
    })
    $('matches').textContent = n ? n + ' examples' : 'No matches. Try a shorter term or choose All.'
    $('startHere').hidden = !!q || group !== 'All'
    $('lessonList').scrollTop = 0
  }
  for (const title of ['All', ...new Set(lessons.map((l) => l.group))]) {
    const b = document.createElement('button')
    b.textContent = title
    b.classList.toggle('on', group === title)
    b.onclick = () => {
      group = title
      for (const item of $('topicFilters').children) item.classList.toggle('on', item === b)
      filter()
    }
    $('topicFilters').append(b)
  }
  dialog
    .querySelectorAll<HTMLButtonElement>('[data-lesson]')
    .forEach((b) => (b.onclick = () => open(lessons.find((l) => l.id === b.dataset.lesson)!)))
  search.oninput = filter
  search.onkeydown = (e) => {
    if (e.key === 'Enter') buttons.find((b) => !b.hidden && !b.disabled)?.click()
  }
  $('reveal').onclick = () => {
    explaining = !explaining
    label()
  }
  $('again').onclick = () => {
    if (current) open(current)
  }
  $('nextLesson').onclick = () => {
    if (!current) return
    const items = lessons.filter((l) => l.group === current!.group)
    open(items[(items.indexOf(current) + 1) % items.length])
  }
  $('hideLesson').onclick = hide
  $('browse').onclick = () => {
    search.value = ''
    ;($('topicFilters').firstElementChild as HTMLElement).click()
    $('leaveLibrary').textContent = 'Back to workspace'
    dialog.showModal()
    search.focus()
  }
  $('leaveLibrary').onclick = () => dialog.close()
  for (const id of [
    'benchTab',
    'modelTab',
    'network',
    'spaces',
    'branchTab',
    'curvature',
    'proofTab',
    'load',
    'undo',
    'bilinearMode',
    'leanMode',
    'restartProof',
    'importProof',
  ])
    $(id).addEventListener('click', hide)
  for (const id of [
    'examples',
    'presets',
    'curvesample',
    'geometryMode',
    'module3',
    'json3',
    'points3',
  ])
    $(id).addEventListener('change', hide)
  filter()
  function start() {
    const l = lessons.find((l) => '#' + l.id === location.hash)
    if (l && (webgl || !['network', 'model'].includes(l.kind || ''))) open(l)
    else if (!dialog.open) dialog.showModal()
  }
  window.addEventListener('hashchange', start)
  const direct = location.pathname.endsWith('/geometry-observer-114.html')
    ? 'openGeometric'
    : location.pathname.endsWith('/instrument-113.html')
      ? 'openInstrument'
      : location.pathname.endsWith('/observe-112.html')
        ? 'openObserver'
        : location.pathname.endsWith('/linked-111.html')
          ? 'openLinked'
          : location.pathname.endsWith('/displays-110.html')
            ? 'displayManager'
            : location.pathname.endsWith('/descent-109.html')
              ? 'openDescent'
              : location.pathname.endsWith('/covers-108.html')
                ? 'openCover'
                : location.pathname.endsWith('/sections-107.html')
                  ? 'openC3'
                  : location.pathname.endsWith('/arithmetic-106.html')
                    ? 'openC2'
                    : location.pathname.endsWith('/cohomology-105.html')
                      ? 'openC1'
                      : location.pathname.endsWith('/qed-104.html')
                        ? 'openQED'
                        : location.pathname.endsWith('/proof-103.html')
                          ? 'openDiagramProof'
                          : null
  if (direct && !location.hash) {
    $('benchTab').click()
    $(direct).click()
  } else start()
}
