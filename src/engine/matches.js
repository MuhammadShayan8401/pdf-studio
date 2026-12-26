import { open, PATTERNS } from './ops.js'

// Everything Redact or Find and replace would touch, with the line it sits on
export function matches(bytes, o) {
  const doc = open(bytes)
  const typed = (o.terms ?? o.find ?? '').split('\n').map(t => t.trim()).filter(Boolean)
  const escape = t => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), flags = o.matchCase ? 'g' : 'gi'
  let tests
  try { tests = typed.map(t => [new RegExp(o.regex ? t : escape(t), flags)]) } catch { throw new Error('One of the regular expressions isn’t valid.') }
  tests.push(...Object.keys(PATTERNS).filter(k => o[k]).map(k => PATTERNS[k]))
  const out = []
  for (let i = 0; i < doc.countPages(); i++)
    for (const line of doc.loadPage(i).toStructuredText().asText().split('\n'))
      for (const [re, valid] of tests)
        for (const [hit] of line.matchAll(re))
          if (hit.trim() && (!valid || valid(hit))) out.push({ page: i + 1, text: hit.trim(), line: line.trim() })
  return out
}
