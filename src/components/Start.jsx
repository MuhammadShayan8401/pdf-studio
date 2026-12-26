import Dropzone from './Dropzone.jsx'
import FileCards from './FileCards.jsx'
import Icon from './Icon.jsx'
import { COLORS, OFFICE, TOOLS, colorOf, menuName } from '../config/tools.js'

const PDF = /\.pdf$/i, DOC = /\.(docx?|xlsx?|pptx?|odt|ods|odp|rtf)$/i

// which actions make sense for the chosen files
function suggest(files) {
  if (files.every(f => f.type.startsWith('image/'))) return ['img2pdf']
  if (!files.every(f => PDF.test(f.name))) return []
  if (files.length === 1) return ['editor', 'organise', 'compress', 'split', 'docx', 'protect', 'ocr', 'summarise']
  return ['merge', ...(files.length === 2 ? ['compare'] : []), 'compress', 'protect', 'watermark', 'report', 'ask']
}

// the most used tools in each home block
const FEATURED = {
  Organise: ['merge', 'split', 'organise', 'compress'], Edit: ['editor', 'watermark', 'forms', 'compare'], Security: ['protect', 'unlock', 'redact'],
  Convert: ['docx', 'xlsx', 'jpg', 'img2pdf'], Scans: ['camera', 'ocr'], AI: ['summarise', 'translate', 'ask', 'extract']
}
const NAMES = { organise: 'Organise pages', summarise: 'Summarise', translate: 'Translate', ask: 'Ask the PDF', extract: 'Extract data', ocr: 'OCR' }

export default function Start({ recent = [], favs = [], files, onFiles }) {
  const office = files.length > 0 && files.every(f => DOC.test(f.name))
  const actions = files.length ? suggest(files) : []
  return <>
    <main className="start">
      <h1>Every PDF task, in one place</h1>
      <p className="lead">Drop a PDF, image or Office file to see what you can do. Files stay on your device, except with AI tools.</p>
      <Dropzone multiple hideList files={files} onFiles={onFiles} />
      {files.length > 0 && <FileCards files={files} onFiles={onFiles} />}
      {!files.length && [['Your tools', [...new Set([...favs, ...recent])].filter(k => Object.hasOwn(TOOLS, k)).slice(0, 8)], ]
        .map(([label, keys]) => keys.length > 0 && <div key={label}><h2 className="label">{label}</h2><div className="actions-grid">
          {keys.map(k => <a key={k} href={`#${k}`} style={{ '--c': colorOf(k) }}><Icon name={k} />{TOOLS[k][0]}</a>)}</div></div>)}
      {actions.length > 0 && <h2 className="label">Suggested for your files</h2>}
      {actions.length > 0 && <div className="actions-grid">{actions.map(k =>
        <a key={k} href={`#${k}`} style={{ '--c': colorOf(k) }}><Icon name={k} />{k === 'ask' ? 'Ask the PDFs' : k === 'summarise' ? 'AI assistant' : k === 'docx' ? TOOLS[k][0] : menuName(k)}</a>)}</div>}
      {!files.length && <div className="tiles">
        {[...Object.entries(FEATURED).map(([g, keys]) => [g, keys.map(k => [NAMES[k] ?? TOOLS[k][0], `#${k}`])]), ['Office to PDF', OFFICE.map(t => [t.name, t.href])]].map(([group, links]) =>
          <section key={group} style={{ '--c': COLORS[group] }}><h2>{group}</h2>{links.map(([name, href]) => <a key={href} href={href}>{name}<span aria-hidden="true">→</span></a>)}</section>)}
      </div>}
      {office && <><p>Office files open in the converter. Choose the file again there.</p>
        <div className="actions-grid">{OFFICE.map(t => <a key={t.key} href={t.href}><Icon name={t.key} />{t.name}</a>)}</div></>}
      {files.length > 0 && !actions.length && !office && <p>These files need different tools. Add one kind at a time.</p>}
    </main>
  </>
}
