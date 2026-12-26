export function download({ name, data }) {
  const url = URL.createObjectURL(new Blob([data]))
  Object.assign(document.createElement('a'), { href: url, download: name }).click()
  setTimeout(() => URL.revokeObjectURL(url), 10000)
}

export function process(job) {
  return new Promise((resolve, reject) => {
    const w = new Worker(new URL('./pdf.worker.js', import.meta.url), { type: 'module' })
    const done = (fn, v) => { w.terminate(); fn(v) }
    w.onerror = () => done(reject, new Error('The PDF engine failed to load. Reload and try again.'))
    w.onmessage = ({ data }) => data.ready ? w.postMessage(job)
      : data.error ? done(reject, new Error(data.error)) : done(resolve, data.results)
  })
}
