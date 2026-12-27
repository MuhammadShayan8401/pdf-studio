// Conversions that keep the look: text keeps font, size, colour and position, and
// everything else on the page (pictures, lines, shading) is kept as a background picture.
import * as mupdf from 'mupdf'

const hex = c => (c.length === 1 ? [c[0], c[0], c[0]] : c.length === 4 ? c.slice(0, 3).map(v => (1 - v) * (1 - c[3])) : c)
  .map(v => Math.round(v * 255).toString(16).padStart(2, '0')).join('')
const clean = s => s.replace(/[\x00-\x08\x0b\x0c\x0e-\x1f]/g, '')
const family = name => {
  const base = name.replace(/^[A-Z]{6}\+/, '').split(/[-,]/)[0].replace(/(PSMT|PS|MT)$/, '')
  return { Helvetica: 'Arial', Times: 'Times New Roman', TimesNewRoman: 'Times New Roman', Courier: 'Courier New', CourierNew: 'Courier New' }[base] ?? base.replace(/([a-z])([A-Z])/g, '$1 $2')
}

// lines of a page, each split into runs of one style
export function styledLines(page) {
  const lines = []
  let line
  page.toStructuredText('preserve-whitespace').walk({
    beginLine() { line = { runs: [], x: Infinity, y: Infinity, right: 0, bottom: 0 } },
    onChar(c, origin, font, size, quad, color) {
      const name = font.getName()
      const style = { font: family(name), size: Math.round(size * 2) / 2, color: hex(color), bold: font.isBold() || /bold|black/i.test(name), italic: font.isItalic() || /italic|oblique/i.test(name) }
      const last = line.runs.at(-1)
      if (last && ['font', 'size', 'color', 'bold', 'italic'].every(k => last[k] === style[k])) last.text += c
      else line.runs.push({ ...style, text: c })
      line.x = Math.min(line.x, quad[0]); line.y = Math.min(line.y, quad[1]); line.right = Math.max(line.right, quad[2]); line.bottom = Math.max(line.bottom, quad[5])
    },
    endLine() { if (line.runs.some(r => r.text.trim())) { line.runs.forEach(r => { r.text = clean(r.text) }); lines.push(line) } }
  })
  return lines.sort((a, b) => a.y - b.y || a.x - b.x)
}

// pieces that share a baseline become one row
export function rows(lines) {
  const out = []
  for (const l of lines) {
    const row = out.at(-1)
    if (row && Math.abs(l.y - row[0].y) < (l.bottom - l.y) * 0.5) row.push(l)
    else out.push([l])
  }
  return out.map(r => r.sort((a, b) => a.x - b.x))
}

// the page with its text removed, as a picture; null when nothing is left to show
export function background(doc, index) {
  const copy = new mupdf.PDFDocument()
  copy.graftPage(-1, doc, index)
  const page = copy.loadPage(0)
  page.createAnnotation('Redact').setRect(page.getBounds())
  page.applyRedactions(false, 0, 0)
  const pix = page.toPixmap(mupdf.Matrix.scale(2, 2), mupdf.ColorSpace.DeviceRGB, false)
  return pix.getPixels().some(v => v < 250) ? pix.asPNG().slice() : null
}

export async function toWord(doc, indexes) {
  const { Document, Packer, Paragraph, TextRun, ImageRun } = await import('docx')
  const sections = indexes.map(i => {
    const page = doc.loadPage(i), [x0, y0, x1, y1] = page.getBounds(), w = x1 - x0, h = y1 - y0
    const grouped = rows(styledLines(page)), all = grouped.flat()
    const left = all.length ? Math.max(0, Math.min(...all.map(l => l.x)) - x0) : 36
    const top = all.length ? Math.max(0, all[0].y - y0) : 36
    const picture = background(doc, i)
    let bottom = y0 + top
    const children = grouped.map(row => {
      const first = row[0], height = Math.max(...row.map(l => l.bottom - l.y))
      const gap = Math.max(0, first.y - bottom)
      bottom = first.y + height
      const rtl = row.some(l => l.runs.some(r => /[\u0590-\u08ff]/.test(r.text)))
      return new Paragraph({
        bidirectional: rtl, indent: { left: Math.round((first.x - x0 - left) * 20) },
        spacing: { before: Math.round(gap * 20), after: 0, line: Math.round(height * 20), lineRule: 'exact' },
        tabStops: row.slice(1).map(l => ({ type: 'left', position: Math.round((l.x - x0 - left) * 20) })),
        children: row.flatMap((l, n) => l.runs.map((r, k) => new TextRun({
          text: `${n && !k ? '\t' : ''}${r.text}`, font: r.font, size: Math.round(r.size * 2), color: r.color, bold: r.bold, italics: r.italic, rightToLeft: rtl
        })))
      })
    })
    if (picture) children.unshift(new Paragraph({ spacing: { before: 0, after: 0, line: 20, lineRule: 'exact' }, children: [new ImageRun({
      type: 'png', data: picture, transformation: { width: w * 4 / 3, height: h * 4 / 3 },
      floating: { behindDocument: true, horizontalPosition: { relative: 'page', offset: 0 }, verticalPosition: { relative: 'page', offset: 0 } }
    })] }))
    return {
      properties: { page: { size: { width: Math.round(w * 20), height: Math.round(h * 20) }, margin: { left: Math.round(left * 20), top: Math.round(top * 20), right: 0, bottom: 0 } } },
      children
    }
  })
  const blob = await Packer.toBlob(new Document({ sections }))
  return new Uint8Array(await blob.arrayBuffer())
}

export async function toExcel(doc, indexes) {
  const { default: ExcelJS } = await import('exceljs')
  const book = new ExcelJS.Workbook()
  for (const i of indexes) {
    const sheet = book.addWorksheet(`Page ${i + 1}`), grouped = rows(styledLines(doc.loadPage(i)))
    const columns = []
    for (const x of grouped.flat().map(l => l.x).sort((a, b) => a - b)) if (!columns.length || x - columns.at(-1) > 15) columns.push(x)
    const widths = columns.map(() => 10)
    grouped.forEach((row, r) => {
      for (const l of row) {
        const c = columns.findLastIndex(x => x <= l.x + 1), cell = sheet.getCell(r + 1, c + 1)
        const text = l.runs.map(run => run.text).join('').trim(), main = l.runs.find(run => run.text.trim())
        const value = cell.value ? `${cell.value} ${text}` : text
        const number = /^-?(0|[1-9]\d{0,2}(,\d{3})+|[1-9]\d{0,14})(\.\d+)?$/.test(value) && value.length < 16
        cell.value = number ? Number(value.replace(/,/g, '')) : value
        if (number) cell.numFmt = `${value.includes(',') ? '#,##0' : '0'}${value.includes('.') ? `.${'0'.repeat(value.split('.')[1].length)}` : ''}`
        cell.font = { name: main.font, size: main.size, bold: main.bold, italic: main.italic, color: { argb: `FF${main.color.toUpperCase()}` } }
        widths[c] = Math.min(60, Math.max(widths[c], value.length * main.size / 10 + 2))
      }
    })
    widths.forEach((width, c) => { sheet.getColumn(c + 1).width = width })
  }
  return new Uint8Array(await book.xlsx.writeBuffer())
}
