import * as mupdf from 'mupdf'
import { open, save, run } from './ops.js'
import { codeStamp } from './extras.js'

// apply the tool to a copy of one page and draw it, so the preview matches the result
export function live(bytes, { tool, page = 0, options }) {
  const src = open(bytes), count = src.countPages(), one = new mupdf.PDFDocument()
  one.graftPage(-1, src, Math.min(page, count - 1))
  let data = save(one), note = ''
  const o = { ...options, pages: '' }
  try {
    if (tool === 'number') Object.assign(o, { format: (o.format || '{n} / {total}').replaceAll('{total}', +o.start + count - 1), start: +o.start + page })
    if (tool === 'qrcode') data = codeStamp(data, o)
    else if (['watermark', 'number', 'resize', 'rotate'].includes(tool)) data = run(tool, [{ name: 'p.pdf', bytes: data }], o)[0].data
  } catch (e) { note = e.message }
  const view = mupdf.Document.openDocument(data, 'application/pdf').loadPage(0), [x0, y0, x1, y1] = view.getBounds()
  const k = 900 / Math.max(x1 - x0, y1 - y0)
  return { jpg: view.toPixmap(mupdf.Matrix.scale(k, k), mupdf.ColorSpace.DeviceRGB, false).asJPEG(85).slice(), pw: x1 - x0, ph: y1 - y0, count, note }
}
