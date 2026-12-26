import { useState } from 'react'
import { STEPS } from '../services/workflow.js'

const load = () => { try { return JSON.parse(localStorage.getItem('workflows')) || [] } catch { return [] } }

export default function Workflow({ options, set }) {
  const [saved, setSaved] = useState(load)
  const [name, setName] = useState('')
  const steps = options.steps ?? []
  const keep = list => { setSaved(list); try { localStorage.setItem('workflows', JSON.stringify(list)) } catch {} }
  return <div className="field">
    <div className="bar">{Object.entries(STEPS).map(([k, label]) => <button key={k} onClick={() => set('steps', [...steps, k])}>+ {label}</button>)}</div>
    {steps.length > 0 && <div className="bar">{steps.map((k, i) => <button key={i} title="Remove step" onClick={() => set('steps', steps.filter((_, n) => n !== i))}>{i + 1}. {STEPS[k]} ×</button>)}</div>}
    {steps.includes('watermark') && <label className="field">Watermark text<input value={options.text ?? ''} onChange={e => set('text', e.target.value)} /></label>}
    {steps.includes('protect') && <label className="field">Password (never saved)<input type="password" value={options.password ?? ''} onChange={e => set('password', e.target.value)} /></label>}
    <div className="bar">
      <input placeholder="Name this workflow" value={name} onChange={e => setName(e.target.value)} />
      <button disabled={!name.trim() || !steps.length} onClick={() => { keep([...saved.filter(w => w.name !== name), { name, steps, text: options.text }]); setName('') }}>Save</button>
    </div>
    {saved.map(w => <div key={w.name} className="bar"><button onClick={() => { set('steps', w.steps); set('text', w.text) }}>Use “{w.name}”</button><button onClick={() => keep(saved.filter(s => s !== w))}>Delete</button></div>)}
  </div>
}
