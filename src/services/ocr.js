import { createWorker } from 'tesseract.js'
import { onCancel } from './client.js'
import { editImage, removeLines } from './image.js'

// images: one entry per page, null where the page already has text
export async function ocr(images, lang, onProgress, config = {}, dpi = 200) {
  const worker = await createWorker(lang.split('+'), 1, config)
  const forget = onCancel(() => worker.terminate())
  try {
    await worker.setParameters({ user_defined_dpi: String(dpi) })
    const out = []
    for (const [i, image] of images.entries()) {
      onProgress?.(`Reading page ${i + 1} of ${images.length}…`)
      if (!image) { out.push(null); continue }
      const { data } = await worker.recognize(config.wrap ? config.wrap(image) : new Blob([image]), {}, { pdf: true })
      out.push(new Uint8Array(data.pdf))
    }
    return out
  } finally { forget(); await worker.terminate() }
}

// Group recognised words into cells: a wide gap starts a new cell
export function cells(blocks, k = 0.36) {
  return blocks.flatMap(b => b.paragraphs).flatMap(p => p.lines).flatMap(line => {
    const out = []
    for (const { text, bbox: { x0, y0, x1, y1 } } of line.words) {
      if (/^[|_—-]+$/.test(text)) continue // ruled lines read as characters
      const last = out.at(-1)
      if (last && x0 - last.end < (y1 - y0) * 1.2) { last.text += ` ${text}`; last.end = x1 }
      // scale 200 dpi pixels back to points
      else out.push({ text, end: x1, bbox: { x: x0 * k, y: line.bbox.y0 * k, h: (line.bbox.y1 - line.bbox.y0) * k } })
    }
    return out
  })
}

export async function ocrCells(images, lang, onProgress, dpi = 200) {
  const worker = await createWorker(lang.split('+'))
  try {
    const out = []
    for (const [i, image] of images.entries()) {
      onProgress(`Reading page ${i + 1} of ${images.length}…`)
      out.push(image ? cells((await worker.recognize(new Blob([await editImage(image, removeLines)]), {}, { blocks: true })).data.blocks, 72 / dpi) : null)
    }
    return out
  } finally { await worker.terminate() }
}
