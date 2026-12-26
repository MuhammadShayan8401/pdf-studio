import { open, save } from './ops.js'

// one filled copy of the form per spreadsheet row; column names match field names
export function bulkFill(bytes, rows, { flat, nameColumn }) {
  const used = new Set()
  return rows.map((row, i) => {
    const doc = open(bytes)
    let filled = 0
    for (let p = 0; p < doc.countPages(); p++)
      for (const w of doc.loadPage(p).getWidgets()) {
        const value = row[w.getName()]
        if (value === undefined) continue
        const type = w.getFieldType()
        if (type === 'text') w.setTextValue(value)
        else if (type === 'checkbox') { if ((w.getValue() !== 'Off') !== /^(yes|true|1|x|on)$/i.test(value)) w.toggle() }
        else if (type === 'combobox' || type === 'listbox') w.setChoiceValue(value)
        else continue
        w.update(); filled++
      }
    if (!filled) throw new Error('No column name matches a form field. Fill form shows the field names.')
    if (flat) doc.bake()
    let name = String(row[nameColumn] ?? '').replace(/[\\/:*?"<>|]/g, '').trim() || `row-${i + 1}`
    if (used.has(name)) name += `-${i + 1}`
    used.add(name)
    return { name: `${name}.pdf`, data: save(doc) }
  })
}
