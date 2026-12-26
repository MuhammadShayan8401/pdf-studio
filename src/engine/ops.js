import * as mupdf from 'mupdf'
const M = mupdf.Matrix

export function open(bytes, password) {
  const doc = mupdf.Document.openDocument(bytes, 'application/pdf')
  if (doc.needsPassword() && !(password && doc.authenticatePassword(password)))
    throw new Error(password ? 'Wrong password.' : 'This PDF is locked. Unlock it first.')
  return doc
}
export const save = (doc, opts = 'garbage=compact,compress') => doc.saveToBuffer(opts).asUint8Array().slice()

export function parsePages(spec, n) {
  if (!spec?.trim()) return [...Array(n).keys()]
  return spec.split(',').flatMap(part => {
    const m = part.trim().match(/^(\d+)(?:\s*-\s*(\d+))?$/)
    const a = m && +m[1], b = m && +(m[2] ?? m[1])
    if (!m || a < 1 || b < 1 || a > n || b > n) throw new Error(`"${part}" isn’t a valid page (1–${n}).`)
    return Array.from({ length: Math.abs(b - a) + 1 }, (_, i) => a - 1 + (b >= a ? i : -i))
  })
}

// x, y and angle are as the reader sees the page (origin top left)
function stamp(doc, i, text, size, place) {
  if (!/^[\x20-\x7e]*$/.test(text)) throw new Error('Use English letters, numbers and basic symbols.')
  const page = doc.loadPage(i)
  const font = new mupdf.Font('Helvetica')
  const width = [...text].reduce((w, c) => w + font.advanceGlyph(font.encodeCharacter(c.charCodeAt(0))), 0) * size
  const { x, y, angle = 0, gray = 0, alpha = 1 } = place(page.getBounds(), width)
  const c = Math.cos(angle), s = Math.sin(angle)
  const tm = M.concat(M.concat([c, s, -s, c, 0, 0], [1, 0, 0, -1, x, y]), M.invert(page.getTransform()))
  const obj = page.getObject()
  let res = obj.getInheritable('Resources')
  if (!res.isDictionary()) res = doc.newDictionary()
  obj.put('Resources', res)
  for (const [key, name, value] of [['Font', 'StudioF', doc.addSimpleFont(font)], ['ExtGState', `StudioG${Math.round(alpha * 100)}`, { ca: alpha }]]) {
    if (!res.get(key).isDictionary()) res.put(key, doc.newDictionary())
    res.get(key).put(name, value)
  }
  const hex = [...text].map(ch => ch.charCodeAt(0).toString(16).padStart(2, '0')).join('')
  const draw = `Q q /StudioG${Math.round(alpha * 100)} gs ${gray} g BT /StudioF ${size} Tf ${tm.join(' ')} Tm <${hex}> Tj ET Q`
  const old = obj.get('Contents')
  const list = doc.newArray()
  list.push(doc.addStream('q', {}))
  if (old.isArray()) old.forEach(o => list.push(o))
  else if (!old.isNull()) list.push(old)
  list.push(doc.addStream(draw, {}))
  obj.put('Contents', list)
}

const digits = s => s.replace(/\D/g, '')
const luhn = s => [...digits(s)].reverse().reduce((t, c, i) => t + (i % 2 ? (c * 2 > 9 ? c * 2 - 9 : c * 2) : +c), 0) % 10 === 0
export const PATTERNS = {
  email: [/[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g],
  card: [/\b(?:\d[ -]?){13,19}\b/g, s => digits(s).length >= 13 && luhn(s)],
  cnic: [/\b\d{5}-\d{7}-\d\b/g],
  ssn: [/\b\d{3}-\d{2}-\d{4}\b/g],
  iban: [/\b[A-Z]{2}\d{2}[A-Z0-9]{11,30}\b/g],
  phone: [/(?<!\w)\+?\d[ \d().-]{7,}\d/g, s => digits(s).length >= 9 && digits(s).length <= 15]
}

function withAlpha(colour, mask) {
  const w = colour.getWidth(), h = colour.getHeight(), mw = mask.getWidth(), mh = mask.getHeight()
  if (mw !== w || mh !== h) mask = mask.warp([[0, 0], [mw, 0], [mw, mh], [0, mh]], w, h)
  if (colour.getColorSpace().getNumberOfComponents() !== 3) colour = colour.convertToColorSpace(mupdf.ColorSpace.DeviceRGB)
  const out = new mupdf.Pixmap(mupdf.ColorSpace.DeviceRGB, [0, 0, w, h], true)
  const c = colour.getPixels(), m = mask.getPixels(), o = out.getPixels()
  const cs = colour.getStride(), ms = mask.getStride(), os = out.getStride(), cn = colour.getNumberOfComponents(), mn = mask.getNumberOfComponents()
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const a = m[y * ms + x * mn], at = y * os + x * 4
    for (let k = 0; k < 3; k++) o[at + k] = Math.round(c[y * cs + x * cn + k] * a / 255) // MuPDF expects premultiplied colour
    o[at + 3] = a
  }
  return out
}

export function run(tool, files, o) {
  const [{ name, bytes }] = files
  const stem = name.replace(/\.pdf$/i, '')
  const one = (data, suffix) => [{ name: `${stem}-${suffix}.pdf`, data }]

  if (tool === 'merge') {
    const out = new mupdf.PDFDocument()
    for (const f of files) {
      const src = open(f.bytes)
      for (let i = 0; i < src.countPages(); i++) out.graftPage(-1, src, i)
    }
    return [{ name: 'merged.pdf', data: save(out) }]
  }
  if (tool === 'unlock') return one(save(open(bytes, o.password), 'encrypt=none,garbage=compact'), 'unlocked')

  const doc = open(bytes)
  const n = doc.countPages()
  const pages = () => parsePages(o.pages, n)

  const widgets = () => [...Array(n).keys()].flatMap(i => doc.loadPage(i).getWidgets().map((w, j) => ({ id: `${i}:${j}`, page: i + 1, w })))

  switch (tool) {
    case 'fields':
      return widgets().flatMap(({ id, page, w }) => {
        const type = w.getFieldType()
        if (w.isReadOnly() || !['text', 'checkbox', 'combobox', 'listbox'].includes(type)) return []
        return [{ id, page, type, name: w.getName(), value: w.getValue(), choices: type.endsWith('box') && type !== 'checkbox' ? w.getOptions() : [] }]
      })
    case 'forms': {
      let changed = 0
      for (const { id, w } of widgets()) {
        const v = o.values?.[id]
        if (v === undefined) continue
        const type = w.getFieldType()
        if (type === 'checkbox') { if ((w.getValue() !== 'Off') !== v) w.toggle() }
        else if (type === 'text') w.setTextValue(v)
        else w.setChoiceValue(v)
        w.update(); changed++
      }
      if (!changed) throw new Error('Change at least one field first.')
      return one(save(doc), 'filled')
    }
    case 'redact': {
      const terms = (o.terms ?? '').split('\n').map(t => t.trim()).filter(Boolean)
      doc.bake() // turns comments and form values into page text so they can be searched
      if (o.regex && terms.length) {
        const all = [...Array(n).keys()].map(i => doc.loadPage(i).toStructuredText().asText()).join('\n')
        let found
        try { found = terms.flatMap(t => [...all.matchAll(new RegExp(t, o.matchCase ? 'g' : 'gi'))].map(m => m[0].trim()).filter(Boolean)) }
        catch { throw new Error('One of the regular expressions isn’t valid.') }
        if (!found.length) throw new Error('No matches for those expressions.')
        terms.splice(0, terms.length, ...new Set(found))
      }
      const chosen = Object.keys(PATTERNS).filter(k => o[k])
      if (chosen.length) {
        const all = [...Array(n).keys()].map(i => doc.loadPage(i).toStructuredText().asText()).join('\n')
        for (const k of chosen) for (const m of all.matchAll(PATTERNS[k][0]))
          if (!PATTERNS[k][1] || PATTERNS[k][1](m[0])) terms.push(m[0].trim())
      }
      terms.splice(0, terms.length, ...terms.filter(t => !o.exclude?.includes(t)))
      if (!terms.length) throw new Error(chosen.length ? 'No matches found for those patterns.' : 'Enter text or tick a pattern.')
      const missed = new Set(terms)
      for (let i = 0; i < n; i++) {
        const page = doc.loadPage(i)
        // search returns a limited number of hits, so repeat until none are left
        for (let pass = 0; ; pass++) {
          let hits = 0
          for (const term of terms)
            for (const quads of page.search(term, o.matchCase ? '' : 'ignore-case')) {
              page.createAnnotation('Redact').setQuadPoints(quads)
              missed.delete(term); hits++
            }
          if (!hits) break
          if (pass === 20) throw new Error(`Some text on page ${i + 1} couldn’t be removed, so nothing was saved.`)
          page.applyRedactions(true)
        }
      }
      if (missed.size) throw new Error(`Not found, so nothing was saved: ${[...missed].join(', ')}. Scanned pages need OCR first.`)
      // bookmarks, attachments, metadata and XMP can repeat the removed text
      const trailer = doc.getTrailer(), root = trailer.get('Root')
      for (const key of ['Outlines', 'Names', 'StructTreeRoot', 'PageLabels', ...(o.keepMeta ? [] : ['Metadata'])]) root.delete(key)
      if (!o.keepMeta) trailer.delete('Info')
      return one(save(doc, 'garbage=deduplicate,compress,sanitize'), 'redacted')
    }
    case 'autocrop':
      for (const i of pages()) {
        const page = doc.loadPage(i), [x0, y0] = page.getBounds()
        const pix = page.toPixmap(M.identity, mupdf.ColorSpace.DeviceGray, false)
        const data = pix.getPixels(), w = pix.getWidth(), h = pix.getHeight(), stride = pix.getStride()
        let l = w, t = h, r = 0, b = 0
        for (let y = 0; y < h; y++) for (let x = 0; x < w; x++)
          if (data[y * stride + x] < 245) { l = Math.min(l, x); r = Math.max(r, x + 1); t = Math.min(t, y); b = Math.max(b, y + 1) }
        if (r > l) page.setPageBox('CropBox', [x0 + Math.max(0, l - 8), y0 + Math.max(0, t - 8), x0 + Math.min(w, r + 8), y0 + Math.min(h, b + 8)])
      }
      return one(save(doc), 'autocropped')
    case 'compress': {
      // resolution limit assumes a picture fills the largest page, so it never goes below the chosen DPI
      const longest = Math.max(...[...Array(n).keys()].map(i => { const [a, b, c, d] = doc.loadPage(i).getBounds(); return Math.max(c - a, d - b) }))
      const limit = +o.dpi > 0 ? Math.round(longest / 72 * +o.dpi) : Infinity
      for (let i = 1; i < doc.countObjects(); i++) {
        const ref = doc.newIndirect(i), obj = ref.resolve()
        if (!obj.isDictionary() || !obj.get('Subtype').isName() || obj.get('Subtype').asName() !== 'Image') continue
        // transparency and masks would be lost by re-encoding
        if (['SMask', 'Mask', 'ImageMask', 'Decode'].some(k => !obj.get(k).isNull())) continue
        let pix = doc.loadImage(ref).toPixmap()
        if (pix.getNumberOfComponents() > 3) pix = pix.convertToColorSpace(mupdf.ColorSpace.DeviceRGB)
        if (o.gray && pix.getNumberOfComponents() > 1) pix = pix.convertToColorSpace(mupdf.ColorSpace.DeviceGray)
        const w = pix.getWidth(), h = pix.getHeight(), k = limit / Math.max(w, h)
        if (k < 1) pix = pix.warp([[0, 0], [w, 0], [w, h], [0, h]], Math.round(w * k), Math.round(h * k))
        const jpg = pix.asJPEG(+o.quality)
        if (!o.gray && jpg.length >= ref.readRawStream().getLength()) continue
        ref.writeRawStream(jpg)
        obj.put('Filter', doc.newName('DCTDecode'))
        obj.put('ColorSpace', doc.newName(pix.getNumberOfComponents() === 1 ? 'DeviceGray' : 'DeviceRGB'))
        obj.put('BitsPerComponent', 8)
        obj.put('Width', pix.getWidth())
        obj.put('Height', pix.getHeight())
        obj.delete('DecodeParms')
      }
      const data = save(doc, 'garbage=deduplicate,compress,compress-fonts')
      if (!o.gray && data.length >= bytes.length) throw new Error('This PDF can’t be made smaller with these settings.')
      const kb = v => `${Math.round(v / 1024)} KB`
      return [{ ...one(data, 'compressed')[0], note: `${kb(bytes.length)} → ${kb(data.length)}.` }]
    }
    case 'resize': {
      const [W, H] = { A3: [842, 1191], A4: [595, 842], A5: [420, 595], Letter: [612, 792], Legal: [612, 1008], Tabloid: [792, 1224] }[o.size] ?? [595, 842]
      const m = Math.max(0, +o.border || 0) * 72 / 25.4
      if (2 * m >= W) throw new Error('That margin is too large.')
      const buf = new mupdf.Buffer(), writer = new mupdf.DocumentWriter(buf, 'pdf', 'compress')
      for (let i = 0; i < n; i++) {
        const page = doc.loadPage(i), [x0, y0, x1, y1] = page.getBounds(), w = x1 - x0, h = y1 - y0
        const [pw, ph] = w > h ? [H, W] : [W, H]
        let kx = (pw - 2 * m) / w, ky = (ph - 2 * m) / h
        if (o.fit !== 'stretch') kx = ky = (o.fit === 'fill' ? Math.max : Math.min)(kx, ky)
        const dev = writer.beginPage([0, 0, pw, ph])
        page.run(dev, [kx, 0, 0, ky, (pw - w * kx) / 2 - x0 * kx, (ph - h * ky) / 2 - y0 * ky])
        writer.endPage()
      }
      writer.close()
      return one(buf.asUint8Array().slice(), 'resized')
    }
    case 'organise':
      if (!o.pages?.trim()) throw new Error('Enter the page order, for example 3,1,2.')
      doc.rearrangePages(pages()); return one(save(doc), 'organised')
    case 'delete': {
      if (!o.pages?.trim()) throw new Error('Enter the pages to delete.')
      const gone = new Set(pages())
      const keep = [...Array(n).keys()].filter(i => !gone.has(i))
      if (!keep.length) throw new Error('You can’t delete every page.')
      doc.rearrangePages(keep); return one(save(doc), 'trimmed')
    }
    case 'split':
    {
      const k = Math.max(1, parseInt(o.every) || 1)
      let groups = o.pages?.trim() ? o.pages.split(',').filter(p => p.trim()).map(p => parsePages(p, n)) : null
      groups ??= Array.from({ length: Math.ceil(n / k) }, (_, g) => [...Array(Math.min(k, n - g * k)).keys()].map(i => g * k + i))
      return groups.map(g => {
        const out = new mupdf.PDFDocument()
        for (const i of g) out.graftPage(-1, doc, i)
        const label = g.length > 1 ? `${g[0] + 1}-${g.at(-1) + 1}` : g[0] + 1
        return { name: `${stem}-p${label}.pdf`, data: save(out) }
      })
    }
    case 'rotate':
      for (const i of pages()) {
        const obj = doc.findPage(i), r = obj.getInheritable('Rotate')
        obj.put('Rotate', ((r.isNumber() ? r.asNumber() : 0) + +o.angle) % 360)
      }
      return one(save(doc), 'rotated')
    case 'crop':
      for (const i of pages()) {
        const page = doc.loadPage(i), [x0, y0, x1, y1] = page.getBounds()
        const [l, t, r, b] = [o.left, o.top, o.right, o.bottom].map(v => Math.max(0, +v || 0) * 72 / 25.4)
        if (l + r >= x1 - x0 || t + b >= y1 - y0) throw new Error('Those margins are too large for the page.')
        page.setPageBox('CropBox', [x0 + l, y0 + t, x1 - r, y1 - b])
      }
      return one(save(doc), 'cropped')
    case 'watermark': {
      if (!o.text?.trim()) throw new Error('Enter the watermark text.')
      const size = +o.wmSize || 54, a = (+(o.tilt ?? 45)) * Math.PI / 180, hex = o.color || '#808080'
      const alpha = Math.min(1, Math.max(0.05, +o.opacity || 0.35))
      // text is drawn in grey, using the brightness of the chosen colour
      const gray = [1, 3, 5].reduce((t, i, k) => t + parseInt(hex.slice(i, i + 2), 16) / 255 * [0.3, 0.59, 0.11][k], 0)
      for (const i of pages()) stamp(doc, i, o.text, size, ([x0, y0, x1, y1], w) =>
        ({ x: x0 + (x1 - x0) * (+(o.wmX ?? 0.5)) - w / 2 * Math.cos(a), y: y0 + (y1 - y0) * (+(o.wmY ?? 0.5)) + w / 2 * Math.sin(a), angle: a, gray: +gray.toFixed(2), alpha }))
      return one(save(doc), 'watermarked')
    }
    case 'number': {
      const size = +o.numSize || 11, [v, h] = (o.position || 'bottom-center').split('-'), list = pages(), first = +(o.start ?? 1)
      list.forEach((i, k) => stamp(doc, i, (o.format || '{n} / {total}').replaceAll('{n}', first + k).replaceAll('{total}', first + list.length - 1), size,
        ([x0, y0, x1, y1], w) => ({ x: h === 'left' ? x0 + 36 : h === 'right' ? x1 - 36 - w : (x0 + x1 - w) / 2, y: v === 'top' ? y0 + 24 + size : y1 - 24 })))
      return one(save(doc), 'numbered')
    }
    case 'protect':
    {
      // PDF permission bits: print, copy, modify, comments and forms
      const denied = [['noPrint', 4 | 2048], ['noCopy', 16 | 512], ['noModify', 8 | 1024], ['noAnnotate', 32 | 256]]
        .reduce((bits, [key, v]) => o[key] ? bits | v : bits, 0)
      // limits only hold if the owner password differs from the one used to open
      const open_ = o.password || ''
      if (/[,=]/.test(open_ + (o.owner || ''))) throw new Error('Passwords can’t contain commas or “=”.')
      if (!open_ && !denied) throw new Error('Set an open password or block at least one action.')
      const owner = o.owner || (denied ? crypto.randomUUID().replace(/-/g, '') : open_)
      return one(save(doc, `encrypt=aes-256,user-password=${open_},owner-password=${owner},permissions=${-4 & ~denied}`), 'protected')
    }
    case 'metadata':
      for (const key of ['Title', 'Author', 'Subject', 'Keywords'])
        if (o[key] !== undefined) doc.setMetaData(`info:${key}`, o[key])
      if (o.removeAll) {
        doc.getTrailer().delete('Info'); doc.getTrailer().get('Root').delete('Metadata')
        return one(save(doc, 'garbage=deduplicate,compress'), 'clean')
      }
      return one(save(doc), 'edited')
    case 'jpg':
      return pages().map(i => {
        const k = Math.min(400, Math.max(36, +o.jpgDpi || 150)) / 72
        const pix = doc.loadPage(i).toPixmap(M.scale(k, k), mupdf.ColorSpace.DeviceRGB, false)
        return { name: `${stem}-page-${i + 1}.jpg`, data: pix.asJPEG(Math.min(100, Math.max(40, +o.jpgQuality || 85))).slice() }
      })
    case 'images': {
      const found = []
      const isImage = obj => obj.isDictionary() && obj.get('Subtype').isName() && obj.get('Subtype').asName() === 'Image'
      const all = [...Array(doc.countObjects()).keys()].slice(1).filter(i => isImage(doc.newIndirect(i).resolve()))
      // transparency masks are images too; they belong to their picture
      const masks = new Set(all.map(i => doc.newIndirect(i).resolve().get('SMask')).filter(m => m.isIndirect()).map(m => m.asIndirect()))
      for (const i of all.filter(i => !masks.has(i))) {
        const obj = doc.newIndirect(i).resolve()
        let pix = doc.loadImage(doc.newIndirect(i)).toPixmap()
        if (pix.getNumberOfComponents() > 3) pix = pix.convertToColorSpace(mupdf.ColorSpace.DeviceRGB)
        const w = pix.getWidth(), h = pix.getHeight()
        if (Math.max(w, h) < (+o.min || 0)) continue
        if (!obj.get('SMask').isNull()) pix = withAlpha(pix, doc.loadImage(obj.get('SMask')).toPixmap())
        found.push({ name: `${stem}-image-${found.length + 1}.png`, data: pix.asPNG().slice() })
      }
      if (!found.length) throw new Error('This PDF has no embedded images.')
      return found
    }
    default: throw new Error('Unknown tool.')
  }
}
