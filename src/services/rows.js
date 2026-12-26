// First row holds the column names
function parseCsv(text) {
  const rows = [[]]
  for (const [, quoted, plain, end] of text.replace(/^\ufeff/, '').replace(/\r\n?/g, '\n').matchAll(/(?:"((?:[^"]|"")*)"|([^,\n]*))(,|\n|$)/g)) {
    rows.at(-1).push(quoted?.replace(/""/g, '"') ?? plain)
    if (end === '\n') rows.push([])
    if (!end) break
  }
  return rows
}

export async function readRows({ name, bytes }) {
  let table
  if (/\.csv$/i.test(name)) table = parseCsv(new TextDecoder().decode(bytes))
  else {
    const { default: ExcelJS } = await import('exceljs')
    const book = new ExcelJS.Workbook()
    await book.xlsx.load(bytes)
    table = []
    book.worksheets[0].eachRow(row => table.push(Array.from({ length: book.worksheets[0].columnCount }, (_, i) => row.getCell(i + 1).text)))
  }
  const [head, ...body] = table.filter(r => r.some(v => v !== ''))
  if (!body.length) throw new Error('The spreadsheet needs a header row and at least one data row.')
  if (body.length > 500) throw new Error('Use 500 rows or fewer at a time.')
  return body.map(r => Object.fromEntries(head.map((h, i) => [h.trim(), r[i] ?? ''])))
}
