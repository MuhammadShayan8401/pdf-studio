const COLUMNS = [
  ['Product', [['All tools', '#tools'], ['History', '#history'], ['PDF editor', '#editor'], ['Office to PDF', '/office/index.html'], ['Use with AI', '/share.html']]],
  ['Developer', [['About', '#about'], ['GitHub', 'https://github.com/MuhammadShayan8401'], ['LinkedIn', 'https://www.linkedin.com/in/muhammad-shayan-ahmed8401']]]
]

export default function Footer() {
  return <footer className="foot">
    <div className="foot-inner">
      <div className="foot-brand">
        <a className="brand" href="#home"><img src="/favicon.svg" alt="" width="30" height="30" /><span>PDF Studio</span></a>
        <p>Most tools run in your browser. AI tools and AI app uploads send data online.</p>
      </div>
      {COLUMNS.map(([title, links]) => <nav key={title} aria-label={title}>
        <h2>{title}</h2>
        {links.map(([label, href]) => <a key={label} href={href} {...(href.startsWith('http') ? { target: '_blank', rel: 'noreferrer' } : {})}>{label}</a>)}
      </nav>)}
    </div>
    <p className="foot-note">© {new Date().getFullYear()} Muhammad Shayan Ahmed · PDF processing uses MuPDF (AGPL-3.0)</p>
  </footer>
}
