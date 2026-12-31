import { Suspense, lazy, useEffect, useMemo, useState } from 'react'
import { Analytics } from '@vercel/analytics/react'
import { useRoute } from './useRoute.js'
import Navbar from '../components/Navbar.jsx'
import Start from '../components/Start.jsx'
import Footer from '../components/Footer.jsx'
import History from '../components/History.jsx'
import { cancel, warm } from '../services/client.js'
import { DEFAULTS, GROUPS, ITEMS, TOOLS, fits, takesMany } from '../config/tools.js'
const HistoryPage = lazy(() => import('../components/HistoryPage.jsx'))
const About = lazy(() => import('../components/About.jsx'))
const Home = lazy(() => import('../components/Home.jsx'))
const ToolPage = lazy(() => import('../features/ToolPage.jsx'))

export default function App() {
  const tool = useRoute()
  const [files, setFiles] = useState([])
  const [model, setModel] = useState(DEFAULTS.model)
  const [history, setHistory] = useState([]) // kept in memory until reload
  const remember = results => setHistory(h => [...results, ...h].slice(0, 15))
  const edit = f => { setFiles([new File([f.data], f.name, { type: 'application/pdf' })]); location.hash = 'editor' }
  // feed results straight into another tool
  const next = (results, key) => { setFiles(results.map(f => new File([f.data], f.name, { type: 'application/pdf' }))); location.hash = key }
  const [recent, setRecent] = useState(() => { try { return JSON.parse(localStorage.getItem('recent')) || [] } catch { return [] } })
  useEffect(() => {
    if (!Object.hasOwn(TOOLS, tool)) return
    setRecent(list => {
      const next = [tool, ...list.filter(k => k !== tool)].slice(0, 5)
      try { localStorage.setItem('recent', JSON.stringify(next)) } catch {}
      return next
    })
  }, [tool])
  const [favs, setFavs] = useState(() => { try { return JSON.parse(localStorage.getItem('favs')) || [] } catch { return [] } })
  const toggleFav = () => setFavs(list => {
    const next = list.includes(tool) ? list.filter(k => k !== tool) : [...list, tool]
    try { localStorage.setItem('favs', JSON.stringify(next)) } catch {}
    return next
  })
  useEffect(() => { const t = setTimeout(warm, 800); return () => clearTimeout(t) }, []) // load the engine early
  useEffect(() => () => cancel(), [tool]) // leaving a tool stops its job
  // files can be dropped anywhere on the page
  useEffect(() => {
    const over = e => { if (e.dataTransfer?.types.includes('Files')) e.preventDefault() }
    const drop = e => {
      if (e.defaultPrevented || !e.dataTransfer?.files.length) return
      e.preventDefault()
      setFiles(list => [...e.dataTransfer.files, ...list])
      if (!Object.hasOwn(TOOLS, location.hash.slice(1))) location.hash = 'home'
    }
    window.addEventListener('dragover', over); window.addEventListener('drop', drop)
    return () => { window.removeEventListener('dragover', over); window.removeEventListener('drop', drop) }
  }, [])
  // chosen files follow you to the next tool when it can use them
  const usable = useMemo(() => {
    const ok = files.filter(f => fits(tool, f))
    return takesMany(tool) ? ok : ok.slice(0, 1)
  }, [files, tool])

  return <>
    <button className="skip" onClick={() => { const main = document.querySelector('main'); if (main) { main.tabIndex = -1; main.focus() } }}>Skip to content</button>
    <Navbar current={tool} onPick={key => { location.hash = key }} />
    <Suspense fallback={<main><p className="hint">Loading…</p></main>}>
    {tool === 'history' ? <HistoryPage />
      : tool === 'about' ? <About />
      : tool === 'tools' ? <Home groups={GROUPS} items={ITEMS} />
      : tool === 'home' ? <><Start recent={recent} favs={favs} files={files} onFiles={setFiles} /><History items={history} onEdit={edit} /></>
      : <div className="shell">
        <ToolPage key={tool} tool={tool} files={usable} onFiles={setFiles} model={model} onModel={setModel} onResult={remember} onNext={next} favourite={favs.includes(tool)} onFavourite={toggleFav} />
      </div>}
    </Suspense>
    <Footer />
    {/* anonymous page-view counts per tool; never file names or contents */}
    <Analytics route={`/${tool}`} path={`/${tool}`} />
  </>
}
