#!/usr/bin/env node
// Local MCP server: node mcp/server.js "<folder it may use>"
import { mkdir, readdir, readFile, realpath, stat, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js'
import { registerTools } from './tools.js'

console.log = console.error // stdout carries the protocol

if (!process.argv[2]) { console.error('Give the folder this server may use.'); process.exit(1) }
const root = await realpath(process.argv[2])
const inside = p => { const rel = path.relative(root, p); return rel !== '..' && !rel.startsWith(`..${path.sep}`) && !path.isAbsolute(rel) }

async function input(file) {
  const full = await realpath(path.resolve(root, file)) // follows links, so they can't escape
  if (!inside(full)) throw new Error(`${file} is outside the allowed folder.`)
  if ((await stat(full)).size > 200 * 1024 * 1024) throw new Error(`${file} is larger than 200 MB.`)
  return { name: path.basename(full), bytes: new Uint8Array(await readFile(full)) }
}

// results go to <folder>/output and never replace an existing file
async function output(results) {
  await mkdir(path.join(root, 'output'), { recursive: true })
  const dir = await realpath(path.join(root, 'output'))
  if (!inside(dir)) throw new Error('The output folder points outside the allowed folder.')
  const saved = []
  for (const { name, data } of results) {
    const { name: stem, ext } = path.parse(path.basename(name))
    for (let n = 0; ; n++) {
      const target = path.join(dir, `${stem}${n ? `-${n}` : ''}${ext}`)
      try { await writeFile(target, data, { flag: 'wx' }); saved.push(path.relative(root, target)); break }
      catch (e) { if (e.code !== 'EEXIST') throw e }
    }
  }
  return `Saved: ${saved.join(', ')}`
}

const list = async () => (await readdir(root, { recursive: true })).filter(f => /\.pdf$/i.test(f)).slice(0, 500).join('\n') || 'No PDFs found.'
const server = new McpServer({ name: 'pdf-studio', version: '0.1.0' })
registerTools(server, { input, output, list, fileHelp: 'PDF path, relative to the allowed folder' })
await server.connect(new StdioServerTransport())
