import { useEffect, useMemo, useState } from 'react'
import Preview from './Preview.jsx'
import Icon from '../components/Icon.jsx'
import { download, process } from '../services/client.js'

const size = n => n > 1048576 ? `${(n / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`

export default function Result({ files, source, onEdit, onReset }) {
  const [compare, setCompare] = useState(false)
  const [pages, setPages] = useState(0)
  const single = files.length === 1 && files[0].name.endsWith('.pdf')
  const after = useMemo(() => single && new File([files[0].data], files[0].name, { type: 'application/pdf' }), [files])
  useEffect(() => {
    setPages(0)
    if (single) process({ tool: 'info', files: [{ bytes: files[0].data }] }).then(r => setPages(r.pages)).catch(() => {}) // locked files hide their count
  }, [files])
  return <section className="result" aria-label="Result">
    {files.map(f => <div key={f.name} className="result-file"><Icon name="logo" size={28} /><div><b>{f.name}</b><small>{size(f.data.length)}{pages ? ` · ${pages} page${pages > 1 ? 's' : ''}` : ''}</small></div></div>)}
    <button className="go big" onClick={() => files.forEach(download)}>Download</button>
    <div className="bar">
      {single && source && <button onClick={() => setCompare(!compare)}>{compare ? 'Hide comparison' : 'Before and after'}</button>}
      {single && <button onClick={() => onEdit(files[0])}>Edit this PDF</button>}
      <button onClick={onReset}>Start over</button>
    </div>
    {compare && <div className="sides"><div><h3>Before</h3><Preview file={source} /></div><div><h3>After</h3><Preview file={after} /></div></div>}
  </section>
}
