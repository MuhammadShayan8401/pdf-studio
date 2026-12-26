import { useEffect, useState } from 'react'
import { process } from '../services/client.js'

const parse = text => String(text ?? '').split(',').flatMap(part => {
  const [a, b = a] = part.split('-').map(Number)
  return a > 0 && b >= a && b - a < 2000 ? Array.from({ length: b - a + 1 }, (_, i) => a + i) : a > 0 && b > 0 && b < a ? Array.from({ length: a - b + 1 }, (_, i) => a - i) : []
})
const ranges = list => list.sort((a, b) => a - b).reduce((out, n) => {
  const last = out.at(-1)
  if (last && n === last[1] + 1) last[1] = n
  else out.push([n, n])
  return out
}, []).map(([a, b]) => a === b ? a : `${a}-${b}`).join(',')

export default function PagePicker({ file, label, value, ordered, onChange }) {
  const [urls, setUrls] = useState([])
  useEffect(() => {
    let stale = false, made = []
    setUrls([])
    file.arrayBuffer().then(b => process({ tool: 'thumbs', files: [{ bytes: new Uint8Array(b) }] })).then(list => {
      if (!stale) setUrls(made = list.map(j => URL.createObjectURL(new Blob([j], { type: 'image/jpeg' }))))
    }).catch(() => {})
    return () => { stale = true; made.forEach(URL.revokeObjectURL) }
  }, [file])
  const picked = parse(value)
  const toggle = n => {
    const next = picked.includes(n) ? picked.filter(p => p !== n) : [...picked, n]
    onChange(ordered ? next.join(',') : ranges(next))
  }
  return <div>
    <div className="thumbs picker">{urls.map((u, i) => <button key={u} aria-pressed={picked.includes(i + 1)} onClick={() => toggle(i + 1)}>
      <img src={u} alt="" /><span>Page {i + 1}{ordered && picked.includes(i + 1) ? ` → ${picked.indexOf(i + 1) + 1}` : ''}</span></button>)}</div>
    <label className="field">{label}<input value={value ?? ''} placeholder="Click pages above, or type 1,3-5" onChange={e => onChange(e.target.value)} /></label>
  </div>
}
