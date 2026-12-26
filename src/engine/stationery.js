import * as mupdf from 'mupdf'
import { open, save } from './ops.js'

// lock filled fields, signatures and comments into the page
export function flatten([file]) {
  const doc = open(file.bytes)
  doc.bake()
  return save(doc)
}

// draw page 1 of the second file behind every page of the first
export function letterhead(files) {
  if (files.length !== 2) throw new Error('Add your document first, then the letterhead PDF.')
  const [doc, head] = files.map(f => open(f.bytes))
  const base = head.loadPage(0), [a, b, c, d] = base.getBounds()
  const buf = new mupdf.Buffer(), writer = new mupdf.DocumentWriter(buf, 'pdf', 'compress')
  for (let i = 0; i < doc.countPages(); i++) {
    const page = doc.loadPage(i), [x0, y0, x1, y1] = page.getBounds()
    const sx = (x1 - x0) / (c - a), sy = (y1 - y0) / (d - b)
    const dev = writer.beginPage(page.getBounds())
    base.run(dev, [sx, 0, 0, sy, x0 - a * sx, y0 - b * sy])
    page.run(dev, mupdf.Matrix.identity)
    writer.endPage()
  }
  writer.close()
  return buf.asUint8Array().slice()
}
