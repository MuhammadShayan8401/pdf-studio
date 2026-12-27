import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import Icon from './Icon.jsx'

const PROBLEMS = {
  NotAllowedError: 'Camera access was blocked. Allow it from the icon in the address bar, then try again.',
  NotFoundError: 'No camera was found on this device.',
  NotReadableError: 'The camera is being used by another app.'
}

export default function Camera({ onShot }) {
  const [open, setOpen] = useState(false)
  const [facing, setFacing] = useState('environment') // the back camera on phones
  const [ready, setReady] = useState(false)
  const [error, setError] = useState('')
  const [count, setCount] = useState(0)
  const [last, setLast] = useState('')
  const video = useRef(null)

  useEffect(() => {
    if (!open) return
    let stream, stopped = false
    setReady(false); setError('')
    if (!navigator.mediaDevices?.getUserMedia) return setError('This browser can’t open the camera here. Upload a photo instead.')
    navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: facing }, width: { ideal: 2560 }, height: { ideal: 1920 } } })
      .then(s => {
        if (stopped) return s.getTracks().forEach(t => t.stop())
        stream = s
        video.current.srcObject = s
      })
      .catch(e => setError(PROBLEMS[e.name] ?? 'The camera couldn’t be started.'))
    const escape = e => e.key === 'Escape' && setOpen(false)
    window.addEventListener('keydown', escape)
    document.body.style.overflow = 'hidden'
    // always release the camera when the screen closes
    return () => { stopped = true; stream?.getTracks().forEach(t => t.stop()); window.removeEventListener('keydown', escape); document.body.style.overflow = '' }
  }, [open, facing])

  useEffect(() => () => URL.revokeObjectURL(last), [last])

  function capture() {
    const v = video.current
    const canvas = Object.assign(document.createElement('canvas'), { width: v.videoWidth, height: v.videoHeight })
    canvas.getContext('2d').drawImage(v, 0, 0)
    canvas.toBlob(blob => {
      if (!blob) return setError('The photo couldn’t be saved. Try again.')
      onShot(new File([blob], `photo-${Date.now()}.jpg`, { type: 'image/jpeg' }))
      setCount(n => n + 1)
      setLast(URL.createObjectURL(blob))
    }, 'image/jpeg', 0.92)
  }

  return <>
    <div className="camera-options">
      <button className="go" onClick={() => { setCount(0); setLast(''); setOpen(true) }}><Icon name="camera" size={20} />Open camera</button>
      <label className="upload-photo">Upload a photo
        <input type="file" accept="image/*" multiple onChange={e => { [...e.target.files].forEach(onShot); e.target.value = '' }} /></label>
    </div>
    {open && createPortal(<div className="camera" role="dialog" aria-modal="true" aria-label="Camera">
      <div className="camera-bar"><span>{count ? `${count} page${count > 1 ? 's' : ''} captured` : 'Fit the page inside the view'}</span>
        <button onClick={() => setOpen(false)}>{count ? 'Done' : 'Close'}</button></div>
      <div className="camera-view">
        {error ? <p role="alert">{error}</p> : <video ref={video} autoPlay playsInline muted onLoadedMetadata={() => setReady(true)} />}
      </div>
      <div className="camera-controls">
        <span className="last">{last && <img src={last} alt="Last photo" />}</span>
        <button className="shutter" aria-label="Take photo" disabled={!ready || !!error} onClick={capture} />
        <button className="flip" onClick={() => setFacing(f => f === 'environment' ? 'user' : 'environment')}>Switch camera</button>
      </div>
    </div>, document.body)}
  </>
}
