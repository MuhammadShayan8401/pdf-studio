import * as mupdf from 'mupdf'
import { open, save, parsePages } from './ops.js'
import { background, styledLines, toExcel, toWord } from './rich.js'

const content = page => JSON.parse(page.toStructuredText().asJSON()).blocks
  .filter(b => b.type === 'text').map(b => b.lines.filter(l => l.text.trim())).filter(b => b.length)
const jpeg = (page, dpi) => page.toPixmap(mupdf.Matrix.scale(dpi / 72, dpi / 72), mupdf.ColorSpace.DeviceRGB, false).asJPEG(85).slice()
// XML-based formats reject control characters
const clean = s => s.replace(/[\x00-\x08\x0b\x0c\x0e-\x1f]/g, '')

// Group text pieces into rows, then line their left edges up into columns
export function toRows(lines) {
  const rows = []
  for (const l of [...lines].sort((a, b) => a.bbox.y - b.bbox.y)) {
    const row = rows.at(-1)
    if (row && Math.abs(l.bbox.y - row[0].bbox.y) < l.bbox.h / 2) row.push(l)
    else rows.push([l])
  }
  const cols = []
  for (const x of lines.map(l => l.bbox.x).sort((a, b) => a - b))
    if (!cols.length || x - cols.at(-1) > 15) cols.push(x)
  return rows.map(row => {
    const cells = Array(cols.length).fill('')
    for (const l of row.sort((a, b) => a.bbox.x - b.bbox.x)) {
      const c = cols.findLastIndex(x => x <= l.bbox.x + 1)
      cells[c] = cells[c] ? `${cells[c]} ${clean(l.text.trim())}` : clean(l.text.trim())
    }
    // keep codes with leading zeros and very long IDs as text
    return cells.map(v => /^-?(0|[1-9]\d{0,2}(,\d{3})+|[1-9]\d{0,14})(\.\d+)?$/.test(v) && v.length < 16 ? Number(v.replace(/,/g, '')) : v)
  })
}

export async function run(tool, files, o) {
  if (tool === 'img2pdf') {
    const out = new mupdf.PDFDocument()
    for (const f of files) {
      const img = new mupdf.Image(f.bytes)
      let w = img.getWidth() * 0.5, h = img.getHeight() * 0.5, pw = w, ph = h // 144 dpi
      if (o.pageSize === 'A4') {
        [pw, ph] = w > h ? [842, 595] : [595, 842]
        const k = Math.min(pw / w, ph / h); w *= k; h *= k
      }
      out.insertPage(-1, out.addPage([0, 0, pw, ph], 0, { XObject: { I: out.addImage(img) } }, `q ${w} 0 0 ${h} ${(pw - w) / 2} ${(ph - h) / 2} cm /I Do Q`))
    }
    return [{ name: 'images.pdf', data: save(out) }]
  }
  const stem = files[0].name.replace(/\.pdf$/i, '')
  const doc = open(files[0].bytes)
  const pages = parsePages(o.pages, doc.countPages()).map(i => doc.loadPage(i))

  if (tool === 'ocrxlsx') { // o.ocrCells holds OCR results for pages without text
    const XLSX = await import('xlsx')
    const book = XLSX.utils.book_new()
    pages.forEach((p, i) => {
      const found = o.ocrCells[i] ?? content(p).flat()
      XLSX.utils.book_append_sheet(book, XLSX.utils.aoa_to_sheet(found.length ? toRows(found) : []), `Page ${i + 1}`)
    })
    return [{ name: `${stem}.xlsx`, data: new Uint8Array(XLSX.write(book, { type: 'array', bookType: 'xlsx' })) }]
  }
  if (tool === 'scan') // pictures of the pages that have no text, for OCR
    return pages.map(p => content(p).length ? null : jpeg(p, +o.ocrDpi || 200))

  if (tool === 'pptx') {
    const { default: Pptx } = await import('pptxgenjs')
    const deck = new Pptx()
    const size = p => { const [x0, y0, x1, y1] = p.getBounds(); return [(x1 - x0) / 72, (y1 - y0) / 72] }
    const [W, H] = size(pages[0])
    deck.defineLayout({ name: 'PDF', width: W, height: H })
    deck.layout = 'PDF'
    for (const p of pages) {
      const [w, h] = size(p), k = Math.min(W / w, H / h)
      if (o.pptMode === 'editable') {
        const slide = deck.addSlide(), index = parsePages(o.pages, doc.countPages())[pages.indexOf(p)]
        const picture = background(doc, index), [x0, y0] = p.getBounds()
        if (picture) {
          let binary = ''
          for (let n = 0; n < picture.length; n += 0x8000) binary += String.fromCharCode(...picture.subarray(n, n + 0x8000))
          slide.addImage({ data: `image/png;base64,${btoa(binary)}`, x: 0, y: 0, w: w * k, h: h * k })
        }
        for (const l of styledLines(p)) {
          const rtlMode = l.runs.some(r => /[\u0590-\u08ff]/.test(r.text))
          slide.addText(l.runs.map(r => ({ text: r.text, options: { fontFace: r.font, fontSize: r.size * k, color: r.color, bold: r.bold, italic: r.italic } })),
            { x: (l.x - x0) * k / 72, y: (l.y - y0) * k / 72, w: (l.right - l.x) * k / 72 + 0.3, h: (l.bottom - l.y) * k / 72, margin: 0, valign: 'top', wrap: false, rtlMode })
        }
        continue
      }
      let binary = ''
      for (const byte of jpeg(p, 150)) binary += String.fromCharCode(byte)
      deck.addSlide().addImage({ data: `image/jpeg;base64,${btoa(binary)}`, x: (W - w * k) / 2, y: (H - h * k) / 2, w: w * k, h: h * k })
    }
    return [{ name: `${stem}.pptx`, data: new Uint8Array(await deck.write({ outputType: 'arraybuffer' })) }]
  }

  if (tool === 'html') {
    const body = pages.map((p, i) => p.toStructuredText('preserve-images').asHTML(i)).join('\n')
    return [{ name: `${stem}.html`, data: new TextEncoder().encode(`<!doctype html><meta charset="utf-8">${body}`) }]
  }
  if (tool === 'docx' || tool === 'xlsx') {
    const indexes = parsePages(o.pages, doc.countPages())
    if (!pages.some(p => content(p).length)) throw new Error('No text found. This looks like a scan, so run OCR first.')
    const data = await (tool === 'docx' ? toWord : toExcel)(doc, indexes)
    return [{ name: `${stem}.${tool}`, data }]
  }
  const all = pages.map(content)
  if (!all.some(p => p.length)) throw new Error('No text found. This looks like a scan, so run OCR first.')

  if (tool === 'text') {
    const text = all.map(p => p.map(b => b.map(l => l.text).join('\n')).join('\n\n')).join(o.pageBreaks ? '\f' : '\n\n')
    return [{ name: `${stem}.txt`, data: new TextEncoder().encode(text) }]
  }
  if (tool === 'md') {
    const sizes = all.flat(2).map(l => l.font.size).sort((a, b) => a - b), body = sizes[sizes.length >> 1]
    const paragraph = b => {
      const text = b.map(l => l.text.trim()).join(' '), k = b[0].font.size / body
      const item = text.match(/^(?:[•●▪‣*–-]|(\d+)[.)])\s+(.*)$/)
      if (item) return `${item[1] ? `${item[1]}.` : '-'} ${item[2]}`
      return (k > 1.6 ? '# ' : k > 1.2 ? '## ' : '') + text
    }
    const md = all.map(blocks => {
      const rows = toRows(blocks.flat()), filled = r => r.filter(v => v !== '').length
      // a page that is mostly multi-column rows is written as one table
      if (rows.length > 1 && rows.filter(r => filled(r) > 1).length >= rows.length * 0.8) {
        const line = r => `| ${r.map(v => String(v).replace(/\|/g, '\\|')).join(' | ')} |`
        return [line(rows[0]), line(rows[0].map(() => '---')), ...rows.slice(1).map(line)].join('\n')
      }
      return blocks.map(paragraph).join('\n\n')
    }).join('\n\n')
    return [{ name: `${stem}.md`, data: new TextEncoder().encode(md) }]
  }
  throw new Error('Unknown tool.')
}

// Rebuild the PDF, swapping scanned pages for their OCR versions
export function assemble(original, ocrPages) {
  const src = open(original), out = new mupdf.PDFDocument()
  ocrPages.forEach((pdf, i) => pdf ? out.graftPage(-1, open(pdf), 0) : out.graftPage(-1, src, i))
  return save(out)
}
