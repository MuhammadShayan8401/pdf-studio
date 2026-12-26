import { useEffect, useState } from 'react'
import { download, process } from './lib.js'
import { clearBackground, editImage } from './image.js'

export default function Editor({ file }) {
  const [bytes, setBytes] = useState(null)
  const [page, setPage] = useState(0)
  const [view, setView] = useState(null)
  const [mode, setMode] = useState('text')
  const [text, setText] = useState('')
  const [image, setImage] = useState(null)
  const [clear, setClear] = useState(true)
  const [items, setItems] = useState([])
  const [start, setStart] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    setItems([]); setPage(0); setView(null); setBytes(null)
    file.arrayBuffer().then(b => setBytes(new Uint8Array(b)))
  }, [file])

  useEffect(() => {
    if (!bytes) return
    let url, stale = false
    process({ tool: 'render', files: [{ bytes }], options: { page } }).then(r => {
      if (stale) return
      url = URL.createObjectURL(new Blob([r.png], { type: 'image/png' }))
      setView({ url, count: r.count })
    }).catch(e => setError(e.message))
    return () => { stale = true; URL.revokeObjectURL(url) }
  }, [bytes, page])

  const point = e => {
    const r = e.currentTarget.getBoundingClientRect()
    return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height].map(v => Math.min(1, Math.max(0, v)))
  }
  async function finish(e) {
    if (!start) return
    const [x, y] = point(e), [sx, sy] = start
    setStart(null)
    if (mode === 'text' && !text) return setError('Type the text first, then drag a box.')
    if (mode === 'image' && !image) return setError('Choose a signature or image first.')
    const w = Math.abs(x - sx), h = Math.abs(y - sy)
    if (w < 0.01 || h < 0.01) return setError('Drag to draw a box.')
    setError('')
    try {
      const picture = mode === 'image' && clear ? await editImage(image, clearBackground) : image
      setItems(list => [...list, { page, type: mode, x: Math.min(x, sx), y: Math.min(y, sy), w, h, text, image: picture }])
    } catch { setError('That image couldn’t be read.') }
  }
  async function save() {
    try {
      const data = await process({ tool: 'edit', files: [{ bytes }], options: { items } })
      download({ name: file.name.replace(/\.pdf$/i, '-edited.pdf'), data })
      setError('')
    } catch (e) { setError(e.message) }
  }

  return <div className="field">
    <div className="bar">
      <select aria-label="Edit type" value={mode} onChange={e => setMode(e.target.value)}>
        <option value="text">Add text</option><option value="image">Signature or image</option>
        <option value="highlight">Highlight</option><option value="white">Cover (hides, doesn’t delete)</option>
      </select>
      {mode === 'text' && <input placeholder="Text to add" value={text} onChange={e => setText(e.target.value)} />}
      {mode === 'image' && <input type="file" accept="image/png,image/jpeg" onChange={async e => e.target.files[0] && setImage(new Uint8Array(await e.target.files[0].arrayBuffer()))} />}
      {mode === 'image' && <label><input type="checkbox" checked={clear} onChange={e => setClear(e.target.checked)} /> Remove white background</label>}
    </div>
    {view && <>
      <div className="page" onPointerDown={e => { e.currentTarget.setPointerCapture(e.pointerId); setStart(point(e)) }} onPointerUp={finish}>
        <img src={view.url} alt={`Page ${page + 1}`} draggable="false" />
        {items.filter(i => i.page === page).map((i, n) =>
          <span key={n} className={`box ${i.type}`} style={{ left: `${i.x * 100}%`, top: `${i.y * 100}%`, width: `${i.w * 100}%`, height: `${i.h * 100}%` }}>{i.type === 'text' ? i.text : i.type === 'image' ? 'Image' : ''}</span>)}
      </div>
      <div className="bar">
        <button disabled={!page} onClick={() => setPage(page - 1)}>Previous</button>
        <span>Page {page + 1} of {view.count}</span>
        <button disabled={page + 1 >= view.count} onClick={() => setPage(page + 1)}>Next</button>
        <button disabled={!items.length} onClick={() => setItems(items.slice(0, -1))}>Undo</button>
        <button className="go" disabled={!items.length} onClick={save}>Save PDF</button>
      </div>
    </>}
    <p role="alert" className="error">{error}</p>
  </div>
}
