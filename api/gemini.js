// Vercel function: keeps GEMINI_API_KEY on the server
import { limited } from './_lib/limit.js'

const reply = (status, message) => Response.json({ error: { message } }, { status })

export async function POST(request) {
  const busy = limited(request, 'ai', 30)
  if (busy) return busy
  const key = process.env.GEMINI_API_KEY
  if (!key) return reply(500, 'AI isn’t set up. Add GEMINI_API_KEY and restart or redeploy.')
  // blocks other websites using this from a browser; it does not stop scripts
  const origin = request.headers.get('origin'), host = request.headers.get('host')
  if (!origin || new URL(origin).host !== host) return reply(403, 'Request not allowed.')
  const { model, method, body } = await request.json().catch(() => ({}))
  if (!/^gemini-[\w.-]+$/.test(model) || !['generateContent', 'batchEmbedContents'].includes(method)) return reply(400, 'Bad request.')
  const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:${method}`, {
    method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key }, body: JSON.stringify(body)
  })
  return new Response(res.body, { status: res.status, headers: { 'Content-Type': 'application/json' } })
}
