import { useState } from 'react'
import Icon from './Icon.jsx'
import { MENU, OFFICE, headOf, menuName } from '../config/tools.js'

export default function Sidebar({ current }) {
  const [open, setOpen] = useState(false)
  return <nav aria-label="Tools" className={open ? 'open' : ''}>
    <button className="menu" aria-expanded={open} onClick={() => setOpen(!open)}>{open ? 'Hide tools' : 'All tools'}</button>
    <div className="list">
      {Object.entries(MENU).map(([group, keys]) => {
        const active = keys.includes(headOf(current)) // only the current category starts open
        return <details key={`${group}-${active}`} open={active}>
          <summary>{group}</summary>
          {keys.map(k => <a key={k} href={`#${k}`} onClick={() => setOpen(false)} aria-current={k === headOf(current) ? 'page' : undefined}><Icon name={k} />{menuName(k)}</a>)}
        </details>
      })}
      <details><summary>Office to PDF</summary>{OFFICE.map(t => <a key={t.key} href={t.href}><Icon name={t.key} />{t.name}</a>)}</details>
    </div>
  </nav>
}
