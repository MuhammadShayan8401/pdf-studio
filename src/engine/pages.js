import * as mupdf from 'mupdf'
import { open, save } from './ops.js'

export function thumbs(bytes) {
  const doc = open(bytes)
  return Array.from({ length: doc.countPages() }, (_, i) => {
    const page = doc.loadPage(i), [x0, y0, x1, y1] = page.getBounds(), k = 140 / Math.max(x1 - x0, y1 - y0)
    return page.toPixmap(mupdf.Matrix.scale(k, k), mupdf.ColorSpace.DeviceRGB, false).asJPEG(75).slice()
  })
}

// plan lists the pages to keep, in order: { i: original index, turn: degrees }
export function arrange(bytes, plan) {
  const doc = open(bytes)
  if (!plan.length) throw new Error('You can’t delete every page.')
  for (const { i, turn } of plan) {
    if (!turn) continue
    const obj = doc.findPage(i), r = obj.getInheritable('Rotate')
    obj.put('Rotate', ((r.isNumber() ? r.asNumber() : 0) + turn + 360) % 360)
  }
  doc.rearrangePages(plan.map(p => p.i))
  return save(doc)
}

export function append(bytes, others) {
  const doc = open(bytes)
  for (const other of others) {
    const src = open(other)
    for (let i = 0; i < src.countPages(); i++) doc.graftPage(-1, src, i)
  }
  return save(doc)
}

export function markup(bytes, { term, kind, color, matchCase }) {
  if (!term?.trim()) throw new Error('Enter the text to mark.')
  const doc = open(bytes), rgb = [1, 3, 5].map(i => parseInt(color.slice(i, i + 2), 16) / 255)
  let count = 0
  for (let i = 0; i < doc.countPages(); i++) {
    const page = doc.loadPage(i)
    for (const quads of page.search(term, matchCase ? '' : 'ignore-case')) {
      const a = page.createAnnotation(kind)
      a.setQuadPoints(quads); a.setColor(rgb); a.update(); count++
    }
  }
  if (!count) throw new Error('Text not found. Scanned pages need OCR first.')
  return { data: save(doc), count }
}
