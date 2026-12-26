import { useEffect, useState } from 'react'
import { process } from '../services/client.js'
import { readFiles } from '../services/runners.js'

export default function Review({ tool, file, options, onExclude }) {
  const [found, setFound] = useState(null)
  const [error, setError] = useState('')
  useEffect(() => { setFound(null) }, [file, options.terms, options.find, options.regex, options.matchCase])
  async function review() {
    try {
      const [input] = await readFiles([file])
      setError(''); onExclude([])
      setFound(await process({ tool: 'matches', files: [input], options }))
    } catch (e) { setError(e.message) }
  }
  const excluded = options.exclude ?? []
  const toggle = text => onExclude(excluded.includes(text) ? excluded.filter(t => t !== text) : [...excluded, text])
  return <div className="field">
    <button onClick={review}>Review matches</button>
    {error && <p className="error">{error}</p>}
    {found && <><p>{found.length} match(es){tool === 'redact' && '. Untick anything that should stay.'}</p>
      <ul className="files review">{found.slice(0, 200).map((m, i) => <li key={i}>
        <label>{tool === 'redact' && <input type="checkbox" checked={!excluded.includes(m.text)} onChange={() => toggle(m.text)} />} <b>{m.text}</b> <small>p.{m.page}: {m.line}</small></label></li>)}</ul></>}
  </div>
}
