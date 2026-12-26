import Icon from './Icon.jsx'
import { COLORS, GROUPS, TOOLS } from '../config/tools.js'

const LINKS = [
  ['LinkedIn', 'linkedin.com/in/muhammad-shayan-ahmed8401', 'https://www.linkedin.com/in/muhammad-shayan-ahmed8401'],
  ['GitHub', 'github.com/MuhammadShayan8401', 'https://github.com/MuhammadShayan8401']
]
const STACK = ['React', 'Vite', 'MuPDF (WebAssembly)', 'Tesseract.js', 'LibreOffice (WebAssembly)', 'Gemini API', 'Model Context Protocol', 'Vercel']

const DATA = [
  ['editor', 'On your device', 'Most PDF tools run in your browser, so those files are not uploaded.'],
  ['summarise', 'AI tools', 'Document text, and page images for scans, is sent to Google.'],
  ['ai-connect', 'AI app uploads', 'Files are stored online, and access to them ends after an hour.'],
  ['protect', 'Open source', 'Released under AGPL-3.0. PDF processing uses MuPDF.']
]

export default function About() {
  return <main className="about">
    <header className="hero">
      <h1>About PDF Studio</h1>
      <p>A browser-based toolkit to organise, edit, convert and protect PDF documents.</p>
    </header>
    <div className="about-body">
      <section className="author">
        <span className="avatar" aria-hidden="true">MS</span>
        <div><small>Built by</small><h2>Muhammad Shayan Ahmed</h2></div>
        <div className="link-cards">{LINKS.map(([name, address, href]) =>
          <a key={name} href={href} target="_blank" rel="noreferrer"><b>{name} <span aria-hidden="true">↗</span></b><span>{address}</span></a>)}</div>
      </section>
      <h2 className="section-title">What you can do</h2>
      <div className="facts">{Object.entries(GROUPS).map(([group, keys]) =>
        <article key={group} style={{ '--c': COLORS[group] }}><i><Icon name={keys[0]} size={20} /></i><h3>{group}</h3>
          <p>{keys.slice(0, 4).map(k => TOOLS[k][0]).join(', ')}{keys.length > 4 ? ' and more' : ''}.</p></article>)}</div>
      <h2 className="section-title">How your files are handled</h2>
      <div className="facts">{DATA.map(([icon, title, text]) => <article key={title}><i><Icon name={icon} size={20} /></i><h3>{title}</h3><p>{text}</p></article>)}</div>
      <h2 className="section-title">Built with</h2>
      <ul className="stack">{STACK.map(t => <li key={t}>{t}</li>)}</ul>
      <p className="about-cta"><a href="#tools">Explore all tools</a></p>
    </div>
  </main>
}
