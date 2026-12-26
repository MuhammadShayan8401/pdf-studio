import { unzipSync } from 'fflate'
import Icon from '../components/Icon.jsx'
import { menuName, takesMany } from '../config/tools.js'

// PDF results, including those packed in a ZIP
const pdfs = files => files.flatMap(f => f.name.endsWith('.zip')
  ? Object.entries(unzipSync(f.data)).map(([name, data]) => ({ name, data })) : [f]).filter(f => f.name.endsWith('.pdf'))

export default function NextSteps({ tool, files, onNext }) {
  const results = pdfs(files)
  if (!results.length) return null
  const steps = ['editor', 'merge', 'compress', 'number', 'watermark', 'protect']
    .filter(k => k !== tool && (results.length === 1 ? k !== 'merge' : takesMany(k)))
  return <div className="next"><span>Next step:</span>
    {steps.map(k => <button key={k} onClick={() => onNext(results, k)}><Icon name={k} />{menuName(k)}</button>)}
  </div>
}
