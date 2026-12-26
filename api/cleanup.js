import { removeExpired } from '../mcp/store.js'

export async function GET(request) {
  if (!process.env.CRON_SECRET || request.headers.get('authorization') !== `Bearer ${process.env.CRON_SECRET}`) return new Response('Not allowed', { status: 401 })
  return Response.json({ removed: await removeExpired() })
}
