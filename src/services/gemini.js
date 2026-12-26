// All AI calls go through our own function; busy errors are retried
export async function gemini(model, method, body) {
  for (let attempt = 0; ; attempt++) {
    const res = await fetch('/api/gemini', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ model, method, body }) })
    if ([429, 503].includes(res.status) && attempt < 2) { await new Promise(r => setTimeout(r, 2000 * (attempt + 1))); continue }
    const data = await res.json().catch(() => ({}))
    if (!res.ok) throw new Error(data.error?.message || `AI request failed (${res.status}).`)
    return data
  }
}
