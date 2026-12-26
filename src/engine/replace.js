import * as mupdf from 'mupdf'
import { open, save, parsePages } from './ops.js'
const M = mupdf.Matrix

// Pick the built-in PDF font closest to the original
function fontName(f) {
  const n = f.getName()
  const mono = f.isMono() || /courier|mono|consol/i.test(n), serif = !mono && f.isSerif()
  const bold = f.isBold() || /bold|black/i.test(n), italic = f.isItalic() || /italic|oblique/i.test(n)
  const family = mono ? 'Courier' : serif ? 'Times' : 'Helvetica'
  const style = (bold ? 'Bold' : '') + (italic ? (serif ? 'Italic' : 'Oblique') : '')
  return style ? `${family}-${style}` : serif ? 'Times-Roman' : family
}
const rgb = c => c.length === 1 ? [c[0], c[0], c[0]] : c.length === 4 ? c.slice(0, 3).map(v => (1 - v) * (1 - c[3])) : c

export function replace(bytes, { find, replacement = '', pages, matchCase }) {
  if (!find) throw new Error('Enter the text to find.')
  if (!/^[\x20-\x7e]*$/.test(replacement)) throw new Error('The new text must use English letters, numbers and basic symbols.')
  const doc = open(bytes), fold = s => matchCase ? s : s.toLowerCase(), needle = fold(find)
  let total = 0, rotated = 0
  for (const index of parsePages(pages, doc.countPages())) {
    const page = doc.loadPage(index)
    const lines = []
    page.toStructuredText('preserve-whitespace').walk({
      beginLine(bbox, wmode, dir) { lines.push({ dir, chars: [] }) },
      onChar(c, origin, font, size, quad, color) { lines.at(-1).chars.push({ c, origin, font, size, quad, color }) }
    })
    const hits = []
    for (const { dir, chars } of lines) {
      const text = chars.map(ch => ch.c.length === 1 ? fold(ch.c) : '\ufffd').join('')
      for (let at = text.indexOf(needle); at >= 0; at = text.indexOf(needle, at + needle.length)) {
        if (dir[0] < 0.99) { rotated++; continue }
        const part = chars.slice(at, at + needle.length), first = part[0], last = part.at(-1)
        const top = first.quad[1], bottom = first.quad[5], h = bottom - top
        hits.push({ ...first, width: last.quad[2] - first.quad[0],
          // a thin strip through the middle, so neighbouring lines and letters survive
          rect: [first.quad[0] + 0.5, top + h * 0.35, last.quad[2] - 0.5, bottom - h * 0.35] })
      }
    }
    if (!hits.length) continue
    for (const h of hits) page.createAnnotation('Redact').setRect(h.rect)
    page.applyRedactions(false, 0, 0) // no black box; keep images and drawings
    total += hits.length
    if (!replacement) continue

    const obj = page.getObject(), inv = M.invert(page.getTransform())
    let res = obj.getInheritable('Resources')
    if (!res.isDictionary()) res = doc.newDictionary()
    obj.put('Resources', res)
    if (!res.get('Font').isDictionary()) res.put('Font', doc.newDictionary())
    const hex = [...replacement].map(c => c.charCodeAt(0).toString(16)).join('')
    const draw = hits.map((hit, n) => {
      const name = fontName(hit.font), font = new mupdf.Font(name)
      res.get('Font').put(`Rp${n}`, doc.addSimpleFont(font))
      const natural = [...replacement].reduce((w, c) => w + font.advanceGlyph(font.encodeCharacter(c.charCodeAt(0))), 0) * hit.size
      const size = hit.size * Math.max(0.6, Math.min(1, hit.width / natural))
      const tm = M.concat([1, 0, 0, -1, hit.origin[0], hit.origin[1]], inv)
      return `q ${rgb(hit.color).join(' ')} rg BT /Rp${n} ${size} Tf ${tm.join(' ')} Tm <${hex}> Tj ET Q`
    })
    const old = obj.get('Contents'), list = doc.newArray()
    list.push(doc.addStream('q', {}))
    if (old.isArray()) old.forEach(o => list.push(o))
    else if (!old.isNull()) list.push(old)
    list.push(doc.addStream(`Q ${draw.join(' ')}`, {}))
    obj.put('Contents', list)
  }
  if (!total) throw new Error(rotated ? 'Only rotated text matched, which can’t be replaced yet.' : 'Text not found. Each match must be on one line.')
  return { data: save(doc, 'garbage=deduplicate,compress'), total, rotated }
}

export function insertBlank(bytes, after) {
  const doc = open(bytes), n = doc.countPages(), at = Number(after)
  if (!String(after ?? '').trim() || !Number.isInteger(at) || at < 0 || at > n) throw new Error(`Enter a page number from 0 to ${n}.`)
  const [x0, y0, x1, y1] = doc.loadPage(Math.max(0, at - 1)).getBounds()
  doc.insertPage(at, doc.addPage([0, 0, x1 - x0, y1 - y0], 0, {}, ''))
  return save(doc)
}
