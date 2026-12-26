import { useEffect, useState } from 'react'
import { process } from '../services/client.js'

export default function PagesPanel({ bytes, onChange, onError }) {
  const [pages, setPages] = useState([])
  const [picked, setPicked] = useState(new Set())

  useEffect(() => {
    let stale = false, urls = []
    setPicked(new Set())
    process({ tool: 'thumbs', files: [{ bytes }] }).then(list => {
      if (stale) return
      urls = list.map(jpg => URL.createObjectURL(new Blob([jpg], { type: 'image/jpeg' })))
      setPages(urls)
    }).catch(e => onError(e.message))
    return () => { stale = true; urls.forEach(URL.revokeObjectURL) }
  }, [bytes])

  const run = async (job) => { try { onChange(await process(job)) } catch (e) { onError(e.message) } }
  const all = pages.map((_, i) => ({ i, turn: 0 }))
  const arrange = plan => run({ tool: 'arrange', files: [{ bytes }], options: { plan } })
  const toggle = i => setPicked(s => { const n = new Set(s); n.has(i) ? n.delete(i) : n.add(i); return n })
  function move(step) {
    const plan = [...all], order = [...picked].sort((a, b) => step < 0 ? a - b : b - a)
    for (const i of order) {
      const at = plan.findIndex(p => p.i === i), to = at + step
      if (to >= 0 && to < plan.length && !picked.has(plan[to].i)) [plan[at], plan[to]] = [plan[to], plan[at]]
    }
    arrange(plan)
  }
  async function add(e) {
    const others = await Promise.all([...e.target.files].map(async f => new Uint8Array(await f.arrayBuffer())))
    e.target.value = ''
    if (others.length) run({ tool: 'append', files: [{ bytes }], options: { others } })
  }
  const none = !picked.size

  return <>
    <div className="bar">
      <button onClick={() => setPicked(new Set(picked.size === pages.length ? [] : pages.keys()))}>Select all</button>
      <button disabled={none} onClick={() => arrange(all.map(p => picked.has(p.i) ? { ...p, turn: -90 } : p))}>Rotate left</button>
      <button disabled={none} onClick={() => arrange(all.map(p => picked.has(p.i) ? { ...p, turn: 90 } : p))}>Rotate right</button>
      <button disabled={none} onClick={() => move(-1)}>Move earlier</button>
      <button disabled={none} onClick={() => move(1)}>Move later</button>
      <button disabled={none} onClick={() => arrange(all.filter(p => !picked.has(p.i)))}>Delete</button>
      <button disabled={none} onClick={() => arrange(all.filter(p => picked.has(p.i)))}>Keep only</button>
      <button onClick={() => run({ tool: 'insert', files: [{ bytes }], options: { after: none ? pages.length : Math.max(...picked) + 1 } })}>Insert blank</button>
      <label>Append PDFs <input type="file" accept=".pdf" multiple onChange={add} /></label>
    </div>
    <div className="thumbs">{pages.map((url, i) => <button key={url} aria-pressed={picked.has(i)} onClick={() => toggle(i)}>
      <img src={url} alt="" /><span>Page {i + 1}</span></button>)}</div>
  </>
}
