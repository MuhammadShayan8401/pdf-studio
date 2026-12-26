import { useRef, useState } from 'react'
import { process } from '../services/client.js'
import { clearBackground, editImage } from '../services/image.js'

const load = () => { try { return JSON.parse(localStorage.getItem('signatures')) || [] } catch { return [] } }
const toUrl = blob => new Promise(done => { const r = new FileReader(); r.onload = () => done(r.result); r.readAsDataURL(blob) })

export default function SignPanel({ bytes, model, page, onChange, onError }) {
  const [saved, setSaved] = useState(load)
  const [chosen, setChosen] = useState(0)
  const [size, setSize] = useState(25)
  const pad = useRef(null), drawing = useRef(false)

  const keep = list => {
    setSaved(list); setChosen(0)
    try { localStorage.setItem('signatures', JSON.stringify(list)) } catch { onError('This browser couldn’t save the signature. It will be lost on reload.') }
  }
  const point = e => { const r = pad.current.getBoundingClientRect(); return [(e.clientX - r.left) * pad.current.width / r.width, (e.clientY - r.top) * pad.current.height / r.height] }
  const stroke = (e, start) => {
    const g = pad.current.getContext('2d')
    if (start) { drawing.current = true; pad.current.setPointerCapture(e.pointerId); g.lineWidth = 3; g.lineCap = 'round'; g.beginPath(); g.moveTo(...point(e)) }
    else if (drawing.current) { g.lineTo(...point(e)); g.stroke() }
  }
  const clear = () => pad.current.getContext('2d').clearRect(0, 0, pad.current.width, pad.current.height)
  async function upload(e) {
    const file = e.target.files[0]
    e.target.value = ''
    if (!file) return
    try {
      const png = await editImage(new Uint8Array(await file.arrayBuffer()), clearBackground)
      keep([await toUrl(new Blob([png], { type: 'image/png' })), ...saved].slice(0, 4))
    } catch { onError('That image couldn’t be read.') }
  }
  async function place(e) {
    const url = saved[chosen]
    if (!url) return onError('Draw or upload a signature first.')
    const r = e.currentTarget.getBoundingClientRect()
    const x = (e.clientX - r.left) / r.width * model.pw, y = (e.clientY - r.top) / r.height * model.ph
    const image = await createImageBitmap(await (await fetch(url)).blob())
    const w = model.pw * size / 100, h = w * image.height / image.width
    try {
      const out = await process({ tool: 'apply', files: [{ bytes }], options: { page, edits: [{ type: 'image', rect: [x - w / 2, y - h / 2, x + w / 2, y + h / 2], data: url }] } })
      onChange(out.data, `Signed page ${page + 1}.`)
    } catch (err) { onError(err.message) }
  }

  return <>
    <canvas ref={pad} className="pad" width="500" height="160" aria-label="Draw your signature" onPointerDown={e => stroke(e, true)} onPointerMove={e => stroke(e)} onPointerUp={() => { drawing.current = false }} />
    <div className="bar">
      <button onClick={() => { keep([pad.current.toDataURL(), ...saved].slice(0, 4)); clear() }}>Save drawing</button>
      <button onClick={clear}>Clear</button>
      <label>Or upload <input type="file" accept="image/*" onChange={upload} /></label>
    </div>
    <div className="bar">{saved.map((url, i) => <button key={url.slice(-24) + i} aria-pressed={i === chosen} onClick={() => setChosen(i)}><img src={url} alt={`Signature ${i + 1}`} height="36" /></button>)}
      {saved.length > 0 && <button onClick={() => keep(saved.filter((_, i) => i !== chosen))}>Delete selected</button>}</div>
    <small>Signatures are saved in this browser. Don’t save them on a shared computer.</small>
    <label className="field">Width, % of page <input type="range" min="10" max="60" value={size} onChange={e => setSize(+e.target.value)} /></label>
    {model && <><p>Click the page where the signature should go.</p><img className="signpage" src={model.img} alt={`Page ${page + 1}`} onClick={place} /></>}
  </>
}
