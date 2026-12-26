import { useState } from 'react'
import Icon from './Icon.jsx'
import { COLORS } from '../config/tools.js'

export default function Home({ groups, items }) {
  const all = { ...groups, 'Office to PDF': items.filter(i => i.href?.startsWith('/office')).map(i => i.key), 'For AI apps': ['ai-connect'] }
  const [filter, setFilter] = useState('All')
  return <div className="home">
    <h1>All tools</h1>
    <p className="lead">{items.length} tools. Pick a category or use the search bar.</p>
    <div className="chips" role="group" aria-label="Category">
      {['All', ...Object.keys(all)].map(c => <button key={c} aria-pressed={filter === c} style={{ '--c': COLORS[c] }} onClick={() => setFilter(c)}>{c}</button>)}
    </div>
    {Object.entries(all).filter(([group]) => filter === 'All' || filter === group).map(([group, keys]) => <section key={group} style={{ '--c': COLORS[group] }}>
      <h2>{group}</h2>
      <div className="cards">
        {keys.map(k => {
          const t = items.find(i => i.key === k)
          return <a key={k} className="card" href={t.href ?? `#${k}`}><i><Icon name={k} size={20} /></i><span><b>{t.name}</b><small>{t.help}</small></span></a>
        })}
      </div>
    </section>)}
  </div>
}
