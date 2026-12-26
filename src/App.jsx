import { useEffect, useState } from 'react'
import { zipSync } from 'fflate'
import { download, process } from './lib.js'
import Editor from './Editor.jsx'
import Icon from './Icon.jsx'
import Navbar from './Navbar.jsx'
import Home from './Home.jsx'

const GROUPS = {
  Organise: ['merge', 'split', 'organise', 'delete', 'blank', 'rotate', 'crop', 'autocrop', 'resize', 'compress'],
  Edit: ['editor', 'replace', 'watermark', 'number', 'forms', 'metadata', 'compare'],
  Security: ['protect', 'unlock', 'redact'],
  Convert: ['img2pdf', 'jpg', 'images', 'text', 'md', 'html', 'docx', 'xlsx', 'pptx'],
  Scans: ['ocr', 'ocrxlsx'],
  AI: ['summarise', 'translate', 'ask', 'rewrite', 'quiz', 'extract', 'tables', 'report']
}

const PAGES = ['pages', 'Pages (blank for all), e.g. 1,3-5']
const PASS = ['password', 'Password', 'password']
const LANGUAGES = ['English', 'Urdu', 'Arabic', 'Hindi', 'French', 'German', 'Spanish', 'Chinese']
const KEY = ['key', 'Your Gemini API key (kept only until you reload)', 'password']
const MODEL = ['model', 'Model']
const TARGET = ['target', 'Language', 'target']
const AI = ['summarise', 'translate', 'ask', 'quiz', 'extract', 'tables', 'report', 'rewrite']
const TWO = ['merge', 'img2pdf', 'compare', 'report', 'extract']
const SENDS = 'The document’s text is sent to Google’s Gemini API.'

const PATTERN_BOXES = [['email', 'Email addresses'], ['card', 'Card numbers'], ['cnic', 'Pakistani CNIC'], ['ssn', 'US SSN'], ['iban', 'IBAN'], ['phone', 'Phone numbers']].map(f => [...f, 'check'])
const TOOLS = {
  rewrite: ['AI rewrite', SENDS + ' The result is text; the PDF is not changed.', [KEY, MODEL, ['mode', 'Style', 'mode'], PAGES]],
  autocrop: ['Auto crop', 'Trim blank margins. Hidden content stays in the file.', [PAGES]],
  ocrxlsx: ['OCR tables to Excel', 'Read tables from scans. Columns are guessed, so check them.', [['lang', 'Language', 'lang'], PAGES]],
  replace: ['Find and replace', 'Changes text already in the PDF, ignoring capitals. Fonts are matched approximately, and long replacements are shrunk. Not for hiding secrets: use Redact.', [['find', 'Find'], ['replacement', 'Replace with (blank deletes)'], PAGES]],
  blank: ['Insert blank page', 'Add an empty page.', [['after', 'After page number (0 for the start)', 'number']]],
  editor: ['Edit and sign', 'Drag a box on the page to place text, a signature, a highlight or a cover.', []],
  compare: ['Compare', 'Pick two PDFs, old first. Compares their text.', []],
  md: ['PDF to Markdown', 'Headings are guessed from text size.', [PAGES]],
  html: ['PDF to HTML', 'Keeps the page layout.', [PAGES]],
  tables: ['AI table extract', SENDS, [KEY, MODEL, PAGES]],
  report: ['AI report', SENDS + ' Pick PDF, XLSX or CSV files.', [KEY, MODEL, ['question', 'What should the Excel report contain?', 'area']]],
  merge: ['Merge', 'Join PDFs in the order you pick them.', []],
  split: ['Split', 'Ranges make one file each. Leave blank to split every N pages.', [['pages', 'Ranges, e.g. 1-3,5,8-10'], ['every', 'Pages per file (default 1)', 'number']]],
  organise: ['Reorder', 'Type the new page order.', [['pages', 'New order, e.g. 3,1,2']]],
  delete: ['Delete pages', 'Remove pages you don’t need.', [['pages', 'Pages to delete, e.g. 2,4-6']]],
  rotate: ['Rotate', 'Turn pages clockwise.', [PAGES, ['angle', 'Degrees', 'angle']]],
  crop: ['Crop', 'Trim the same margin from every side. Hidden content stays in the file.', [PAGES, ['margin', 'Margin in points', 'number']]],
  watermark: ['Watermark', 'Stamp diagonal text on pages.', [['text', 'Watermark text'], PAGES]],
  number: ['Page numbers', 'Add numbers at the bottom.', [PAGES]],
  protect: ['Protect', 'Lock with AES-256. Some PDF apps ignore the limits.', [PASS, ['noPrint', 'Block printing', 'check'], ['noCopy', 'Block copying', 'check'], ['noModify', 'Block editing', 'check'], ['noAnnotate', 'Block comments and forms', 'check']]],
  unlock: ['Unlock', 'Remove a password you know.', [PASS]],
  metadata: ['Edit details', 'Only fields you type in are changed.', ['Title', 'Author', 'Subject', 'Keywords'].map(k => [k, k])],
  jpg: ['PDF to JPG', 'Turn pages into images.', [PAGES]],
  redact: ['Redact', 'The key is only needed for AI suggestions, which send the text to Google. Permanently removes every match, ignoring capitals. Also removes bookmarks, attachments and document details. Check the result before sharing.', [['terms', 'Text to remove, one item per line', 'area'], ...PATTERN_BOXES, KEY, MODEL]],
  compress: ['Compress', 'Re-saves pictures as JPEG to shrink the file.', [['quality', 'Picture quality, 10 to 95', 'number'], ['dpi', 'Maximum picture DPI (blank keeps resolution)', 'number'], ['gray', 'Make pictures grayscale', 'check']]],
  resize: ['Resize', 'Fit every page to a paper size. Links and fillable fields are not kept.', [['size', 'Paper size', 'size']]],
  forms: ['Fill form', 'Fill in text boxes, checkboxes and dropdowns.', []],
  img2pdf: ['Images to PDF', 'One page per image, in the order you pick them.', []],
  text: ['PDF to text', 'Save the text as a .txt file.', [PAGES]],
  docx: ['PDF to Word', 'Keeps paragraphs and text size, not the exact layout.', [PAGES]],
  xlsx: ['PDF to Excel', 'One sheet per page, with columns guessed from text positions.', [PAGES]],
  pptx: ['PDF to PowerPoint', 'Each page becomes a picture on a slide.', [PAGES]],
  ocr: ['OCR', 'Make scanned pages searchable. Downloads language data the first time.', [['lang', 'Language', 'lang']]],
  summarise: ['AI summary', SENDS, [KEY, MODEL, TARGET, PAGES]],
  translate: ['AI translate', SENDS, [KEY, MODEL, TARGET, PAGES]],
  ask: ['Ask the PDF', SENDS, [KEY, MODEL, ['question', 'Question', 'area'], PAGES]],
  quiz: ['AI quiz', SENDS, [KEY, MODEL, TARGET, PAGES]],
  extract: ['AI data extract', SENDS, [KEY, MODEL, ['fields', 'Fields, e.g. invoice number, date, total'], PAGES]],
  images: ['Extract images', 'Save the pictures inside a PDF.', []]
}

// The browser decodes any image it supports and applies camera rotation
async function toJpeg(file) {
  const bitmap = await createImageBitmap(file).catch(() => { throw new Error(`This browser can’t read ${file.name}.`) })
  const canvas = Object.assign(document.createElement('canvas'), { width: bitmap.width, height: bitmap.height })
  const g = canvas.getContext('2d')
  g.fillStyle = '#fff'; g.fillRect(0, 0, canvas.width, canvas.height); g.drawImage(bitmap, 0, 0)
  const blob = await new Promise(done => canvas.toBlob(done, 'image/jpeg', 0.92))
  return new File([blob], file.name)
}

const BLURBS = {
  summarise: 'Get an overview and key points.', translate: 'Translate a document’s text.', ask: 'Ask questions, with page numbers.', rewrite: 'Fix grammar or change the tone.',
  quiz: 'Make questions and flashcards.', extract: 'Pull fields from one or many files.', tables: 'Export tables to Excel.', report: 'Build an Excel report from files.'
}
const fromHash = () => location.hash.slice(1)

export default function App() {
  const [tool, setTool] = useState(() => Object.hasOwn(TOOLS, fromHash()) ? fromHash() : 'home')
  const [files, setFiles] = useState([])
  const [options, setOptions] = useState({ angle: 90, margin: 36, quality: 70, size: 'A4', lang: 'eng', mode: 'grammar', target: 'English', model: 'gemini-flash-latest' })
  const [status, setStatus] = useState({})
  const [title, help, fields] = TOOLS[tool] ?? ['', '', []]
  const items = [...Object.entries(TOOLS).map(([key, [name, text]]) => ({ key, name, help: BLURBS[key] ?? text })),
    { key: 'office', name: 'Office to PDF', help: 'Convert Word, Excel and PowerPoint files.', words: 'word excel powerpoint docx xlsx pptx', href: '/office/index.html' }]

  const pick = key => { if (tool === 'report' || (key === 'img2pdf') !== (tool === 'img2pdf')) setFiles([]); setTool(key); setStatus({}); setOptions(o => ({ key: o.key, angle: 90, margin: 36, quality: 70, size: 'A4', lang: 'eng', target: 'English', model: o.model })) }
  const add = list => { setFiles([...list].filter(f => tool === 'img2pdf' ? f.type.startsWith('image/') : (tool === 'report' ? /\.(pdf|xlsx|csv)$/i : /\.pdf$/i).test(f.name))); setStatus({}); setOptions(o => ({ ...o, values: undefined })) }

  const [menu, setMenu] = useState(false)
  const [turns, setTurns] = useState([])
  useEffect(() => setTurns([]), [tool, files])
  const [form, setForm] = useState(null)
  const read = async list => Promise.all(list.map(async f => ({ name: f.name, bytes: new Uint8Array(await f.arrayBuffer()) })))

  useEffect(() => {
    let stale = false
    setForm(null)
    if (tool === 'forms' && files.length)
      read(files.slice(0, 1)).then(input => process({ tool: 'fields', files: input, options: {} }))
        .then(found => { if (!stale) { setForm(found); if (!found.length) setStatus({ error: 'This PDF has no fillable fields.' }) } })
        .catch(e => { if (!stale) setStatus({ error: e.message }) })
    return () => { stale = true }
  }, [tool, files])

  const setValue = (id, v) => setOptions(o => ({ ...o, values: { ...o.values, [id]: v } }))

  async function suggest() {
    setStatus({ busy: true })
    try {
      const [{ data }] = await process({ tool: 'text', files: await read(files.slice(0, 1)), options: {} })
      const { suggestRedactions } = await import('./ai.js')
      const found = await suggestRedactions(new TextDecoder().decode(data), options)
      setOptions(o => ({ ...o, terms: found.join('\n') }))
      setStatus({ done: `${found.length} suggestions added. Review the list before redacting; AI can miss things.` })
    } catch (e) { setStatus({ error: e.message }) }
  }

  // the address holds the open tool, so Back and bookmarks work
  useEffect(() => {
    const follow = () => {
      const key = Object.hasOwn(TOOLS, fromHash()) ? fromHash() : 'home'
      if (key === tool) return
      if (status.busy) { location.hash = tool; return }
      pick(key); setMenu(false)
      if (key === 'home') setFiles([])
      window.scrollTo(0, 0)
    }
    window.addEventListener('hashchange', follow)
    return () => window.removeEventListener('hashchange', follow)
  })
  const open = key => { location.hash = key }

  async function go() {
    setStatus({ busy: true })
    try {
      const input = await read(tool === 'img2pdf' ? await Promise.all(files.map(toJpeg)) : files)
      let results
      if (tool === 'extract' && input.length > 1) {
        const docs = []
        for (const f of input) {
          try { docs.push({ name: f.name, text: new TextDecoder().decode((await process({ tool: 'text', files: [f], options }))[0].data) }) }
          catch (e) { throw new Error(`${f.name}: ${e.message}`) }
        }
        const { extractBatch } = await import('./ai.js')
        download({ name: 'extracted.xlsx', data: await extractBatch(docs, options, done => setStatus({ busy: true, done })) })
        setStatus({ done: 'Downloaded extracted.xlsx. Check the error column.' })
        return
      }
      if (tool === 'ocrxlsx') {
        const images = await process({ tool: 'scan', files: input, options })
        const { ocrCells } = await import('./ocr.js')
        const found = await ocrCells(images, options.lang, done => setStatus({ busy: true, done }))
        results = await process({ tool, files: input, options: { pages: options.pages, ocrCells: found } })
        download(results[0]); setStatus({ done: `Downloaded ${results[0].name}` })
        return
      }
      if (AI.includes(tool)) {
        const texts = []
        for (const f of tool === 'report' ? input : input.slice(0, 1)) {
          const [{ data }] = /\.csv$/i.test(f.name) ? [{ data: f.bytes }]
            : await process({ tool: /\.xlsx$/i.test(f.name) ? 'sheet' : 'text', files: [f], options: { ...options, pageBreaks: tool === 'ask' } })
          texts.push(tool === 'report' ? `FILE: ${f.name}\n${new TextDecoder().decode(data)}` : new TextDecoder().decode(data))
        }
        const { runAi } = await import('./ai.js')
        const answer = await runAi(tool, texts.join('\n\n'), options, turns, progress => setStatus({ busy: true, done: progress }))
        if (tool === 'tables' || tool === 'report') {
          download({ name: `${tool}.xlsx`, data: answer })
          setStatus({ done: `Downloaded ${tool}.xlsx` })
          return
        }
        setTurns([...(tool === 'ask' ? turns : []), { q: tool === 'ask' ? options.question : title, a: answer.text ?? answer, anki: answer.anki }])
        setStatus({})
        return
      }
      if (tool === 'compare') {
        if (input.length !== 2) throw new Error('Pick exactly two PDFs.')
        const texts = []
        for (const f of input) texts.push(new TextDecoder().decode((await process({ tool: 'text', files: [f], options: {} }))[0].data))
        const { diffLines } = await import('diff')
        const changes = diffLines(texts[0] + '\n', texts[1] + '\n').filter(c => c.added || c.removed)
          .map(c => c.value.trimEnd().split('\n').map(l => `${c.added ? '+' : '−'} ${l}`).join('\n'))
        setTurns([{ q: `${input[0].name} → ${input[1].name}`, a: changes.join('\n\n') || 'No text differences.' }])
        setStatus({})
        return
      }
      if (tool === 'ocr') {
        const images = await process({ tool: 'scan', files: input, options: {} })
        if (images.every(i => !i)) throw new Error('Every page already has text, so OCR isn’t needed.')
        const { ocr } = await import('./ocr.js')
        const ocrPages = await ocr(images, options.lang, progress => setStatus({ busy: true, done: progress }))
        results = await process({ tool: 'assemble', files: input, options: { ocrPages } })
        results[0].name = input[0].name.replace(/\.pdf$/i, '-searchable.pdf')
      } else results = await process({ tool, files: input, options })
      const note = results[0].note ?? ""
      const out = results.length === 1 ? results[0]
        : { name: `${tool}.zip`, data: zipSync(Object.fromEntries(results.map(r => [r.name, r.data]))) }
      download(out)
      setStatus({ done: `Downloaded ${out.name}. ${note}` })
    } catch (e) { setStatus({ error: e.message }) }
  }

  return (
    <>
    <Navbar items={items} onPick={open} />
    {tool === 'home' ? <Home groups={GROUPS} items={items} /> : <div className="shell">
      <nav aria-label="Tools" className={menu ? 'open' : ''}>
        <button className="menu" aria-expanded={menu} onClick={() => setMenu(!menu)}>{menu ? 'Hide tools' : 'All tools'}</button>
        <div className="list">
          {Object.entries(GROUPS).map(([group, keys]) => <div key={group}><h4>{group}</h4>
            {keys.map(k => <button key={k} aria-current={k === tool} disabled={status.busy} onClick={() => open(k)}><Icon name={k} />{TOOLS[k][0]}</button>)}
            {group === 'Convert' && <a href="/office/index.html"><Icon name="office" />Office to PDF</a>}
          </div>)}
        </div>
      </nav>
      <main>
        <header className="head"><i><Icon name={tool} size={22} /></i><div><h2>{title}</h2><p>{help}</p></div></header>
        <div className="panel">
        <label className="drop" onDragOver={e => e.preventDefault()} onDrop={e => { e.preventDefault(); add(e.dataTransfer.files) }}>
          <input key={tool} type="file" accept={tool === 'img2pdf' ? 'image/*' : tool === 'report' ? '.pdf,.xlsx,.csv' : '.pdf'} multiple={TWO.includes(tool)} onChange={e => add(e.target.files)} />
          <Icon name="upload" size={28} />
          <span>{files.length ? files.map(f => f.name).join(', ') : tool === 'img2pdf' ? 'Choose images or drop them here' : 'Choose a PDF or drop it here'}</span>
        </label>
        {fields.map(([key, label, type = 'text']) =>
          <label key={tool + key} className="field">{label}
            {type === 'check'
              ? <input type="checkbox" className="check" checked={!!options[key]} onChange={e => setOptions({ ...options, [key]: e.target.checked })} />
              : type === 'mode'
              ? <select value={options.mode} onChange={e => setOptions({ ...options, mode: e.target.value })}>
                  {['grammar', 'shorten', 'formal', 'rephrase'].map(m => <option key={m}>{m}</option>)}
                </select>
              : type === 'target'
              ? <select value={options.target} onChange={e => setOptions({ ...options, target: e.target.value })}>
                  {LANGUAGES.map(l => <option key={l}>{l}</option>)}
                </select>
              : type === 'lang'
              ? <select value={options.lang} onChange={e => setOptions({ ...options, lang: e.target.value })}>
                  <option value="eng">English</option><option value="urd">Urdu</option><option value="ara">Arabic</option><option value="eng+urd">English and Urdu</option>
                </select>
              : type === 'area'
              ? <textarea rows="4" value={options[key] ?? ''} onChange={e => setOptions({ ...options, [key]: e.target.value })} />
              : type === 'size'
              ? <select value={options.size} onChange={e => setOptions({ ...options, size: e.target.value })}><option>A4</option><option>Letter</option></select>
              : type === 'angle'
              ? <select value={options.angle} onChange={e => setOptions({ ...options, angle: e.target.value })}>
                  {[90, 180, 270].map(a => <option key={a}>{a}</option>)}
                </select>
              : <input type={type} value={options[key] ?? ''} onChange={e => setOptions({ ...options, [key]: e.target.value })} />}
          </label>)}
        {tool === 'forms' && form?.map(f => {
          const value = options.values?.[f.id] ?? (f.type === 'checkbox' ? f.value !== 'Off' : f.value)
          const label = `${f.name} (page ${f.page})`
          return <label key={f.id} className="field">{label}
            {f.type === 'checkbox' ? <input type="checkbox" className="check" checked={value} onChange={e => setValue(f.id, e.target.checked)} />
              : f.choices.length ? <select value={value} onChange={e => setValue(f.id, e.target.value)}>
                  {[...new Set([value, ...f.choices])].map(c => <option key={c}>{c}</option>)}
                </select>
              : <textarea rows="1" value={value} onChange={e => setValue(f.id, e.target.value)} />}
          </label>
        })}
        {tool === 'redact' && <button className="go" disabled={!files.length || status.busy} onClick={suggest}>Suggest with AI</button>}{' '}
        {tool === 'editor' && files[0] && <Editor file={files[0]} />}
        {tool !== 'editor' && <button className="go" disabled={!files.length || status.busy} onClick={go}>{status.busy ? 'Working…' : title}</button>}
        <p role="status" className={status.error ? 'error' : ''}>{status.error || status.done}</p>
        {turns.map((t, i) => <section key={i}><h3>{t.q}</h3><div className="answer" dir="auto">{t.a}</div></section>)}
        {turns.length > 0 && <button className="go" onClick={() => download({ name: `${tool}.txt`, data: turns.map(t => `${t.q}\n\n${t.a}`).join('\n\n') })}>Download answer</button>}
        {turns.at(-1)?.anki && <button className="go" onClick={() => download({ name: 'anki.csv', data: turns.at(-1).anki })}>Download Anki CSV</button>}
        </div>
        <small>{AI.includes(tool) ? 'Only the text is sent to Google; the file itself stays here.' : 'Your files stay on this device. Nothing is uploaded.'}</small>
      </main>
    </div>}
    </>
  )
}
