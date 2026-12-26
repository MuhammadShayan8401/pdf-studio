import { download } from '../services/client.js'

export default function History({ items, onEdit }) {
  if (!items.length) return null
  return <section className="history">
    <h3>Results this session</h3>
    <ul className="files">{items.map((f, i) => <li key={i}><span>{f.name}</span><span className="actions">
      <button onClick={() => download(f)}>Download</button>
      {f.name.endsWith('.pdf') && <button onClick={() => onEdit(f)}>Edit this PDF</button>}
    </span></li>)}</ul>
  </section>
}
