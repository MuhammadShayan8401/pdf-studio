import { useEffect, useRef, useState } from 'react'
import { guessCorners, warp } from '../services/perspective.js'

export default function CropPhotos({ files, onFiles }) {
  const [index, setIndex] = useState(null)
  const [shot, setShot] = useState(null)
  const [drag, setDrag] = useState(null)
  const [error, setError] = useState('')
  const box = useRef(null)

  useEffect(() => {
    setShot(null)
    const file = files[index]
    if (!file) return
    let stale = false
    createImageBitmap(file).then(bitmap => {
      const k = Math.min(1, 2200 / Math.max(bitmap.width, bitmap.height))
      const canvas = Object.assign(document.createElement('canvas'), { width: Math.round(bitmap.width * k), height: Math.round(bitmap.height * k) })
      const g = canvas.getContext('2d')
      g.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
      const { data } = g.getImageData(0, 0, canvas.width, canvas.height)
      if (!stale) setShot({ url: canvas.toDataURL('image/jpeg', 0.92), data, w: canvas.width, h: canvas.height, pts: guessCorners(data, canvas.width, canvas.height) })
    }).catch(() => setError('That photo couldn’t be read.'))
    return () => { stale = true }
  }, [index, files])

  function move(e) {
    if (drag === null) return
    const r = box.current.getBoundingClientRect(), clamp = v => Math.min(1, Math.max(0, v))
    const point = [clamp((e.clientX - r.left) / r.width) * shot.w, clamp((e.clientY - r.top) / r.height) * shot.h]
    setShot({ ...shot, pts: shot.pts.map((p, i) => i === drag ? point : p) })
  }
  function apply() {
    try {
      const out = warp(shot.data, shot.w, shot.h, shot.pts)
      const canvas = Object.assign(document.createElement('canvas'), { width: out.width, height: out.height })
      canvas.getContext('2d').putImageData(new ImageData(out.data, out.width, out.height), 0, 0)
      canvas.toBlob(blob => {
        onFiles(files.map((f, i) => i === index ? new File([blob], f.name, { type: 'image/jpeg' }) : f))
        setIndex(null)
      }, 'image/jpeg', 0.92)
    } catch (e) { setError(e.message) }
  }

  return <div className="field">
    <div className="bar">{files.map((f, i) => <button key={i} aria-pressed={i === index} onClick={() => { setError(''); setIndex(i) }}>Crop photo {i + 1}</button>)}</div>
    {shot && <>
      <p>Drag the dots to the corners of the page.</p>
      <div className="cropper" ref={box} onPointerMove={move} onPointerUp={() => setDrag(null)}>
        <img src={shot.url} alt="" draggable="false" />
        <svg viewBox={`0 0 ${shot.w} ${shot.h}`} preserveAspectRatio="none"><polygon points={shot.pts.join(' ')} /></svg>
        {shot.pts.map(([x, y], i) => <span key={i} style={{ left: `${x / shot.w * 100}%`, top: `${y / shot.h * 100}%` }}
          onPointerDown={e => { e.preventDefault(); box.current.setPointerCapture(e.pointerId); setDrag(i) }} />)}
      </div>
      <div className="bar"><button className="go" onClick={apply}>Straighten and crop</button><button onClick={() => setIndex(null)}>Cancel</button></div>
    </>}
    <p className="error">{error}</p>
  </div>
}
