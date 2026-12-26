// Messages sent before mupdf has loaded would be lost, so announce readiness
const ops = await import('./ops.js')
const convert = await import('./convert.js')
const text = await import('./replace.js')
const diff = await import('./compare.js')
const finder = await import('./matches.js')
const stationery = await import('./stationery.js')
const bulk = await import('./bulk.js')
const extras = await import('./extras.js')
const preview = await import('./live.js')
const pages = await import('./pages.js')
const editor = await import('./editor.js')
const CONVERT = ['ocrxlsx', 'md', 'html', 'img2pdf', 'scan', 'pptx', 'text', 'xlsx', 'docx']
self.onmessage = async ({ data: { tool, files, options, id } }) => {
  try {
    let results
    const pageJobs = {
      compare: () => diff.compare(files, options),
      matches: () => finder.matches(files[0].bytes, options),
      html2pdf: async () => {
        const mupdf = await import('mupdf')
        const src = mupdf.Document.openDocument(files[0].bytes, 'a.html'); src.layout(595, 842, 11)
        const buf = new mupdf.Buffer(), writer = new mupdf.DocumentWriter(buf, 'pdf', '')
        for (let i = 0; i < src.countPages(); i++) { const page = src.loadPage(i); page.run(writer.beginPage(page.getBounds()), mupdf.Matrix.identity); writer.endPage() }
        writer.close()
        return buf.asUint8Array().slice()
      },
      flatten: () => [{ name: 'flattened.pdf', data: stationery.flatten(files) }],
      letterhead: () => [{ name: 'letterhead.pdf', data: stationery.letterhead(files) }],
      bulkfill: () => bulk.bulkFill(files[0].bytes, options.rows, options),
      info: () => extras.info(files[0].bytes),
      qrcode: () => [{ name: files[0].name.replace(/\.pdf$/i, '-coded.pdf'), data: extras.codeStamp(files[0].bytes, options) }],
      live: () => preview.live(files[0].bytes, options),
      thumbs: () => pages.thumbs(files[0].bytes),
      arrange: () => pages.arrange(files[0].bytes, options.plan),
      append: () => pages.append(files[0].bytes, options.others),
      markup: () => pages.markup(files[0].bytes, options),
      insert: () => text.insertBlank(files[0].bytes, options.after)
    }
    if (Object.hasOwn(pageJobs, tool)) results = await pageJobs[tool]()
    else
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
      : tool === 'model' ? editor.model(files[0].bytes, options.page)
      : tool === 'apply' ? await editor.apply(files[0].bytes, options.page, options.edits)
      : tool === 'assemble' ? [{ name: 'ocr.pdf', data: convert.assemble(files[0].bytes, options.ocrPages) }]
      : CONVERT.includes(tool) ? await convert.run(tool, files, options)
      : ops.run(tool, files, options)
    self.postMessage({ results, id })
  }
  catch (e) { self.postMessage({ error: e.message || String(e), id }) }
}
self.postMessage({ ready: true })
