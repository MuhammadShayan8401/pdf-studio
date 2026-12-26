// Offline support: app files are cached as they are first used
const CACHE = 'pdf-studio-v1'
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))))
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url)
  if (e.request.method !== 'GET' || url.origin !== location.origin || /^\/(api|lowa|office)\b/.test(url.pathname)) return
  const save = res => { if (res.ok) { const copy = res.clone(); e.waitUntil(caches.open(CACHE).then(c => c.put(e.request, copy))) } return res }
  // hashed build files never change; everything else prefers the network so updates arrive
  e.respondWith(url.pathname.startsWith('/assets/')
    ? caches.match(e.request).then(hit => hit ?? fetch(e.request).then(save))
    : fetch(e.request).then(save).catch(() => caches.match(e.request).then(hit => hit ?? Response.error())))
})
