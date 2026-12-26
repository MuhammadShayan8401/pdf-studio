const words = s => s.toLowerCase().match(/[\p{L}\p{M}\p{N}_]+/gu) ?? []

export function chunk(text, size = 1200) { // pages are separated by \f
  return text.split('\f').flatMap((page, i) => {
    const out = []
    for (let at = 0; at < page.length; at += size - 200) {
      out.push({ page: i + 1, text: page.slice(at, at + size) })
      if (at + size >= page.length) break
    }
    return out.filter(c => c.text.trim())
  })
}

const rank = scores => scores.map((s, i) => [s, i]).sort((a, b) => b[0] - a[0]).map(x => x[1])
const cosine = (a, b) => a.reduce((t, v, i) => t + v * b[i], 0) / (Math.hypot(...a) * Math.hypot(...b) || 1)

function bm25(query, chunks) {
  const docs = chunks.map(c => words(c.text))
  const mean = docs.reduce((t, d) => t + d.length, 0) / docs.length || 1
  const scores = docs.map(() => 0)
  for (const term of new Set(words(query))) {
    const tf = docs.map(d => d.filter(w => w === term).length), df = tf.filter(Boolean).length
    tf.forEach((f, i) => { scores[i] += Math.log(1 + (docs.length - df + 0.5) / (df + 0.5)) * f * 2.5 / (f + 1.5 * (0.25 + 0.75 * docs[i].length / mean)) })
  }
  return scores
}

async function embed(key, texts, taskType) {
  const model = 'models/gemini-embedding-001', out = []
  for (let i = 0; i < texts.length; i += 50) {
    const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/${model}:batchEmbedContents`, {
      method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
      body: JSON.stringify({ requests: texts.slice(i, i + 50).map(text => ({ model, taskType, content: { parts: [{ text }] } })) })
    })
    if (!res.ok) throw new Error('embedding failed')
    out.push(...(await res.json()).embeddings.map(e => e.values))
  }
  return out
}

// Keyword and meaning search, merged by rank. Falls back to keywords if embedding fails.
export async function retrieve(key, query, text, k = 8) {
  const chunks = chunk(text)
  if (chunks.length <= k) return chunks
  const rankings = [rank(bm25(query, chunks))]
  try {
    const [q] = await embed(key, [query], 'RETRIEVAL_QUERY')
    rankings.push(rank((await embed(key, chunks.map(c => c.text), 'RETRIEVAL_DOCUMENT')).map(v => cosine(q, v))))
  } catch { /* keyword ranking still works */ }
  const fused = chunks.map(() => 0)
  for (const r of rankings) r.forEach((i, position) => { fused[i] += 1 / (60 + position) })
  return rank(fused).slice(0, k).map(i => chunks[i])
}
