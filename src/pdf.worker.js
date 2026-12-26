// Messages sent before mupdf has loaded would be lost, so announce readiness
const ops = await import('./ops.js')
const convert = await import('./convert.js')
const text = await import('./replace.js')
const edit = await import('./edit.js')
const CONVERT = ['ocrxlsx', 'md', 'html', 'img2pdf', 'scan', 'pptx', 'text', 'xlsx', 'docx']
self.onmessage = async ({ data: { tool, files, options } }) => {
  try {
    let results
    if (tool === 'sheet') { // MuPDF reads the spreadsheet's text
      const doc = (await import('mupdf')).Document.openDocument(files[0].bytes, files[0].name)
      // keep cells of a row together
      const out = Array.from({ length: doc.countPages() }, (_, i) => {
        const lines = JSON.parse(doc.loadPage(i).toStructuredText().asJSON()).blocks.flatMap(b => b.lines ?? [])
        return lines.length ? convert.toRows(lines).map(row => row.join(' | ')).join('\n') : ''
      }).join('\n')
      results = [{ name: 'sheet.txt', data: new TextEncoder().encode(out) }]
    } else
    if (tool === 'replace') {
      const r = text.replace(files[0].bytes, options)
      results = [{ name: 'replaced.pdf', data: r.data, note: `${r.total} replaced.${r.rotated ? ` ${r.rotated} rotated matches were left unchanged.` : ''}` }]
    } else results = tool === 'blank' ? [{ name: 'with-blank.pdf', data: text.insertBlank(files[0].bytes, options.after) }]
      : tool === 'render' ? edit.render(files[0].bytes, options.page)
      : tool === 'edit' ? edit.apply(files[0].bytes, options.items)
      : tool === 'assemble' ? [{ name: 'ocr.pdf', data: convert.assemble(files[0].bytes, options.ocrPages) }]
      : CONVERT.includes(tool) ? await convert.run(tool, files, options)
      : ops.run(tool, files, options)
    self.postMessage({ results })
  }
  catch (e) { self.postMessage({ error: e.message || String(e) }) }
}
self.postMessage({ ready: true })
