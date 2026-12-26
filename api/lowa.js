// Vercel version of the dev proxy fix: the CDN can label these uncompressed files as Brotli.
// node:https is used because it passes the bytes through without trying to decode them.
import https from 'node:https'
import { Readable } from 'node:stream'

export const upstream = { base: 'https://cdn.zetaoffice.net/zetaoffice_latest/', client: https }
const FILES = ['soffice.wasm', 'soffice.data']

export function GET(request) {
  const file = new URL(request.url).searchParams.get('file')
  if (!FILES.includes(file)) return new Response('Not found', { status: 404 })
  return new Promise(resolve => {
    upstream.client.get(upstream.base + file, { headers: { 'accept-encoding': 'identity' } }, res => {
      if (res.statusCode !== 200) {
        res.resume()
        return resolve(new Response('Download failed', { status: 502 }))
      }
      const headers = { 'Content-Type': file.endsWith('.wasm') ? 'application/wasm' : 'application/octet-stream', 'Cache-Control': 'public, max-age=86400' }
      if (res.headers['content-length']) headers['Content-Length'] = res.headers['content-length']
      resolve(new Response(Readable.toWeb(res), { headers })) // no Content-Encoding
    }).on('error', () => resolve(new Response('Download failed', { status: 502 })))
  })
}
