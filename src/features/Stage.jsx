import { useEffect, useRef, useState } from 'react'
import { process } from '../services/client.js'

const MM = 72 / 25.4
export default function Stage({ tool, file, options, set }) {
  const [page, setPage] = useState(0)
  const [view, setView] = useState(null)
  const [drag, setDrag] = useState(null)
  const box = useRef(null), bytes = useRef(null)
  useEffect(() => { bytes.current = null; setPage(0); setView(null) }, [file])
  // crop is drawn as an overlay, so its margins don't need a re-render
  const key = tool === 'crop' ? '' : JSON.stringify([options.text, options.wmSize, options.opacity, options.tilt, options.color, options.wmX, options.wmY, options.format, options.position, options.numSize, options.start, options.kind, options.corner, options.widthMm, options.size, options.fit, options.border, options.angle])
  useEffect(() => {
    let stale = false
    const timer = setTimeout(async () => {
      try {
        bytes.current ??= new Uint8Array(await file.arrayBuffer())
        const r = await process({ tool: 'live', files: [{ bytes: bytes.current }], options: { tool, page, options } })
        if (!stale) setView({ ...r, url: URL.createObjectURL(new Blob([r.jpg], { type: 'image/jpeg' })) })
      } catch (e) { if (!stale) setView({ note: e.message }) }
    }, 250)
    return () => { stale = true; clearTimeout(timer) }
  }, [file, page, tool, key])
  useEffect(() => () => URL.revokeObjectURL(view?.url), [view?.url])

  if (!view?.url) return <p className="stage-empty">{view?.note ?? 'Loading preview…'}</p>
  const margin = { left: (options.left * MM) / view.pw, right: (options.right * MM) / view.pw, top: (options.top * MM) / view.ph, bottom: (options.bottom * MM) / view.ph }
  const move = e => {
    if (!drag) return
    const r = box.current.getBoundingClientRect(), x = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)), y = Math.min(1, Math.max(0, (e.clientY - r.top) / r.height))
    if (drag === 'mark') { set('wmX', +x.toFixed(3)); set('wmY', +y.toFixed(3)); return }
    const amount = { left: x * view.pw, right: (1 - x) * view.pw, top: y * view.ph, bottom: (1 - y) * view.ph }[drag]
    set(drag, Math.round(Math.min(amount, (drag === 'left' || drag === 'right' ? view.pw : view.ph) * 0.45) / MM))
  }
  const grab = name => e => { e.preventDefault(); box.current.setPointerCapture(e.pointerId); setDrag(name) }
  const pct = v => `${Math.min(49, v * 100)}%`

  return <div className="stage">
    <div className={`sheet ${tool === 'watermark' ? 'movable' : ''}`} ref={box} onPointerMove={move} onPointerUp={() => setDrag(null)}
      onPointerDown={tool === 'watermark' ? e => { grab('mark')(e); const r = box.current.getBoundingClientRect(); set('wmX', (e.clientX - r.left) / r.width); set('wmY', (e.clientY - r.top) / r.height) } : undefined}>
      <img src={view.url} alt={`Preview of page ${page + 1}`} draggable="false" />
      {tool === 'crop' && <div className="keep" style={{ left: pct(margin.left), right: pct(margin.right), top: pct(margin.top), bottom: pct(margin.bottom) }}>
        {['left', 'right', 'top', 'bottom'].map(side => <span key={side} className={`h-${side}`} role="slider" tabIndex="0" aria-label={`${side} margin in mm`} aria-valuenow={options[side]}
          onPointerDown={grab(side)} onKeyDown={e => { const step = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1 }[e.key]; if (step) { e.preventDefault(); set(side, Math.max(0, +options[side] + step)) } }} />)}
      </div>}
    </div>
    {view.count > 1 && <div className="bar pager"><button disabled={!page} onClick={() => setPage(page - 1)}>Previous</button><span>{page + 1} / {view.count}</span><button disabled={page + 1 >= view.count} onClick={() => setPage(page + 1)}>Next</button></div>}
    <small>{view.note || (tool === 'watermark' ? 'Click or drag on the page to move the watermark.' : tool === 'crop' ? 'Drag the edges to choose what to keep.' : '')}</small>
  </div>
}
