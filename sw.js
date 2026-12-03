const CORE_CACHE = 'aiia-force-v5-5-core';
const AUDIO_CACHE = 'aiia-force-v5-5-audio';
const PRECACHE = ['./', './index.html'];
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(CORE_CACHE).then(c => c.addAll(PRECACHE)).catch(()=>{})); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CORE_CACHE && k !== AUDIO_CACHE).map(k => caches.delete(k))))); self.clients.claim(); });
self.addEventListener('fetch', e => {
  if (e.request.url.includes('wikimedia.org')) {
    e.respondWith(caches.open(AUDIO_CACHE).then(c => c.match(e.request).then(h => h || fetch(e.request).then(r => { if (r.ok) c.put(e.request, r.clone()); return r; }))).catch(() => caches.match(e.request)));
    return;
  }
  e.respondWith(caches.match(e.request).then(h => h || fetch(e.request)));
});
