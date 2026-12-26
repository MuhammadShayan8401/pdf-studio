import { useEffect, useState } from 'react'
import { process } from '../services/client.js'

const size = n => n > 1048576 ? `${(n / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`

function Card({ file, onRemove }) {
  const [info, setInfo] = useState({})
  useEffect(() => {
    let stale = false, url
    const show = (blob, pages) => { if (!stale) { url = URL.createObjectURL(blob); setInfo({ url, pages }) } }
    if (file.type.startsWith('image/')) show(file)
    else if (/\.pdf$/i.test(file.name)) file.arrayBuffer().then(b => process({ tool: 'info', files: [{ bytes: new Uint8Array(b) }] }))
      .then(r => show(new Blob([r.thumb], { type: 'image/jpeg' }), r.pages)).catch(e => { if (!stale) setInfo({ note: e.message }) })
    return () => { stale = true; URL.revokeObjectURL(url) }
  }, [file])
  return <li>
    <div className="thumb">{info.url ? <img src={info.url} alt="" /> : <span>{file.name.split('.').pop().toUpperCase()}</span>}</div>
    <b>{file.name}</b>
    <small>{size(file.size)}{info.pages ? ` · ${info.pages} page${info.pages > 1 ? 's' : ''}` : ''}{info.note ? ` · ${info.note}` : ''}</small>
    <button onClick={onRemove}>Remove</button>
  </li>
}

export default function FileCards({ files, onFiles }) {
  return <ul className="filecards">{files.map((f, i) => <Card key={`${f.name}-${f.size}-${f.lastModified}-${i}`} file={f} onRemove={() => onFiles(files.filter((_, n) => n !== i))} />)}</ul>
}
