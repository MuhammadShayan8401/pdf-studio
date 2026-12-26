# PDF Studio MCP server (runs on your computer)
Run `npm install` in the project folder, then add this to your MCP client's config
(Claude Desktop: Settings → Developer → Edit Config), using your own paths:

```json
{
  "mcpServers": {
    "pdf-studio": {
      "command": "node",
      "args": ["C:\\path\\to\\studio\\mcp\\server.js", "C:\\path\\to\\pdf-folder"]
    }
  }
}
```
Restart the client. It can read only that folder; results go to its `output` subfolder.
Text returned by tools (such as extract_text) is sent to your AI provider.
