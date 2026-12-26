import { defineConfig, loadEnv } from 'vite'
import { POST } from './api/gemini.js'
import { GET as lowa } from './api/lowa.js'
import { Readable } from 'node:stream'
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

// same handling of the two large LibreOffice files as on Vercel
const office = server => { server.middlewares.use(async (req, res, next) => {
  const file = req.url.match(/^\/lowa\/(soffice\.(?:wasm|data))(?:\?|$)/)?.[1]
  if (!file) return next()
  const out = await lowa(new Request(`http://local/api/lowa?file=${file}`))
  res.writeHead(out.status, { ...Object.fromEntries(out.headers), 'Cross-Origin-Embedder-Policy': 'require-corp' })
  Readable.fromWeb(out.body).pipe(res)
}) }

export default defineConfig({
  plugins: [react(), api, { name: 'office-files', configureServer: office, configurePreviewServer: office }, { name: 'office-headers', configureServer: isolate, configurePreviewServer: isolate }],
  server: { proxy: { '/lowa': { target: 'https://cdn.zetaoffice.net', changeOrigin: true, rewrite: path => path.replace('/lowa', '/zetaoffice_latest')
  } } },
  optimizeDeps: { exclude: ['mupdf'] },
  build: { target: 'esnext', rollupOptions: { input: ['index.html', 'share.html'] } },
  worker: { format: 'es' }
})
