import Icon from './Icon.jsx'

export default function Home({ groups, items }) {
  return <main className="home">
    <h2>Work with PDFs in your browser</h2>
    <p>Organise, edit, convert and secure documents. Files are processed on your device; AI tools send document text to Google.</p>
    {Object.entries(groups).map(([group, keys]) => <section key={group}>
      <h3>{group}</h3>
      <div className="cards">
        {[...keys, ...(group === 'Convert' ? ['office'] : [])].map(k => {
          const t = items.find(i => i.key === k)
          return <a key={k} className="card" href={t.href ?? `#${k}`}><i><Icon name={k} size={20} /></i><span><b>{t.name}</b><small>{t.help}</small></span></a>
        })}
      </div>
    </section>)}
  </main>
}
