import Dropzone from '../components/Dropzone.jsx'
import Field from '../components/Field.jsx'
import Icon from '../components/Icon.jsx'
import Editor from './Editor.jsx'
import { useTool } from './useTool.js'
import { TOOLS, PRESETS, FAMILIES, GROUPS, TEMPLATES, headOf, menuName, COLORS, accepts, fits, isAi, takesMany, HINTS, PRIMARY } from '../config/tools.js'
import { download, process } from '../services/client.js'
import { toDocx } from '../services/export.js'
import Quiz from './Quiz.jsx'
import Stage from './Stage.jsx'
import PagePicker from './PagePicker.jsx'
import Review from './Review.jsx'
import Result from './Result.jsx'
import Workflow from './Workflow.jsx'
import CropPhotos from './CropPhotos.jsx'
import NextSteps from './NextSteps.jsx'
import { useEffect, useState } from 'react'

export default function ToolPage({ tool, files, onFiles, model, onModel, onResult, onNext, onEdit, favourite, onFavourite }) {
  const [title, help, fields] = TOOLS[tool]
  const { options, set, status, turns, form, run, stop, suggest } = useTool(tool, files, model)
  const [saved, setSaved] = useState('')
  useEffect(() => { if (!saved) return; const t = setTimeout(() => setSaved(''), 4000); return () => clearTimeout(t) }, [saved])
  const busy = status.state === 'busy'
  const change = (key, value) => { set(key, value); if (key === 'model') onModel(value); if (key === 'template' && TEMPLATES[value]) set('fields', TEMPLATES[value])
    if (key === 'preset') Object.entries(PRESETS[value] ?? {}).forEach(([k, v]) => set(k, v)) }
  const has = files.length > 0
  const pdf = has && /\.pdf$/i.test(files[0].name)
  const staged = pdf && ['watermark', 'number', 'qrcode', 'resize', 'rotate', 'crop'].includes(tool)
  const pageField = fields.find(f => f[0] === 'pages')
  const primary = PRIMARY[tool] ?? fields.filter(f => f[0] !== 'pages').slice(0, 3).map(f => f[0])
  const input = ([key, label, type]) => <Field key={key} label={label} type={type} value={options[key]} onChange={v => change(key, v)} />
  const picker = pageField && pdf && <PagePicker file={files[0]} label={pageField[1]} value={options.pages} ordered={tool === 'organise'} onChange={v => set('pages', v)} />
  const rest = fields.filter(f => f[0] !== 'pages' && !primary.includes(f[0]))
  useEffect(() => { if (status.files) onResult(status.files) }, [status.files])

  return <main style={{ '--c': COLORS[Object.keys(GROUPS).find(g => GROUPS[g].includes(headOf(tool)))] }} className={tool === 'editor' ? 'wide' : has ? 'tool' : ''}>
    <p className="crumbs"><a href="#tools">All tools</a> / {Object.keys(GROUPS).find(g => GROUPS[g].includes(headOf(tool)))}</p>
    <header className="head"><i><Icon name={tool} size={22} /></i><div><h2>{menuName(headOf(tool))}</h2><p>{help}</p></div>
      <button className="star" aria-pressed={favourite} title={favourite ? 'Remove from favourites' : 'Add to favourites'} onClick={() => { onFavourite(); setSaved(favourite ? 'Removed from favourites.' : 'Added to favourites.') }}><Icon name="star" /><span>{favourite ? 'Favourited' : 'Favourite'}</span></button></header>
    {saved && <p className="toast" role="status">{saved} <a href="#home">View on home page</a></p>}
    {FAMILIES[headOf(tool)] && <div className="tabs" role="tablist">{FAMILIES[headOf(tool)][1].map(([k, label]) =>
      <a key={k} role="tab" href={`#${k}`} aria-selected={k === tool}>{label}</a>)}</div>}
    <div className={has && tool !== 'editor' ? 'work' : ''}>
    <div className="panel">
      <Dropzone camera={tool === 'camera'} accept={accepts(tool)} multiple={takesMany(tool)} files={files}
        onFiles={list => { const ok = list.filter(f => fits(tool, f)); onFiles(takesMany(tool) ? ok : ok.slice(0, 1)) }} />
      {!has && <p className="hint">{HINTS[tool] ?? 'Your file stays on this device unless the tool says otherwise.'}</p>}
      {has && tool === 'camera' && <CropPhotos files={files} onFiles={onFiles} />}
      {has && tool === 'editor' && <Editor file={files[0]} />}
      {staged ? <Stage tool={tool} file={files[0]} options={options} set={set} />
        : picker || (pdf && !['editor', 'compare', 'report', 'bulkfill', 'unlock'].includes(tool) && <Stage tool="view" file={files[0]} options={options} set={set} />)}
    </div>
    {tool !== 'editor' && <div className={has ? 'panel settings' : ''}>
      {has && <>
        {tool === 'workflow' && <Workflow options={options} set={set} />}
        {fields.filter(f => primary.includes(f[0])).map(input)}
        {form?.map(f => <Field key={f.id} label={`${f.name} (page ${f.page})`} type={f.type === 'checkbox' ? 'check' : 'area'}
          choices={f.choices.length ? [...new Set([f.value, ...f.choices])].map(c => [c, c]) : undefined}
          value={options.values?.[f.id] ?? (f.type === 'checkbox' ? f.value !== 'Off' : f.value)}
          onChange={v => set('values', { ...options.values, [f.id]: v })} />)}
        {['redact', 'replace'].includes(tool) && <Review tool={tool} file={files[0]} options={options} onExclude={v => set('exclude', v)} />}
        {(rest.length > 0 || (staged && picker)) && <details className="advanced"><summary>Advanced</summary>{rest.map(input)}{staged && picker}</details>}
        <div className="bar run">
          {tool === 'redact' && <button disabled={busy} onClick={suggest}>Suggest with AI</button>}
          <button className="go big" disabled={busy} onClick={run}>{busy ? 'Working…' : title}</button>
        </div>
      </>}
      {busy && <div className="bar progress">
        <progress {...(([, a, b]) => b ? { value: a - 1, max: +b } : {})(status.message?.match(/(\d+) of (\d+)/) ?? [])} />
        <button onClick={stop}>Cancel</button></div>}
      {status.state === 'error' && <div className="bar">
        {[[/OCR/, 'ocr', 'Run OCR first'], [/locked|Unlock/i, 'unlock', 'Unlock this PDF'], [/no fillable fields/, 'editor', 'Type on it in the editor']]
          .filter(([re, key]) => re.test(status.message) && key !== tool).map(([, key, label]) => <a key={key} className="fix" href={`#${key}`}>{label}</a>)}</div>}
      <p role="status" className={status.state === 'error' ? 'error' : ''}>{status.message}</p>
      {status.state === 'done' && status.files && <Result files={status.files} source={files[0]?.name.endsWith('.pdf') ? files[0] : null} onEdit={onEdit} onReset={() => onFiles([])} />}
      {status.state === 'done' && status.files && <NextSteps tool={tool} files={status.files} onNext={onNext} />}
    </div>}
    </div>
    {turns.length > 0 && <div className="panel answers">
      {turns.map((t, i) => <section key={i}><h3>{t.q}</h3>{t.warning && <p className="error">{t.warning}</p>}{t.quiz ? <Quiz {...t.quiz} /> : <div className="answer" dir="auto">{t.a}</div>}</section>)}
      {turns.length > 0 && <div className="bar">
        <span>Download as</span>
        <button onClick={() => download({ name: `${tool}.txt`, data: turns.map(t => `${t.q}\n\n${t.a}`).join('\n\n') })}>Text</button>
        <button onClick={() => download({ name: `${tool}.md`, data: turns.map(t => t.a).join('\n\n') })}>Markdown</button>
        <button onClick={async () => download({ name: `${tool}.docx`, data: await toDocx(turns.map(t => t.a).join('\n\n')) })}>Word</button>
        {tool === 'extract' && <button onClick={() => {
          const rows = Object.entries(JSON.parse(turns[0].a)).map(([k, v]) => [k, typeof v === 'object' ? JSON.stringify(v) : v])
          download({ name: 'extract.csv', data: '\ufeff' + [['field', 'value'], ...rows].map(r => r.map(v => `"${String(v).replace(/^[=+\-@]/, "'$&").replace(/"/g, '""')}"`).join(',')).join('\n') })
        }}>CSV</button>}
        {tool === 'extract' && <button onClick={() => download({ name: 'extract.json', data: turns[0].a })}>JSON</button>}
        <button onClick={async () => {
          const { marked } = await import('marked')
          const html = `<meta charset="utf-8">${marked.parse(turns.map(t => t.a).join('\n\n').replace(/</g, '&lt;'))}`
          download({ name: `${tool}.pdf`, data: await process({ tool: 'html2pdf', files: [{ bytes: new TextEncoder().encode(html) }] }) })
        }}>PDF</button>
        {turns.at(-1).anki && <button onClick={() => download({ name: 'anki.csv', data: turns.at(-1).anki })}>Anki cards</button>}
      </div>}
    </div>}
    <small>{isAi(tool) ? 'Only the text is sent to Google; the file itself stays here.' : 'Your files stay on this device. Nothing is uploaded.'}</small>
  </main>
}
