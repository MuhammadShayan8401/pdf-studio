import { useEffect, useState } from 'react'
import { process } from '../services/client.js'

export default function Preview({ file }) {
  const [urls, setUrls] = useState([])
  const [open, setOpen] = useState(false)
  useEffect(() => {
    if (!open) return
    let stale = false, made = []
    file.arrayBuffer().then(b => process({ tool: 'thumbs', files: [{ bytes: new Uint8Array(b) }] })).then(list => {
      if (stale) return
      made = list.map(jpg => URL.createObjectURL(new Blob([jpg], { type: 'image/jpeg' })))
      setUrls(made)
    }).catch(() => {}) // a locked file has no preview
    return () => { stale = true; made.forEach(URL.revokeObjectURL); setUrls([]) }
  }, [file, open])
  return <div className="field">
    <button onClick={() => setOpen(!open)}>{open ? 'Hide preview' : 'Preview pages'}</button>
    {open && <div className="thumbs preview">{urls.map((u, i) => <figure key={u}><img src={u} alt={`Page ${i + 1}`} /><figcaption>{i + 1}</figcaption></figure>)}</div>}
  </div>
}
