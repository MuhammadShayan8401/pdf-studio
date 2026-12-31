import Icon from './Icon.jsx'

const DATA = [
  ['protect', 'On your device', 'Most tools run in your browser, so those files are not uploaded.'],
  ['summarise', 'AI tools', 'Document text, and page images for scans, is sent to Google.'],
  ['ai-connect', 'AI app uploads', 'Files are stored online, and access to them ends after an hour.'],
  ['number', 'Usage counts', 'Anonymous page views show which tools are used. File names and contents are never included.']
]

export default function About() {
  return <main className="about">
    <article className="profile">
      <header>
        <span className="monogram" aria-hidden="true">MS</span>
        <p className="eyebrow">The maker of PDF Studio</p>
        <h1>Muhammad Shayan Ahmed</h1>
        <p>A free, open-source PDF toolkit for everyday documents.</p>
        <div className="about-links">
          <a className="solid" href="https://www.linkedin.com/in/muhammad-shayan-ahmed8401" target="_blank" rel="noreferrer">LinkedIn ↗</a>
          <a href="https://github.com/MuhammadShayan8401" target="_blank" rel="noreferrer">GitHub ↗</a>
        </div>
      </header>
      <section>
        <h2>Your files</h2>
        <ul>{DATA.map(([icon, title, text]) => <li key={title}><i><Icon name={icon} /></i><div><b>{title}</b><span>{text}</span></div></li>)}</ul>
      </section>
      <footer>Released under AGPL-3.0 · PDF processing uses MuPDF</footer>
    </article>
  </main>
}
