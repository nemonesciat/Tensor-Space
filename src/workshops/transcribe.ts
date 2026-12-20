import { transcribe, transcriptionGuide } from '../schematic/notation.ts'
import { figure } from '../publication/figure.ts'
import { preview } from './publication.ts'
import { el, button, download, type Tool } from './ui.ts'
export const notation: Tool = (box, s) => {
  const photo = document.createElement('input'),
    image = document.createElement('img')
  photo.type = 'file'
  photo.accept = 'image/png,image/jpeg,image/webp'
  image.alt = 'Local diagram reference'
  image.style.cssText = 'max-width:100%;max-height:38vh;object-fit:contain'
  image.hidden = true
  photo.onchange = () => {
    const file = photo.files?.[0]
    if (!file) return
    if (file.size > 15000000 || !['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      photo.value = ''
      image.hidden = true
      return alert('Choose PNG, JPEG or WebP up to 15 MB.')
    }
    const url = URL.createObjectURL(file)
    image.onload = image.onerror = () => URL.revokeObjectURL(url)
    image.src = url
    image.hidden = false
  }
  const area = document.createElement('textarea'),
    result = el('div'),
    actions = el('div'),
    status = el('p'),
    code = el('pre')
  area.rows = 3
  area.style.width = '95%'
  area.spellcheck = false
  area.setAttribute('aria-label', 'Indexed equations')
  area.value = 'C^i_k = A^i_j B^j_k'
  const pair = el('div')
  pair.className = 'duo'
  const left = el('div')
  left.append(photo, image, area, status, actions)
  pair.append(left, result)
  function convert() {
    result.replaceChildren()
    actions.replaceChildren()
    code.textContent = ''
    try {
      const { scene, samples, result: name } = transcribe(area.value)
      status.textContent =
        'Sample components for ' +
        samples.join(', ') +
        '. Replace these in Source after opening. Check the final diagram against the original.'
      code.textContent = scene.source
      preview(result, figure(scene, { node: name }).svg)
      actions.append(
        button('Open in workbench', () => s.open(scene)),
        button('Save project', () => download('transcribed.json', JSON.stringify(scene, null, 2))),
      )
    } catch (e) {
      status.textContent = (e as Error).message
    }
  }
  area.oninput = convert
  const guide = el('details')
  guide.append(el('summary', 'Instructions for a vision agent'), el('p', transcriptionGuide))
  box.append(
    el('h2', 'From notation to diagram'),
    el(
      'p',
      'Add an optional reference photo. It stays here for comparison. Type or paste the transcription below, one equation per line. This tool uses 3D Euclidean components and does not read pixels or infer metrics.',
    ),
    guide,
    pair,
    code,
  )
  convert()
}
