// Temporary files in Vercel Blob, addressed by an unguessable code
import { del, get, list, put } from '@vercel/blob'

export const LIFETIME = 60 * 60 * 1000
export const MAX_BYTES = 20 * 1024 * 1024
const access = 'private'

async function find(code) {
  if (!/^[0-9a-f-]{36}$/.test(code)) throw new Error('That isn’t a valid file code.')
  const [blob] = (await list({ prefix: `f/${code}/`, limit: 1 })).blobs
  if (!blob || Date.now() - new Date(blob.uploadedAt) > LIFETIME) throw new Error('File not found or expired. Upload it again.')
  return blob
}

export async function open(code) {
  const blob = await find(code)
  const { stream } = await get(blob.pathname, { access })
  return { name: blob.pathname.split('/').pop(), stream }
}

export async function load(code) {
  const { name, stream } = await open(code)
  return { name, bytes: new Uint8Array(await new Response(stream).arrayBuffer()) }
}

export async function save({ name, data }) {
  const code = crypto.randomUUID()
  await put(`f/${code}/${name.replace(/[^\w .-]/g, '_').slice(-80)}`, Buffer.from(data), { access })
  return code
}

export async function removeExpired() {
  let cursor, removed = 0
  do {
    const page = await list({ prefix: 'f/', cursor })
    const old = page.blobs.filter(b => Date.now() - new Date(b.uploadedAt) > LIFETIME).map(b => b.url)
    if (old.length) await del(old)
    removed += old.length
    cursor = page.cursor
  } while (cursor)
  return removed
}
