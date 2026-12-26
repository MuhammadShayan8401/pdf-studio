import { useState } from 'react'
import Field from '../components/Field.jsx'
import { process } from '../services/client.js'

export default function MarkupPanel({ bytes, onChange, onError }) {
  const [o, setO] = useState({ term: '', kind: 'Highlight', color: '#ffe500', matchCase: false })
  const set = key => value => setO(v => ({ ...v, [key]: value }))
  async function apply() {
    try {
      const r = await process({ tool: 'markup', files: [{ bytes }], options: o })
      onChange(r.data, `Marked ${r.count} match(es).`)
    } catch (e) { onError(e.message) }
  }
  return <>
    <Field label="Find every match of" value={o.term} onChange={set('term')} />
    <Field label="Style" value={o.kind} onChange={set('kind')} choices={[['Highlight', 'Highlight'], ['Underline', 'Underline'], ['StrikeOut', 'Strike out']]} />
    <Field label="Colour" type="color" value={o.color} onChange={set('color')} />
    <Field label="Match capitals" type="check" value={o.matchCase} onChange={set('matchCase')} />
    <button className="go" onClick={apply}>Mark all matches</button>
  </>
}
