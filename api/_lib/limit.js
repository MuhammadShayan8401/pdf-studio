// Best-effort limit per visitor. Each server instance counts separately,
// so also add a rate limit in the Vercel Firewall.
const hits = new Map()

export function limited(request, name, max, windowMs = 60000) {
  const who = `${name}:${request.headers.get('x-real-ip') ?? request.headers.get('x-forwarded-for')?.split(',')[0] ?? 'local'}`
  const now = Date.now(), recent = (hits.get(who) ?? []).filter(t => now - t < windowMs)
  if (hits.size > 5000) hits.clear()
  hits.set(who, [...recent, now])
  if (recent.length < max) return null
  return Response.json({ error: 'Too many requests. Wait a minute and try again.' }, { status: 429, headers: { 'Retry-After': String(Math.ceil(windowMs / 1000)) } })
}
