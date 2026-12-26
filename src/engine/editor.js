// Port of page_model() and apply_edits() from the Streamlit app
import * as mupdf from 'mupdf'
import { open, save } from './ops.js'
const M = mupdf.Matrix
const KINDS = { text: 'text', checkbox: 'check', radiobutton: 'radio', combobox: 'combo', listbox: 'list' }
const round = v => Math.round(v * 100) / 100
const hex = c => '#' + (c.length === 1 ? [c[0], c[0], c[0]] : c.length === 4 ? c.slice(0, 3).map(v => (1 - v) * (1 - c[3])) : c).map(v => Math.round(v * 255).toString(16).padStart(2, '0')).join('')
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255).join(' ')
const onState = w => { let on = 'Yes'; w.getObject().get('AP', 'N').forEach((_, k) => { if (k !== 'Off') on = String(k) }); return on }

export function model(bytes, index) {
  const doc = open(bytes), page = doc.loadPage(index), lines = []
  let chars = []
  page.toStructuredText('preserve-whitespace').walk({
    beginLine() { chars = [] },
    onChar(c, origin, font, size, quad, color) { chars.push({ c, origin, font, size, quad, color }) },
    endLine() {
      const seen = chars.filter(ch => ch.c.trim())
      if (!seen.length) return
      const main = seen[seen.length >> 1], f = main.font, name = f.getName()
      const flags = (f.isItalic() || /italic|oblique/i.test(name) ? 2 : 0) | (f.isSerif() ? 4 : 0) | (f.isMono() ? 8 : 0) | (f.isBold() || /bold/i.test(name) ? 16 : 0)
      const xs = chars.flatMap(ch => [ch.quad[0], ch.quad[2], ch.quad[4], ch.quad[6]]), ys = chars.flatMap(ch => [ch.quad[1], ch.quad[3], ch.quad[5], ch.quad[7]])
      lines.push({ id: lines.length, rect: [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)].map(round), origin: [chars[0].origin[0], main.origin[1]].map(round),
        text: chars.map(ch => ch.c).join('').trimEnd(), size: round(main.size), color: hex(main.color), font: name, flags })
    }
  })
  const fields = page.getWidgets().flatMap(w => {
    const type = KINDS[w.getFieldType()]
    if (!type) return []
    const value = w.getValue()
    const f = { name: w.getName(), type, rect: w.getRect().map(round), readonly: w.isReadOnly(), value, size: 0, multiline: type === 'text' && w.isMultiline() }
    if (type === 'check') f.value = !['', 'Off'].includes(value)
    if (type === 'radio') { f.on = onState(w); f.value = value === 'Off' ? '' : value }
    if (type === 'combo' || type === 'list') f.choices = w.getOptions().map(String)
    return [f]
  })
  const [x0, y0, x1, y1] = page.getBounds()
  const jpg = page.toPixmap(M.scale(2, 2), mupdf.ColorSpace.DeviceRGB, false).asJPEG(88)
  let binary = ''
  for (let i = 0; i < jpg.length; i += 0x8000) binary += String.fromCharCode(...jpg.subarray(i, i + 0x8000))
  return { img: `data:image/jpeg;base64,${btoa(binary)}`, pw: x1 - x0, ph: y1 - y0, zoom: 2, lines, rotation: 0, fields, count: doc.countPages() }
}

const fontFile = e => {
  const flags = e.flags || 0, name = (e.font || '').toLowerCase()
  const family = flags & 8 || /courier|mono/.test(name) ? 'Mono' : flags & 4 || /times/.test(name) ? 'Serif' : 'Sans'
  const bold = flags & 16 || name.includes('bold'), italic = flags & 2 || /italic|oblique/.test(name)
  return `Liberation${family}-${bold && italic ? 'BoldItalic' : bold ? 'Bold' : italic ? 'Italic' : 'Regular'}`
}

function shape(e) {
  const w = e.width || 2, paint = `${rgb(e.color)} RG ${rgb(e.color)} rg ${w} w 1 J 1 j`
  if (e.kind === 'line' || e.kind === 'arrow') {
    const [[ax, ay], [bx, by]] = [e.p0, e.p1]
    let end = e.p1, head = ''
    if (e.kind === 'arrow') {
      const a = Math.atan2(by - ay, bx - ax), size = Math.max(8, w * 4.5)
      const tip = d => [bx - size * Math.cos(a + d), by - size * Math.sin(a + d)]
      end = [bx - size * Math.cos(0.45) * Math.cos(a), by - size * Math.cos(0.45) * Math.sin(a)]
      head = `${tip(-0.45).join(' ')} m ${bx} ${by} l ${tip(0.45).join(' ')} l f`
    }
    return `q ${paint} ${ax} ${ay} m ${end.join(' ')} l S ${head} Q`
  }
  const [x0, y0, x1, y1] = e.rect, x = Math.min(x0, x1), y = Math.min(y0, y1), rx = Math.abs(x1 - x0) / 2, ry = Math.abs(y1 - y0) / 2
  const cx = x + rx, cy = y + ry, kx = rx * 0.5523, ky = ry * 0.5523
  const path = e.kind === 'rect' ? `${x} ${y} ${rx * 2} ${ry * 2} re`
    : `${cx + rx} ${cy} m ${cx + rx} ${cy + ky} ${cx + kx} ${cy + ry} ${cx} ${cy + ry} c ${cx - kx} ${cy + ry} ${cx - rx} ${cy + ky} ${cx - rx} ${cy} c ${cx - rx} ${cy - ky} ${cx - kx} ${cy - ry} ${cx} ${cy - ry} c ${cx + kx} ${cy - ry} ${cx + rx} ${cy - ky} ${cx + rx} ${cy} c h`
  return `q ${paint} ${e.fill ? `/Ed25 gs ${path} f /Ed100 gs ` : ''}${path} S Q`
}

export async function apply(bytes, index, edits) {
  const doc = open(bytes), page = doc.loadPage(index), warnings = new Set()

  // replaced and covered text is really deleted, not just painted over
  const covers = edits.filter(e => e.type === 'replace' || e.type === 'cover')
  for (const e of covers) {
    const [x0, y0, x1, y1] = e.rect
    // shrink across the text, so neighbouring lines survive (sideways text shrinks by width)
    const sideways = y1 - y0 > (x1 - x0) * 2, k = e.type === 'replace' ? 0.3 : 0
    const dx = sideways ? (x1 - x0) * k : 0, dy = sideways ? 0 : (y1 - y0) * k
    page.createAnnotation('Redact').setRect([x0 + dx, y0 + dy, x1 - dx, y1 - dy])
  }
  if (covers.length) page.applyRedactions(false, 0, 0)

  const fonts = new Map()
  const obj = page.getObject()
  let res = obj.getInheritable('Resources')
  if (!res.isDictionary()) res = doc.newDictionary()
  obj.put('Resources', res)
  const add = (kind, name, value) => { if (!res.get(kind).isDictionary()) res.put(kind, doc.newDictionary()); res.get(kind).put(name, value) }
  add('ExtGState', 'Ed25', { ca: 0.25 }); add('ExtGState', 'Ed40', { ca: 0.4 }); add('ExtGState', 'Ed100', { ca: 1 })

  const draw = covers.map(e => `q ${rgb((e.type === 'cover' ? e.color : e.bg) || '#ffffff')} rg ${e.rect[0]} ${e.rect[1]} ${e.rect[2] - e.rect[0]} ${e.rect[3] - e.rect[1]} re f Q`)
  let images = 0
  for (const e of edits) {
    if (e.type === 'replace' || e.type === 'text') {
      const file = fontFile(e)
      if (!fonts.has(file)) {
        const data = await (await fetch(`/fonts/${file}.ttf`)).arrayBuffer()
        const font = new mupdf.Font(file, data)
        add('Font', `Ed${fonts.size}`, doc.addFont(font))
        fonts.set(file, { font, id: `Ed${fonts.size}` })
      }
      const { font, id } = fonts.get(file)
      const [x, y] = e.type === 'replace' ? e.origin : [e.x, e.y + e.size * 0.95]
      e.text.split('\n').forEach((line, i) => {
        const glyphs = [...line.replace(/[\u00a0\u2009\u202f]/g, ' ')].map(c => {
          let g = font.encodeCharacter(c.codePointAt(0))
          if (!g) { g = font.encodeCharacter(63); warnings.add('Some characters aren’t in the font and became “?”.') }
          return g.toString(16).padStart(4, '0')
        }).join('')
        draw.push(`q ${rgb(e.color)} rg BT /${id} ${e.size} Tf 1 0 0 -1 ${x} ${y + i * e.size * 1.2} Tm <${glyphs}> Tj ET Q`)
      })
    } else if (e.type === 'highlight') {
      const [x0, y0, x1, y1] = e.rect
      draw.push(`q /Ed40 gs ${rgb(e.color)} rg ${x0} ${y0} ${x1 - x0} ${y1 - y0} re f Q`)
    } else if (e.type === 'image') {
      const [x0, y0, x1, y1] = e.rect, name = `EdI${images++}`
      add('XObject', name, doc.addImage(new mupdf.Image(Uint8Array.from(atob(e.data.split(',').pop()), c => c.charCodeAt(0)))))
      draw.push(`q ${x1 - x0} 0 0 ${y0 - y1} ${x0} ${y1} cm /${name} Do Q`)
    } else if (e.type === 'pen') {
      const [[x, y], ...rest] = e.pts
      draw.push(`q ${rgb(e.color)} RG ${e.width || 2} w 1 J 1 j ${x} ${y} m ${(rest.length ? rest : [[x, y]]).map(p => `${p[0]} ${p[1]} l`).join(' ')} S Q`)
    } else if (e.type === 'shape') draw.push(shape(e))
  }

  // editor coordinates are what the reader sees (origin top left)
  const old = obj.get('Contents'), list = doc.newArray()
  list.push(doc.addStream('q', {}))
  if (old.isArray()) old.forEach(o => list.push(o))
  else if (!old.isNull()) list.push(old)
  list.push(doc.addStream(`Q q ${M.invert(page.getTransform()).join(' ')} cm ${draw.join(' ')} Q`, {}))
  obj.put('Contents', list)

  for (const e of edits.filter(e => e.type === 'note')) {
    const note = page.createAnnotation('Text')
    note.setRect([e.x, e.y, e.x + 20, e.y + 20]); note.setContents(e.text || ''); note.update()
  }
  for (const e of edits.filter(e => e.type === 'field'))
    for (const w of page.getWidgets().filter(w => w.getName() === e.name)) {
      const type = w.getFieldType()
      if (type === 'checkbox') { if ((w.getValue() !== 'Off') !== e.value) w.toggle() }
      else if (type === 'radiobutton') { if (onState(w) === e.value && w.getValue() !== e.value) w.toggle() }
      else if (type === 'text') w.setTextValue(e.value)
      else w.setChoiceValue(e.value)
      w.update()
    }
  return { data: save(doc), warnings: [...warnings] }
}
