// Strategy pattern: each runner takes a job and returns { files?, turn?, message? }
import { unzipSync, zipSync } from 'fflate'
import { process } from './client.js'
import { BATCH, isAi, isImage, TOOLS } from '../config/tools.js'

const decode = bytes => new TextDecoder().decode(bytes)
export const readFiles = files => Promise.all(files.map(async f => ({ name: f.name, bytes: new Uint8Array(await f.arrayBuffer()) })))
export const textOf = async (file, options = {}) => decode((await process({ tool: 'text', files: [file], options }))[0].data)

// The browser decodes any image it supports and applies camera rotation
// PNG and upright JPEG go into the PDF untouched, so quality and transparency are kept
async function unchanged(file) {
  if (file.type === 'image/png') return true
  if (file.type !== 'image/jpeg') return false
  const head = new Uint8Array(await file.slice(0, 131072).arrayBuffer())
  for (let i = 0; i + 12 < head.length; i++) {
    // EXIF orientation tag: a rotated photo still has to be redrawn upright
    const big = head[i] === 0x01 && head[i + 1] === 0x12 && head[i + 2] === 0 && head[i + 3] === 3
    const little = head[i] === 0x12 && head[i + 1] === 0x01 && head[i + 2] === 3 && head[i + 3] === 0
    if (big) return head[i + 9] <= 1
    if (little) return head[i + 8] <= 1
  }
  return true
}

async function toJpeg(file, look) {
  const bitmap = await createImageBitmap(file).catch(() => { throw new Error(`This browser can’t read ${file.name}.`) })
  const canvas = Object.assign(document.createElement('canvas'), { width: bitmap.width, height: bitmap.height })
  const g = canvas.getContext('2d')
  g.fillStyle = '#fff'; g.fillRect(0, 0, canvas.width, canvas.height); g.drawImage(bitmap, 0, 0)
  if (look === 'grey' || look === 'bw') {
    const pixels = g.getImageData(0, 0, canvas.width, canvas.height), d = pixels.data
    for (let i = 0; i < d.length; i += 4) {
      let v = d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11
      // push paper to white and ink to black
      if (look === 'bw') v = Math.min(255, Math.max(0, (v - 90) * 2.6))
      d[i] = d[i + 1] = d[i + 2] = v
    }
    g.putImageData(pixels, 0, 0)
  }
  const blob = await new Promise(done => canvas.toBlob(done, 'image/jpeg', 0.92))
  return new File([blob], file.name)
}

function bundle(tool, results) {
  const file = results.length === 1 ? results[0]
    : { name: `${tool}.zip`, data: zipSync(Object.fromEntries(results.map(r => [r.name, r.data]))) }
  return { files: [file], message: results[0].note }
}

const standard = async ({ tool, input, options }) => bundle(tool, await process({ tool, files: input, options }))

async function compare({ input, options, progress }) {
  if (input.length !== 2) throw new Error('Pick exactly two PDFs.')
  const result = await process({ tool: 'compare', files: input, options })
  let answer = result.changed ? result.report : 'No text differences.'
  if (options.aiSummary && result.changed) {
    progress('Summarising the changes…')
    const { summariseChanges } = await import('./ai.js')
    answer = `${await summariseChanges(result.report, options)}\n\n${answer}`
  }
  return { files: result.files, turn: { q: `${input[0].name} → ${input[1].name}`, a: answer } }
}

async function ocr({ input, options, progress }) {
  const images = await process({ tool: 'scan', files: input, options })
  if (images.every(i => !i)) throw new Error('Every page already has text, so OCR isn’t needed.')
  const { ocr } = await import('./ocr.js')
  const ocrPages = await ocr(images, options.lang, progress, {}, +options.ocrDpi || 200)
  const [out] = await process({ tool: 'assemble', files: input, options: { ocrPages } })
  return { files: [{ ...out, name: input[0].name.replace(/\.pdf$/i, '-searchable.pdf') }] }
}

async function ocrxlsx({ tool, input, options, progress }) {
  const images = await process({ tool: 'scan', files: input, options })
  const { ocrCells } = await import('./ocr.js')
  const found = await ocrCells(images, options.lang, progress, +options.ocrDpi || 200)
  return bundle(tool, await process({ tool, files: input, options: { pages: options.pages, ocrCells: found } }))
}

async function sourceText(file, tool, options) {
  if (/\.csv$/i.test(file.name)) return decode(file.bytes)
  if (options.aiOcr && /\.pdf$/i.test(file.name)) {
    const images = await process({ tool: 'scan', files: [file], options })
    if (images.every(Boolean)) return (await import('./ai.js')).readScans(images, options)
  }
  const [{ data }] = await process({ tool: /\.xlsx$/i.test(file.name) ? 'sheet' : 'text', files: [file], options: { ...options, pageBreaks: tool === 'ask' } })
  return decode(data)
}

async function ai({ tool, input, options, turns, progress }) {
  const service = await import('./ai.js')
  if (tool === 'extract' && input.length > 1) {
    const docs = []
    for (const f of input) {
      try { docs.push({ name: f.name, text: await textOf(f, options) }) }
      catch (e) { throw new Error(`${f.name}: ${e.message}`) }
    }
    return { files: [{ name: 'extracted.xlsx', data: await service.extractBatch(docs, options, progress) }], message: 'Check the error column.' }
  }
  const texts = []
  for (const f of tool === 'report' || tool === 'ask' ? input : input.slice(0, 1)) {
    const text = await sourceText(f, tool, options)
    // for chat, label every page so answers can cite file and page
    texts.push(tool === 'report' ? `FILE: ${f.name}\n${text}` : tool === 'ask' ? text.split('\f').map((p, n) => `\u0002${f.name}, page ${n + 1}\u0002${p}`).join('\f') : text)
  }
  const answer = await service.runAi(tool, texts.join(tool === 'ask' ? '\f' : '\n\n'), options, turns, progress)
  if (tool === 'tables' || tool === 'report') return { files: [{ name: `${tool}.xlsx`, data: answer }] }
  return { turn: { q: tool === 'ask' ? options.question : TOOLS[tool][0], a: answer.text ?? answer, anki: answer.anki, quiz: answer.quiz, warning: answer.warning } }
}

async function bulkfill({ tool, input, options }) {
  const form = input.find(f => /\.pdf$/i.test(f.name)), sheet = input.find(f => !/\.pdf$/i.test(f.name))
  if (input.length !== 2 || !form || !sheet) throw new Error('Add exactly one PDF form and one Excel or CSV file.')
  const { readRows } = await import('./rows.js')
  return bundle(tool, await process({ tool, files: [form], options: { ...options, rows: await readRows(sheet) } }))
}

async function workflow({ input, options, progress }) {
  const { runWorkflow } = await import('./workflow.js')
  const { results, message } = await runWorkflow(input, options, progress)
  return { ...bundle('workflow', results), message }
}

const RUNNERS = { compare, ocr, ocrxlsx, bulkfill, workflow }

export async function runTool(tool, files, options, turns, progress) {
  const input = await readFiles(isImage(tool) ? await Promise.all(files.map(f => tool === 'camera' ? toJpeg(f, options.look) : unchanged(f).then(ok => ok ? f : toJpeg(f, 'colour')))) : files)
  if (tool === 'camera') return bundle(tool, await process({ tool: 'img2pdf', files: input, options: { pageSize: 'A4' } }))
  const runner = RUNNERS[tool] ?? (isAi(tool) ? ai : standard)
  if (!BATCH.includes(tool) || input.length < 2) return runner({ tool, input, options, turns, progress })

  const outputs = {}, failed = []
  for (const [i, file] of input.entries()) {
    const label = `File ${i + 1} of ${input.length}: ${file.name}`
    progress(label)
    try {
      const result = await runner({ tool, input: [file], options, turns, progress: m => progress(`${label}. ${m}`) })
      for (const f of result.files) {
        // unpack a per-file zip so everything lands in one archive
        for (const [name, data] of f.name.endsWith('.zip') ? Object.entries(unzipSync(f.data)) : [[f.name, f.data]])
          outputs[name in outputs ? `${i + 1}-${name}` : name] = data
      }
    } catch (e) { failed.push(`${file.name}: ${e.message}`) }
  }
  if (!Object.keys(outputs).length) throw new Error(failed.join(' '))
  return { files: [{ name: `${tool}.zip`, data: zipSync(outputs) }], message: failed.length ? `Skipped ${failed.join(' ')}` : '' }
}
