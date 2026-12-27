// State for one tool run: add files → set options → run → result
import { useEffect, useRef, useState } from 'react'
import { DEFAULTS, TOOLS, isAi } from '../config/tools.js'
import { record } from '../services/history.js'
import { cancel, download, process } from '../services/client.js'
import { readFiles, runTool, textOf } from '../services/runners.js'

export function useTool(tool, files, model) {
  const [options, setOptions] = useState({ ...DEFAULTS, model })
  const [status, setStatus] = useState({ state: 'idle' })
  const [turns, setTurns] = useState([])
  const [form, setForm] = useState(null)
  const alive = useRef(true) // ignore results after the person leaves the tool
  useEffect(() => { alive.current = true; return () => { alive.current = false } }, [])

  const report = next => { if (alive.current) setStatus(next) }
  const fail = e => report({ state: 'error', message: e.message })
  const set = (key, value) => setOptions(o => ({ ...o, [key]: value }))

  useEffect(() => {
    let stale = false
    setStatus({ state: 'idle' }); setTurns([]); setForm(null); set('values', undefined)
    if (tool === 'forms' && files.length)
      readFiles(files.slice(0, 1)).then(input => process({ tool: 'fields', files: input, options: {} }))
        .then(found => { if (stale) return; setForm(found); if (!found.length) fail(new Error('This PDF has no fillable fields.')) })
        .catch(e => { if (!stale) fail(e) })
    return () => { stale = true }
  }, [files])

  const job = useRef(0) // a cancelled run must not show results
  const stop = () => { job.current++; cancel(); report({ state: 'idle', message: 'Cancelled.' }) }

  async function run() {
    const mine = ++job.current
    report({ state: 'busy' })
    try {
      const result = await runTool(tool, files, options, turns, message => { if (mine === job.current) report({ state: 'busy', message }) })
      if (!alive.current || mine !== job.current) return
      // a single PDF waits for you to check it; everything else downloads at once
      const hold = result.files?.length === 1 && result.files[0].name.endsWith('.pdf')
      if (!hold) result.files?.forEach(download)
      record({ tool, title: TOOLS[tool][0], kind: isAi(tool) ? 'ai' : 'tool', files: files.map(f => f.name), outputs: result.files?.map(f => f.name),
        q: result.turn && (tool === 'ask' ? result.turn.q : [TOOLS[tool][0], tool === 'summarise' && options.style, ['summarise', 'translate', 'quiz'].includes(tool) && options.target].filter(Boolean).join(', ')),
        a: result.turn?.a })
      if (result.turn) setTurns(t => tool === 'ask' ? [...t, result.turn] : [result.turn])
      report({ state: 'done', files: result.files, message: [result.files && `${hold ? 'Ready:' : 'Downloaded'} ${result.files[0].name}.`, result.message].filter(Boolean).join(' ') })
    } catch (e) { if (mine === job.current) fail(e) }
  }

  async function suggest() {
    report({ state: 'busy', message: 'Asking AI…' })
    try {
      const [input] = await readFiles(files.slice(0, 1))
      const { suggestRedactions } = await import('../services/ai.js')
      const found = await suggestRedactions(await textOf(input), options)
      if (!alive.current) return
      set('terms', found.join('\n'))
      report({ state: 'done', message: `${found.length} suggestions added. Review the list before redacting; AI can miss things.` })
    } catch (e) { fail(e) }
  }

  return { options, set, status, turns, form, run, stop, suggest }
}
