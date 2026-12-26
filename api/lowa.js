// The ZetaOffice CDN sends these files sometimes Brotli-compressed and sometimes not,
// with the same "br" label. So look at the bytes, and always send the browser plain ones.
import https from 'node:https'
import { PassThrough, Readable, pipeline } from 'node:stream'
import zlib from 'node:zlib'

export const upstream = { base: 'https://cdn.zetaoffice.net/zetaoffice_latest/', client: https }
const FILES = ['soffice.wasm', 'soffice.data']
const fail = () => new Response('Download failed', { status: 502 })

export function isCompressed(file, start) {
  if (file.endsWith('.wasm')) return start.subarray(0, 4).toString('latin1') !== '\0asm'
  // no fixed signature: see whether the beginning decodes as Brotli
  try { zlib.brotliDecompressSync(start, { finishFlush: zlib.constants.BROTLI_OPERATION_FLUSH }); return true }
  catch { return false }
}

export function GET(request) {
  const file = new URL(request.url).searchParams.get('file')
  if (!FILES.includes(file)) return new Response('Not found', { status: 404 })
  return new Promise(resolve => {
    upstream.client.get(upstream.base + file, { headers: { 'accept-encoding': 'identity' } }, res => {
      if (res.statusCode !== 200) { res.resume(); return resolve(fail()) }
      res.once('readable', () => {
        const start = res.read()
        if (!start) return resolve(fail())
        res.unshift(start)
        const out = isCompressed(file, start) ? zlib.createBrotliDecompress() : new PassThrough()
        pipeline(res, out, error => error && console.error('lowa', file, error.message))
        resolve(new Response(Readable.toWeb(out), { headers: {
          'Content-Type': file.endsWith('.wasm') ? 'application/wasm' : 'application/octet-stream',
          'Cache-Control': 'no-cache' } }))
      })
    }).on('error', () => resolve(fail()))
  })
}
