import { defineConfig, loadEnv } from 'vite'
import { POST } from './api/gemini.js'
import react from '@vitejs/plugin-react'

// Same headers as vercel.json, for local runs
const isolate = server => {
  server.middlewares.use((req, res, next) => {
    if (/^\/(office|lowa)\//.test(req.url)) {
      res.setHeader('Cross-Origin-Opener-Policy', 'same-origin')
      res.setHeader('Cross-Origin-Embedder-Policy', 'require-corp')
    }
    next()
  })
}

// runs the Vercel function during local development
const api = {
  name: 'local-api',
  configureServer(server) {
    process.env.GEMINI_API_KEY ??= loadEnv('development', process.cwd(), '').GEMINI_API_KEY
    server.middlewares.use('/api/gemini', async (req, res) => {
      const chunks = []
      for await (const c of req) chunks.push(c)
      const out = await POST(new Request('http://local/api/gemini', { method: 'POST', headers: req.headers, body: Buffer.concat(chunks) }))
      res.writeHead(out.status, { 'Content-Type': 'application/json' })
      res.end(Buffer.from(await out.arrayBuffer()))
    })
  }
}

export default defineConfig({
  plugins: [react(), api, { name: 'office-headers', configureServer: isolate, configurePreviewServer: isolate }],
  server: { proxy: { '/lowa': { target: 'https://cdn.zetaoffice.net', changeOrigin: true, rewrite: path => path.replace('/lowa', '/zetaoffice_latest'),
    // the CDN can label an uncompressed file as Brotli, which the browser then fails to decode
    headers: { 'accept-encoding': 'identity' },
    configure: proxy => proxy.on('proxyRes', (res, req) => { if (/\.(wasm|data)(\?|$)/.test(req.url)) delete res.headers['content-encoding'] })
  } } },
  optimizeDeps: { exclude: ['mupdf'] },
  build: { target: 'esnext', rollupOptions: { input: ['index.html', 'share.html'] } },
  worker: { format: 'es' }
})
