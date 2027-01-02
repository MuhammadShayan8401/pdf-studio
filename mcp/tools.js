// Tool definitions shared by the local and public servers
import { z } from 'zod'
import { run } from '../src/engine/ops.js'
import { run as convert } from '../src/engine/convert.js'

// input(ref) loads a PDF, output(results) stores them and describes where they went
export function registerTools(server, { input, output, list, fileHelp }) {
const file = z.string().describe(fileHelp)
const pages = z.string().optional().describe('For example 1,3-5. Leave out for all pages')
const reply = text => ({ content: [{ type: 'text', text }] })
// hints let AI apps know which tools only read; the others save new files and never change originals
const READ_ONLY = ['list_files', 'extract_text', 'form_fields']
const hints = name => ({ readOnlyHint: READ_ONLY.includes(name), destructiveHint: false, idempotentHint: READ_ONLY.includes(name), openWorldHint: false })
const tool = (name, description, inputSchema, handler) => server.registerTool(name, { description, inputSchema, annotations: hints(name) }, async args => {
  try { return reply(await handler(args)) }
  catch (e) { return { ...reply(e.message), isError: true } }
})
const single = async (op, { file: f, ...options }) => output(run(op, [await input(f)], options))

if (list) tool('list_files', 'List the PDFs available, including earlier results', {}, list)
tool('merge', 'Join PDFs in the given order', { files: z.array(z.string()).min(2) }, async ({ files }) => output(run('merge', await Promise.all(files.map(input)), {})))
tool('split', 'Split into separate files', { file, pages: pages.describe('Ranges, one file each. Leave out to split every N pages'), every: z.number().int().positive().optional() }, a => single('split', a))
tool('rotate', 'Rotate pages clockwise', { file, pages, angle: z.union([z.literal(90), z.literal(180), z.literal(270)]) }, a => single('rotate', a))
tool('compress', 'Shrink by re-saving pictures', { file, quality: z.number().min(10).max(95).default(70), dpi: z.number().positive().optional() }, a => single('compress', a))
tool('watermark', 'Stamp diagonal English text', { file, pages, text: z.string().min(1) }, a => single('watermark', a))
tool('protect', 'Lock with a password', { file, password: z.string().min(1) }, a => single('protect', a))
tool('redact', 'Permanently remove text. Check the result before sharing', { file, text: z.array(z.string()).default([]), email: z.boolean().optional(), phone: z.boolean().optional(), card: z.boolean().optional(), cnic: z.boolean().optional() },
  ({ text, ...a }) => single('redact', { ...a, terms: text.join('\n') }))
tool('extract_text', 'Read the text of a PDF. The text is returned to the assistant', { file, pages }, async a => {
  const [out] = await convert('text', [await input(a.file)], a)
  const text = new TextDecoder().decode(out.data)
  return text.length > 60000 ? `${text.slice(0, 60000)}\n[Cut off. Ask for fewer pages.]` : text
})
tool('form_fields', 'List fillable fields with their ids', { file }, async a => JSON.stringify(run('fields', [await input(a.file)], {})))
tool('fill_form', 'Fill fields, using ids from form_fields', { file, values: z.record(z.string(), z.union([z.string(), z.boolean()])) }, a => single('forms', a))

}
