import { useState } from 'react'
import Icon from './Icon.jsx'
import { download } from '../services/client.js'
import { historyOn, readHistory, setHistoryOn, writeHistory } from '../services/history.js'

const FILTERS = [['all', 'Everything'], ['ai', 'AI chats'], ['tool', 'Tool activity']]
const text = e => [`${new Date(e.time).toLocaleString()} · ${e.title}`, e.files?.length && `Files: ${e.files.join(', ')}`, e.q && `You: ${e.q}`, e.a && `AI: ${e.a}`, e.outputs?.length && `Result: ${e.outputs.join(', ')}`].filter(Boolean).join('\n')

export default function HistoryPage() {
  const [list, setList] = useState(readHistory)
  const [on, setOn] = useState(historyOn)
  const [filter, setFilter] = useState('all')
  const [query, setQuery] = useState('')
  const save = next => { writeHistory(next); setList(next) }
  const shown = list.filter(e => (filter === 'all' || e.kind === filter) && text(e).toLowerCase().includes(query.trim().toLowerCase()))

  return <main className="history-page">
    <h1>History</h1>
    <p className="lead">Your AI chats and tool activity, saved only in this browser. Clear it on a shared computer.</p>
    <div className="bar">
      {FILTERS.map(([key, label]) => <button key={key} aria-pressed={filter === key} onClick={() => setFilter(key)}>{label}</button>)}
      <input placeholder="Search history" aria-label="Search history" value={query} onChange={e => setQuery(e.target.value)} />
    </div>
    <div className="bar">
      <label><input type="checkbox" checked={on} onChange={e => { setHistoryOn(e.target.checked); setOn(e.target.checked) }} /> Save new history</label>
      <button disabled={!shown.length} onClick={() => download({ name: 'pdf-studio-history.txt', data: shown.map(text).join('\n\n---\n\n') })}>Export</button>
      <button disabled={!list.length} onClick={() => save([])}>Clear all</button>
    </div>
    {!shown.length && <p className="hint">{list.length ? 'Nothing matches.' : 'Nothing yet. Use a tool or ask the AI and it will appear here.'}</p>}
    {shown.map(e => <article key={e.id} className="entry">
      <header><i><Icon name={e.tool} /></i><div><b>{e.title}</b><small>{new Date(e.time).toLocaleString()}{e.files?.length ? ` · ${e.files.join(', ')}` : ''}</small></div></header>
      {e.a ? <details><summary dir="auto">{e.q}</summary><div className="answer" dir="auto">{e.a}</div></details>
        : <p>{e.outputs?.length ? `Created ${e.outputs.join(', ')}` : e.q}</p>}
      <div className="bar">
        <a href={e.href ?? `#${e.tool}`}>Open tool</a>
        {e.a && <button onClick={() => navigator.clipboard.writeText(e.a)}>Copy answer</button>}
        <button onClick={() => save(list.filter(x => x.id !== e.id))}>Delete</button>
      </div>
    </article>)}
  </main>
}
