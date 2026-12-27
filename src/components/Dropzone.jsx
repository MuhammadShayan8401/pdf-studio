import { useRef, useState } from 'react'
import Camera from './Camera.jsx'
import Icon from './Icon.jsx'

export default function Dropzone({ accept, multiple, camera, hideList, files, onFiles }) {
  const [dragged, setDragged] = useState(null)
  const same = (a, b) => a.name === b.name && a.size === b.size && a.lastModified === b.lastModified
  const add = list => onFiles(multiple ? [...files, ...list.filter(f => !files.some(x => same(x, f)))] : list)
  const move = (from, to) => {
    if (from === null || to < 0 || to >= files.length) return
    const next = [...files]
    next.splice(to, 0, ...next.splice(from, 1))
    onFiles(next)
  }
  const all = useRef(files), latest = useRef(null)
  all.current = files
  latest.current = list => { all.current = [...all.current, ...list]; onFiles(all.current) }
  return <>
    <label className="drop" onDragOver={e => e.preventDefault()} onDrop={e => { e.preventDefault(); if (e.dataTransfer.files.length) add([...e.dataTransfer.files]) }}>
      <input type="file" accept={accept} multiple={multiple} onChange={e => { add([...e.target.files]); e.target.value = '' }} />
      <Icon name="upload" size={28} />
      <span>{multiple ? 'Choose files or drop them here' : 'Choose a file or drop it here'}</span>
    </label>
    {camera && <Camera onShot={file => latest.current([file])} />}
    {!hideList && files.length > 0 && <ul className="files">{files.map((f, i) => <li key={`${f.name}-${i}`} draggable={files.length > 1}
      onDragStart={() => setDragged(i)} onDragEnd={() => setDragged(null)} onDragOver={e => e.preventDefault()} onDrop={e => { e.preventDefault(); move(dragged, i) }}>
      <span>{files.length > 1 ? `${i + 1}. ` : ''}{f.name}</span>
      <span className="actions">
        {files.length > 1 && <><button aria-label={`Move ${f.name} up`} disabled={!i} onClick={() => move(i, i - 1)}>↑</button>
          <button aria-label={`Move ${f.name} down`} disabled={i === files.length - 1} onClick={() => move(i, i + 1)}>↓</button></>}
        <button aria-label={`Remove ${f.name}`} onClick={() => onFiles(files.filter((_, n) => n !== i))}>Remove</button>
      </span>
    </li>)}</ul>}
  </>
}
