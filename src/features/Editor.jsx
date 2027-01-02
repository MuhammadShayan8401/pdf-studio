// Hosts the original editor (public/pdf-editor) and speaks its Streamlit message protocol
import { useEffect, useRef, useState } from 'react'
import { download, process } from '../services/client.js'
import { record } from '../services/history.js'
import PagesPanel from './PagesPanel.jsx'
import MarkupPanel from './MarkupPanel.jsx'
import SignPanel from './SignPanel.jsx'

const TABS = [['visual', 'Visual editor'], ['pages', 'Pages'], ['markup', 'Highlight'], ['sign', 'Saved signatures']]

const THEME = { base: 'light', backgroundColor: '#f6f7f8', secondaryBackgroundColor: '#ffffff', textColor: '#14181d', primaryColor: '#0f5c4d' }

export default function Editor({ file }) {
  const frame = useRef(null)
  const [doc, setDoc] = useState({ versions: [], redo: [] })
  const [page, setPage] = useState(0)
  const [model, setModel] = useState(null)
  const [ready, setReady] = useState(0)
  const [height, setHeight] = useState(600)
  const [ai, setAi] = useState(null)
  const [note, setNote] = useState('')
  const bytes = doc.versions.at(-1)
  const [full, setFull] = useState(false)
  const waiting = useRef(null) // resolves with the newest bytes once the editor has applied its changes
  const post = message => frame.current?.contentWindow.postMessage(message, location.origin)
  const flush = () => tab !== 'visual' || !model ? Promise.resolve(bytes) : new Promise(resolve => { waiting.current = resolve; post({ type: 'host:flush' }) })
  const settle = data => { waiting.current?.(data); waiting.current = null }
  const turn = async step => { await flush(); setPage(p => p + step) }
  const openTab = async id => { await flush(); setTab(id) }
  const save = async () => download({ name: file.name.replace(/\.pdf$/i, '-edited.pdf'), data: await flush() })
  useEffect(() => {
    post({ type: 'host:full', on: full })
    if (!full) return
    const escape = e => e.key === 'Escape' && setFull(false)
    window.addEventListener('keydown', escape)
    document.body.style.overflow = 'hidden'
    return () => { window.removeEventListener('keydown', escape); document.body.style.overflow = '' }
  }, [full, ready])
  const [tab, setTab] = useState('visual')
  const commit = (data, message = 'Change applied.') => { setPage(0); setDoc(d => ({ versions: [...d.versions.slice(-9), data], redo: [] })); setNote(message) }
  useEffect(() => { if (tab === 'visual' && ready && model && matchMedia('(pointer: fine)').matches) frame.current?.contentWindow.focus() }, [model, tab, full, ready])

  useEffect(() => {
    setDoc({ versions: [], redo: [] }); setPage(0); setModel(null); setNote('')
    file.arrayBuffer().then(b => setDoc({ versions: [new Uint8Array(b)], redo: [] }))
  }, [file])

  useEffect(() => {
    if (!bytes) return
    let stale = false
    process({ tool: 'model', files: [{ bytes }], options: { page } })
      .then(m => { if (!stale) setModel({ ...m, page, token: `${Math.random()}` }) })
      .catch(e => setNote(e.message))
    return () => { stale = true }
  }, [bytes, page])

  const undo = () => (setPage(0), setDoc(d => d.versions.length > 1 ? { versions: d.versions.slice(0, -1), redo: [...d.redo, d.versions.at(-1)] } : d))
  const redo = () => (setPage(0), setDoc(d => d.redo.length ? { versions: [...d.versions, d.redo.at(-1)], redo: d.redo.slice(0, -1) } : d))

  useEffect(() => {
    async function receive({ source, origin, data }) {
      if (source !== frame.current?.contentWindow || origin !== location.origin) return
      if (data.type === 'host:nothing') return settle(bytes)
      if (data.type === 'streamlit:componentReady') return setReady(n => n + 1)
      if (data.type === 'streamlit:setFrameHeight') return setHeight(data.height)
      const v = data.value
      if (!v) return
      if (v.action === 'undo') return undo()
      if (v.action === 'redo') return redo()
      try {
        if (v.action === 'ai') {
          const { runAi } = await import('../services/ai.js')
          const text = await runAi('rewrite', v.text, { mode: v.mode, model: 'gemini-flash-latest' }, [], () => {})
          record({ tool: 'editor', title: 'PDF editor: AI rewrite', kind: 'ai', files: [file.name], q: `${v.mode}: ${v.text}`, a: text })
          return setAi({ id: v.reqId, text })
        }
        if (v.edits) {
          const out = await process({ tool: 'apply', files: [{ bytes }], options: { page: v.page, edits: v.edits } })
          setDoc(d => ({ versions: [...d.versions.slice(-9), out.data], redo: [] }))
          record({ tool: 'editor', title: 'PDF editor', kind: 'tool', files: [file.name], q: `Applied ${v.edits.length} change(s) to page ${v.page + 1}` })
          settle(out.data)
          setNote([`Applied ${v.edits.length} change(s) to page ${v.page + 1}.`, ...out.warnings].join(' '))
        }
      } catch (e) {
        settle(bytes)
        if (v.action === 'ai') setAi({ id: v.reqId, error: e.message }); else setNote(e.message)
      }
    }
    window.addEventListener('message', receive)
    return () => window.removeEventListener('message', receive)
  }, [bytes])

  useEffect(() => {
    if (!ready || !model) return
    frame.current.contentWindow.postMessage({ type: 'streamlit:render', theme: THEME, args: {
      token: model.token, model, page: model.page, ai, aiEnabled: true,
      hostUndo: doc.versions.length > 1, hostRedo: doc.redo.length > 0 } }, location.origin)
  }, [ready, model, ai])

  return <div className={full ? 'editor editor-full' : 'editor'}>
    <div className="editor-top">
      <div className="segments" role="tablist">{TABS.map(([id, label]) => <button key={id} role="tab" aria-selected={tab === id} onClick={() => openTab(id)}>{label}</button>)}</div>
      {model && <div className="editor-actions">
        <button aria-label="Previous page" disabled={!page} onClick={() => turn(-1)}>‹</button>
        <span>{page + 1} / {model.count}</span>
        <button aria-label="Next page" disabled={page + 1 >= model.count} onClick={() => turn(1)}>›</button>
        {tab !== 'visual' && <><button disabled={doc.versions.length < 2} onClick={undo}>Undo</button><button disabled={!doc.redo.length} onClick={redo}>Redo</button></>}
        <button aria-pressed={full} onClick={() => setFull(!full)}>{full ? 'Exit full screen' : 'Full screen'}</button>
        <button className="go" onClick={save}>Download</button>
      </div>}
    </div>
    <p className="editor-note" role="status">{note || 'Changes are applied automatically when you download or change page.'}</p>
    <div className="editor-body">
    {tab === 'pages' && bytes && <PagesPanel bytes={bytes} onChange={commit} onError={setNote} />}
    {tab === 'markup' && bytes && <MarkupPanel bytes={bytes} onChange={commit} onError={setNote} />}
    {tab === 'sign' && bytes && <SignPanel bytes={bytes} model={model} page={page} onError={setNote}
      onChange={(data, message) => { setDoc(d => ({ versions: [...d.versions.slice(-9), data], redo: [] })); setNote(message) }} />}
    <iframe ref={frame} data-hidden={tab !== 'visual'} className="editor-frame" title="PDF editor" src="/pdf-editor/index.html" style={{ height: full && tab === 'visual' ? '100%' : height }} />
    </div>
  </div>
}
