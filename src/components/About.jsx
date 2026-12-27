const DATA = [
  ['On your device', 'Most tools run in your browser, so those files are not uploaded.'],
  ['AI tools', 'Document text, and page images for scans, is sent to Google.'],
  ['AI app uploads', 'Files are stored online, and access to them ends after an hour.']
]

export default function About() {
  return <main className="about">
    <h1>About</h1>
    <p className="intro">PDF Studio is a free, open-source PDF toolkit built by Muhammad Shayan Ahmed.</p>
    <p className="about-links">
      <a href="https://www.linkedin.com/in/muhammad-shayan-ahmed8401" target="_blank" rel="noreferrer">LinkedIn ↗</a>
      <a href="https://github.com/MuhammadShayan8401" target="_blank" rel="noreferrer">GitHub ↗</a>
    </p>
    <h2>Your files</h2>
    <dl>{DATA.map(([term, text]) => <div key={term}><dt>{term}</dt><dd>{text}</dd></div>)}</dl>
    <p className="licence">Released under AGPL-3.0. PDF processing uses MuPDF.</p>
  </main>
}
