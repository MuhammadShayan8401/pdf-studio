// Offline support: app files are cached as they are first used
const CACHE = 'pdf-studio-v2'
// LibreOffice is very large: download once, then always use the saved copy. Change the name to update it.
const OFFICE = 'libreoffice-v1'
self.addEventListener('install', () => self.skipWaiting())
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE && k !== OFFICE).map(k => caches.delete(k))).then(() => self.clients.claim()))))
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url)
  if (e.request.method !== 'GET') return
  // LibreOffice may come from this site or from your own storage
  const office = /\/soffice\.[\w.]+$/.test(url.pathname)
  if (!office && url.origin !== location.origin) return
  if (office) {
    return e.respondWith(caches.open(OFFICE).then(async cache => {
      const hit = await cache.match(e.request)
      if (hit) return hit
      const res = await fetch(e.request)
      // a broken or unfinished download is rejected by put, so it isn't kept
      if (res.ok) e.waitUntil(cache.put(e.request, res.clone()).catch(err => console.warn('Could not save', url.pathname, err.message)))
      return res
    }))
  }
  if (/^\/(api|office)\b/.test(url.pathname)) return
  const save = res => { if (res.ok) { const copy = res.clone(); e.waitUntil(caches.open(CACHE).then(c => c.put(e.request, copy))) } return res }
  // hashed build files never change; everything else prefers the network so updates arrive
  e.respondWith(url.pathname.startsWith('/assets/')
    ? caches.match(e.request).then(hit => hit ?? fetch(e.request).then(save))
    : fetch(e.request).then(save).catch(() => caches.match(e.request).then(hit => hit ?? Response.error())))
})
