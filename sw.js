const CORE_CACHE = 'aiia-force-v5-core';
const AUDIO_CACHE = 'aiia-force-v5-audio';
const PRECACHE = ["./", "./index.html", "./data-english.js", "./data-stem.js", "./data-content.js", "./app.js", "./assets/jungle_scene.jpg", "./assets/farm_scene.jpg", "./assets/elephant.jpg", "./assets/lion.jpg", "./assets/peacock.jpg", "./assets/tiger.jpg", "./assets/parrot.jpg", "./assets/cow.jpg", "./assets/dog.jpg", "./assets/cat.jpg", "./assets/monkey.jpg", "./assets/rooster.jpg", "./assets/owl.jpg", "./assets/frog.jpg", "./assets/duck.jpg", "./assets/deer.jpg", "./assets/sheep.jpg", "./assets/horse.jpg", "./assets/airplane.jpg", "./assets/train.jpg", "./assets/bus.jpg", "./assets/firetruck.jpg", "./assets/tractor.jpg"];

self.addEventListener('install', e => {
  self.skipWaiting();
  e.waitUntil(caches.open(CORE_CACHE).then(c => c.addAll(PRECACHE)).catch(()=>{}));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(
    keys.filter(k => k !== CORE_CACHE && k !== AUDIO_CACHE).map(k => caches.delete(k))
  )));
  self.clients.claim();
});

self.addEventListener('fetch', e => {
  const url = e.request.url;
  if (url.includes('wikimedia.org')) {
    e.respondWith(
      caches.open(AUDIO_CACHE).then(cache =>
        cache.match(e.request).then(hit => hit || fetch(e.request).then(res => {
          if (res.ok) cache.put(e.request, res.clone());
          return res;
        }))
      ).catch(() => caches.match(e.request))
    );
    return;
  }
  e.respondWith(caches.match(e.request).then(hit => hit || fetch(e.request)));
});
