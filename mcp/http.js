// Public MCP endpoint. Stateless: every request gets a fresh server.
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import { WebStandardStreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js'
import { registerTools } from './tools.js'

export const createHandler = store => async request => {
  const origin = new URL(request.url).origin
  const server = new McpServer({ name: 'pdf-studio', version: '0.1.0' },
    { instructions: `To work on a PDF, the person first uploads it at ${origin}/share.html and gives you the file code. Results are returned as download links that expire in an hour.` })
  registerTools(server, {
    fileHelp: `File code from ${origin}/share.html or from an earlier result`,
    input: store.load,
    output: async results => {
      const saved = []
      for (const r of results.slice(0, 50)) saved.push(`${r.name}: code ${await store.save(r)}`)
      return saved.map(line => `${line}, download ${origin}/api/file?code=${line.split('code ')[1]}`).join('\n')
    }
  })
  const transport = new WebStandardStreamableHTTPServerTransport({ sessionIdGenerator: undefined, enableJsonResponse: true })
  await server.connect(transport)
  return transport.handleRequest(request)
}
