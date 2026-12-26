import { open } from '../mcp/store.js'

export async function GET(request) {
  try {
    const { name, stream } = await open(new URL(request.url).searchParams.get('code') ?? '')
    return new Response(stream, { headers: { 'Content-Type': 'application/octet-stream', 'Content-Disposition': `attachment; filename="${name}"`, 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' } })
  } catch (e) { return new Response(e.message, { status: 404 }) }
}
