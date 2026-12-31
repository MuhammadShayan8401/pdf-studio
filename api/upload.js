// Lets the browser upload straight to Blob storage, with limits
import { limited } from './_lib/limit.js'
import { handleUpload } from '@vercel/blob/client'
import { MAX_BYTES } from '../mcp/store.js'

export async function POST(request) {
  const busy = limited(request, 'upload', 20, 600000)
  if (busy) return busy
  try {
    return Response.json(await handleUpload({
      request, body: await request.json(),
      onBeforeGenerateToken: async pathname => {
        if (!/^f\/[0-9a-f-]{36}\/[\w .-]{1,80}\.pdf$/i.test(pathname)) throw new Error('Only PDF files.')
        return { allowedContentTypes: ['application/pdf'], maximumSizeInBytes: MAX_BYTES }
      }
    }))
  } catch (e) { return Response.json({ error: e.message }, { status: 400 }) }
}
