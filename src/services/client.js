export function download({ name, data }) {
  const url = URL.createObjectURL(new Blob([data]))
  Object.assign(document.createElement('a'), { href: url, download: name }).click()
  setTimeout(() => URL.revokeObjectURL(url), 10000)
}

// One engine worker is kept warm between jobs
let worker = null, ready = null, nextId = 0
const waiting = new Map(), cancellers = new Set()
export const onCancel = fn => { cancellers.add(fn); return () => cancellers.delete(fn) }

function stop(message) {
  worker?.terminate(); worker = null
  for (const job of waiting.values()) job.reject(new Error(message))
  waiting.clear()
}

export function warm() {
  if (worker) return ready
  worker = new Worker(new URL('../engine/pdf.worker.js', import.meta.url), { type: 'module' })
  ready = new Promise((resolve, reject) => {
    worker.onerror = () => { const e = 'The PDF engine failed to load. Reload and try again.'; reject(new Error(e)); stop(e) }
    worker.onmessage = ({ data }) => {
      if (data.ready) return resolve()
      const job = waiting.get(data.id)
      waiting.delete(data.id)
      data.error ? job?.reject(new Error(data.error)) : job?.resolve(data.results)
    }
  })
  ready.catch(() => {})
  return ready
}

export function process(job) {
  const started = warm()
  return new Promise((resolve, reject) => {
    const id = ++nextId
    waiting.set(id, { resolve, reject }) // registered before the engine loads, so Cancel reaches it
    started.then(() => { if (waiting.has(id)) worker.postMessage({ ...job, id }) }, () => {})
  })
}

export function cancel() {
  if (!waiting.size && !cancellers.size) return // nothing running: keep the engine warm
  cancellers.forEach(fn => fn()); cancellers.clear()
  stop('Cancelled.')
}
