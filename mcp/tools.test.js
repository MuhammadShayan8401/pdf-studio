// Calls every tool through a real MCP client, with files held in memory
import test from 'node:test'
import assert from 'node:assert/strict'
import * as mupdf from 'mupdf'
import { Client } from '@modelcontextprotocol/sdk/client/index.js'
import { InMemoryTransport } from '@modelcontextprotocol/sdk/inMemory.js'
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import { registerTools } from './tools.js'

function sample() {
  const doc = new mupdf.PDFDocument(), F = doc.addSimpleFont(new mupdf.Font('Helvetica'))
  for (let i = 0; i < 2; i++) doc.insertPage(-1, doc.addPage([0, 0, 300, 300], 0, { Font: { F } }, 'BT /F 12 Tf 20 200 Td (hello a@b.com) Tj ET'))
  const widget = doc.addObject({ Type: doc.newName('Annot'), Subtype: doc.newName('Widget'), FT: doc.newName('Tx'), T: doc.newString('name'), Rect: [20, 100, 200, 120], DA: doc.newString('/Helv 12 Tf 0 g') })
  doc.findPage(0).put('Annots', [widget])
  doc.getTrailer().get('Root').put('AcroForm', { Fields: [widget] })
  return doc.saveToBuffer('').asUint8Array().slice()
}
const open = bytes => mupdf.Document.openDocument(bytes, 'application/pdf')

test('every MCP tool works and declares its hints', async () => {
  let saved = []
  const server = new McpServer({ name: 'test', version: '1' })
  registerTools(server, { input: async () => ({ name: 'a.pdf', bytes: sample() }), output: async r => { saved = r; return 'saved' }, list: async () => 'a.pdf', fileHelp: 'file' })
  const client = new Client({ name: 'test', version: '1' })
  const [a, b] = InMemoryTransport.createLinkedPair()
  await Promise.all([server.connect(a), client.connect(b)])

  const { tools } = await client.listTools()
  assert.equal(tools.length, 11)
  for (const t of tools)
    for (const hint of ['readOnlyHint', 'destructiveHint', 'idempotentHint', 'openWorldHint']) assert.equal(typeof t.annotations[hint], 'boolean', `${t.name} ${hint}`)

  const call = async (name, args) => {
    const result = await client.callTool({ name, arguments: args })
    assert.ok(!result.isError, `${name}: ${result.content[0].text}`)
    return result.content[0].text
  }
  const file = 'a.pdf'
  assert.equal(await call('list_files', {}), 'a.pdf')
  await call('merge', { files: [file, file] }); assert.equal(open(saved[0].data).countPages(), 4)
  await call('split', { file }); assert.equal(saved.length, 2)
  await call('rotate', { file, angle: 90 }); assert.equal(saved.length, 1)
  await call('compress', { file }).catch(e => assert.match(e.message, /smaller/))
  await call('watermark', { file, text: 'DRAFT' })
  assert.match(open(saved[0].data).loadPage(0).toStructuredText().asText(), /DRAFT/)
  await call('protect', { file, password: 'x1' }); assert.ok(open(saved[0].data).needsPassword())
  await call('redact', { file, email: true })
  assert.doesNotMatch(open(saved[0].data).loadPage(0).toStructuredText().asText(), /@/)
  assert.match(await call('extract_text', { file }), /hello/)
  assert.match(await call('form_fields', { file }), /"name":"name"/)
  await call('fill_form', { file, values: { '0:0': 'Ali' } }); assert.equal(saved.length, 1)
  await client.close()
})
