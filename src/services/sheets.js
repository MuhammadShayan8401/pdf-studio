import ExcelJS from 'exceljs'

// Cells whose value isn't in the source text are filled yellow for checking
export async function workbook(tables, source) {
  const norm = v => String(v).toLowerCase().replace(/[\s,]+/g, ''), text = norm(source)
  const book = new ExcelJS.Workbook()
  tables.forEach((t, i) => {
    const sheet = book.addWorksheet(`${i + 1} ${String(t.name ?? '').replace(/[\\/?*:[\]]/g, ' ')}`.slice(0, 31))
    sheet.addRow(t.headers ?? []).font = { bold: true }
    for (const values of t.rows ?? []) {
      sheet.addRow(values).eachCell(cell => {
        if (!text.includes(norm(cell.value))) cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFFF2A8' } }
      })
    }
    sheet.columns.forEach(c => { c.width = 22 })
  })
  return new Uint8Array(await book.xlsx.writeBuffer())
}

export async function plainWorkbook(sheets) {
  const book = new ExcelJS.Workbook()
  for (const { name, rows } of sheets) book.addWorksheet(name).addRows(rows)
  return new Uint8Array(await book.xlsx.writeBuffer())
}
