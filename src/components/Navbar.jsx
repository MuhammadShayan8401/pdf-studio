import { useEffect, useRef, useState } from 'react'
import Icon from './Icon.jsx'
import { onArrows } from './arrows.js'
import { COLORS, ITEMS, MENU, OFFICE, headOf, menuName } from '../config/tools.js'

// main headings, each with its tools
const link = key => ({ key, name: menuName(key), href: `#${key}` })
const SECTIONS = Object.entries(MENU).map(([title, keys]) => [title, keys.map(link)])
SECTIONS.splice(SECTIONS.findIndex(([t]) => t === 'Convert') + 1, 0, ['Office to PDF', OFFICE])
SECTIONS.find(([t]) => t === 'AI')[1].push(ITEMS.find(i => i.key === 'ai-connect'))

export default function Navbar({ current, onPick }) {
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState(null) // heading whose dropdown is showing
  const [mobile, setMobile] = useState(false)
  const [focused, setFocused] = useState(false)
  const bar = useRef(null), input = useRef(null), timer = useRef(null)
  // with a mouse on a wide screen, menus open on hover; touch and keyboard keep using click
  const hovers = () => matchMedia('(hover: hover) and (min-width: 1181px)').matches
  const enter = title => e => { if (e.pointerType !== 'mouse' || !hovers()) return; clearTimeout(timer.current); setFocused(false); setOpen(title) }
  const leave = e => { if (e.pointerType !== 'mouse' || !hovers()) return; timer.current = setTimeout(() => setOpen(null), 160) }
  const q = query.trim().toLowerCase()
  const found = q ? ITEMS.filter(t => `${t.name} ${t.key} ${t.words ?? ''}`.toLowerCase().includes(q)).slice(0, 8) : []
  const close = () => { setOpen(null); setMobile(false); setQuery(''); setFocused(false) }
  const choose = t => { close(); input.current.blur(); t.href ? location.assign(t.href) : onPick(t.key) }

  useEffect(() => {
    const keys = e => {
      if (e.key === 'Escape') { close(); input.current.blur() }
      if (e.key === '/' && !/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) { e.preventDefault(); input.current.focus() }
    }
    const outside = e => { if (!bar.current.contains(e.target)) close() }
    window.addEventListener('keydown', keys)
    window.addEventListener('pointerdown', outside)
    return () => { window.removeEventListener('keydown', keys); window.removeEventListener('pointerdown', outside) }
  }, [])

  return <header className="top" ref={bar}>
    <a className="brand" href="#home" onClick={close}><img src="/favicon.svg" alt="" width="34" height="34" /><span>PDF Studio</span></a>
    <button className="burger" aria-label={mobile ? 'Close menu' : 'Open menu'} aria-expanded={mobile} onClick={() => { setMobile(!mobile); setOpen(null) }}><Icon name={mobile ? 'close' : 'menu'} size={22} /></button>
    <nav aria-label="Tools" className={mobile ? 'show' : ''}>
      {SECTIONS.map(([title, items]) => <div key={title} className="group" onPointerEnter={enter(title)} onPointerLeave={leave} style={{ '--c': COLORS[title] }} onKeyDown={e => { if (e.key === 'ArrowDown' && open !== title) { e.preventDefault(); setOpen(title) } else if (open === title) onArrows(e) }}>
        <button aria-expanded={open === title} className={items.some(i => i.key === headOf(current)) ? 'current' : ''} onClick={e => setOpen(open === title && !(e.detail && hovers()) ? null : title)}>{title}</button>
        {open === title && <div className="drop-menu">
          {items.map(i => <a key={i.key} href={i.href} onClick={close} aria-current={i.key === headOf(current) ? 'page' : undefined}><Icon name={i.key} />{i.name}</a>)}
        </div>}
      </div>)}
      <div className="drawer-links"><a href="#tools" onClick={close}>All tools</a><a href="#history" onClick={close}>History</a><a href="#about" onClick={close}>About</a></div>
    </nav>
    <a className="about-link" href="#history" onClick={close}>History</a>
    <a className="about-link" href="#about" onClick={close}>About</a>
    <div className="searchbox" onKeyDown={onArrows} onBlur={e => { if (!e.currentTarget.contains(e.relatedTarget)) setFocused(false) }}>
      <label className="search"><Icon name="search" size={16} />
        <input ref={input} type="search" placeholder="Search  ( / )" aria-label="Search tools" value={query} onFocus={() => { setOpen(null); setFocused(true) }} onChange={e => { setFocused(true); setQuery(e.target.value) }}
          onKeyDown={e => { if (e.key === 'Enter' && found[0]) choose(found[0]) }} />
      </label>
      {focused && <div className="results">
        {found.map(t => <button key={t.key} onClick={() => choose(t)}><Icon name={t.key} />{t.name}</button>)}
        {q && !found.length && <p>No tool matches “{query}”.</p>}
        <a className="all-link" href="#tools" onClick={() => { close(); input.current.blur() }}>Show all tools <span aria-hidden="true">→</span></a>
      </div>}
    </div>
  </header>
}
