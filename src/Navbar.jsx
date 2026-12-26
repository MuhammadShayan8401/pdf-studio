import { useState } from 'react'
import Icon from './Icon.jsx'

export default function Navbar({ items, onPick }) {
  const [query, setQuery] = useState('')
  const q = query.trim().toLowerCase()
  const found = q ? items.filter(t => `${t.name} ${t.key} ${t.words ?? ''}`.toLowerCase().includes(q)).slice(0, 8) : []
  const choose = t => { setQuery(''); t.href ? location.assign(t.href) : onPick(t.key) }
  return <header className="top">
    <a className="brand" href="#home"><Icon name="logo" size={24} /><span>PDF Studio</span></a>
    <div className="searchbox">
      <label className="search"><Icon name="search" size={16} />
        <input type="search" placeholder="Search tools" aria-label="Search tools" value={query} onChange={e => setQuery(e.target.value)}
          onKeyDown={e => { if (e.key === 'Enter' && found[0]) choose(found[0]); if (e.key === 'Escape') setQuery('') }} />
      </label>
      {q && <div className="results">
        {found.map(t => <button key={t.key} onClick={() => choose(t)}><Icon name={t.key} />{t.name}</button>)}
        {!found.length && <p>No tool matches “{query}”.</p>}
      </div>}
    </div>
    <div className="links"><a href="#home">Home</a><a href="#editor">Editor</a><a href="/office/index.html">Office to PDF</a></div>
  </header>
}
