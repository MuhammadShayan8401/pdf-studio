import * as mupdf from 'mupdf'
import QRCode from 'qrcode'
import JsBarcode from 'jsbarcode'
import { open, save, parsePages } from './ops.js'

// page count and a small first-page picture
export function info(bytes) {
  const doc = open(bytes), page = doc.loadPage(0), [x0, y0, x1, y1] = page.getBounds(), k = 120 / Math.max(x1 - x0, y1 - y0)
  return { pages: doc.countPages(), thumb: page.toPixmap(mupdf.Matrix.scale(k, k), mupdf.ColorSpace.DeviceRGB, false).asJPEG(75).slice() }
}

// vector squares for a QR code, or bars for Code 128
function shapes(kind, text) {
  if (kind === 'barcode') {
    const out = {}
    try { JsBarcode(out, text, { format: 'CODE128' }) } catch { throw new Error('Barcodes accept English letters, numbers and symbols only.') }
    const bits = out.encodings.map(e => e.data).join('')
    return { w: bits.length, h: bits.length * 0.35, rects: [...bits].flatMap((b, x) => b === '1' ? [[x, 0, 1, bits.length * 0.35]] : []) }
  }
  const { modules } = QRCode.create(text, { errorCorrectionLevel: 'M' }), n = modules.size
  return { w: n, h: n, rects: [...modules.data].flatMap((v, i) => v ? [[i % n, Math.floor(i / n), 1, 1]] : []) }
}

export function codeStamp(bytes, o) {
  if (!o.text?.trim()) throw new Error('Enter the text or link for the code.')
  const doc = open(bytes), { w, h, rects } = shapes(o.kind, o.text), [v, side] = (o.corner || 'bottom-right').split('-')
  const width = Math.max(10, +o.widthMm || 25) * 72 / 25.4, k = width / w
  for (const i of parsePages(o.pages, doc.countPages())) {
    const page = doc.loadPage(i), [x0, y0, x1, y1] = page.getBounds(), obj = page.getObject()
    const x = side === 'left' ? x0 + 24 : side === 'right' ? x1 - 24 - width : (x0 + x1 - width) / 2, y = v === 'top' ? y0 + 24 : y1 - 24 - h * k
    // white quiet zone first, so scanners can read it on any background
    const draw = [`1 g ${x - 4 * k} ${y - 4 * k} ${width + 8 * k} ${h * k + 8 * k} re f 0 g`, ...rects.map(([a, b, c, d]) => `${x + a * k} ${y + b * k} ${c * k} ${d * k} re`), 'f'].join(' ')
    const old = obj.get('Contents'), list = doc.newArray()
    list.push(doc.addStream('q', {}))
    if (old.isArray()) old.forEach(s => list.push(s))
    else if (!old.isNull()) list.push(old)
    list.push(doc.addStream(`Q q ${mupdf.Matrix.invert(page.getTransform()).join(' ')} cm ${draw} Q`, {}))
    obj.put('Contents', list)
  }
  return save(doc)
}
