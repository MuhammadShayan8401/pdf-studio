import * as mupdf from 'mupdf'
import { diffArrays } from 'diff'
import { open, save } from './ops.js'

const lines = doc => Array.from({ length: doc.countPages() }, (_, page) =>
  JSON.parse(doc.loadPage(page).toStructuredText().asJSON()).blocks.flatMap(b => b.lines ?? [])
    .filter(l => l.text.trim()).map(l => ({ page, text: l.text.trim(), bbox: l.bbox }))).flat()

export function compare([a, b], { ignoreCase, ignoreNumbers }) {
  const docs = [open(a.bytes), open(b.bytes)], [oa, ob] = docs.map(lines)
  const norm = l => { let t = l.text.replace(/\s+/g, ' '); if (ignoreCase) t = t.toLowerCase(); return ignoreNumbers ? t.replace(/\d[\d,.]*/g, '#') : t }
  const parts = diffArrays(oa.map(norm), ob.map(norm)), changes = []
  let i = 0, j = 0, same = 0
  for (let p = 0; p < parts.length; p++) {
    const part = parts[p], n = part.value.length
    if (!part.added && !part.removed) { i += n; j += n; same += n; continue }
    const gone = [], came = []
    for (let q = p; parts[q] && (parts[q].added || parts[q].removed); q++, p = q - 1)
      for (let k = 0; k < parts[q].value.length; k++) parts[q].removed ? gone.push(oa[i++]) : came.push(ob[j++])
    for (let k = 0; k < Math.max(gone.length, came.length); k++) changes.push({ old: gone[k], new: came[k] })
  }
  const mark = (doc, side, color) => {
    for (const { [side]: line } of changes) {
      if (!line) continue
      const { x, y, w, h } = line.bbox, annot = doc.loadPage(line.page).createAnnotation('Highlight')
      annot.setQuadPoints([[x, y, x + w, y, x, y + h, x + w, y + h]]); annot.setColor(color); annot.update()
    }
    return save(doc)
  }
  const count = kind => changes.filter(c => (c.old && c.new ? 'changed' : c.new ? 'added' : 'removed') === kind).length
  const similarity = oa.length + ob.length ? Math.round(200 * same / (oa.length + ob.length)) : 100
  const report = [`Similarity ${similarity}%. Added ${count('added')}, removed ${count('removed')}, changed ${count('changed')}.`,
    ...changes.map(c => [c.old && `− (old p.${c.old.page + 1}) ${c.old.text}`, c.new && `+ (new p.${c.new.page + 1}) ${c.new.text}`].filter(Boolean).join('\n'))].join('\n\n')
  const stem = f => f.name.replace(/\.pdf$/i, '')
  return { report, changed: changes.length, files: changes.length ? [{ name: `${stem(a)}-old-marked.pdf`, data: mark(docs[0], 'old', [1, 0.6, 0.6]) }, { name: `${stem(b)}-new-marked.pdf`, data: mark(docs[1], 'new', [0.6, 1, 0.6]) }] : [] }
}
