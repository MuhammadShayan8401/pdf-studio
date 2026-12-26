import { process } from './client.js'
import { DEFAULTS } from '../config/tools.js'

export const STEPS = { merge: 'Merge', flatten: 'Flatten', compress: 'Compress', number: 'Page numbers', watermark: 'Watermark', protect: 'Protect' }

export async function runWorkflow(input, { steps = [], text, password }, progress) {
  if (!steps.length) throw new Error('Add at least one step.')
  let files = input, done = 0
  const notes = []
  for (const step of steps) {
    progress(`Step ${++done} of ${steps.length}: ${STEPS[step]}`)
    const options = { ...DEFAULTS, pages: '', text, password }
    if (step === 'merge') { if (files.length > 1) files = await rename(await process({ tool: step, files, options }), ['merged.pdf']); continue }
    const out = []
    for (const file of files) {
      try { out.push({ name: file.name, bytes: (await process({ tool: step, files: [file], options }))[0].data }) }
      catch (e) {
        if (step !== 'compress' || e.message === 'Cancelled.') throw e
        out.push(file); notes.push(`${file.name} couldn’t be made smaller.`)
      }
    }
    files = out
  }
  return { results: files.map(f => ({ name: f.name.replace(/\.pdf$/i, '-done.pdf'), data: f.bytes })), message: notes.join(' ') }
}
const rename = async (results, names) => results.map((r, i) => ({ name: names[i] ?? r.name, bytes: r.data }))
