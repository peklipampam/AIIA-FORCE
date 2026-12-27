'use strict';
// AIIA FORCE v9.3.0 — offline-first service worker
// CORE changes with every release. PACKS and AUDIO keep their names, so lessons and sounds survive an update.
const CORE_CACHE = 'aiia-force-v9-3-0';
const PACKS_CACHE = 'aiia-force-packs-v2';
const AUDIO_CACHE = 'aiia-force-audio-v1';
const ALLOWED_CACHES = [CORE_CACHE, PACKS_CACHE, AUDIO_CACHE];

// The app does not start without these, so the install waits for all of them.
const SHELL = [
  './', './index.html', './manifest.json', './icon-192.png', './icon-512.png',
  './data-english.js', './data-stem.js', './data-content.js', './data-v91.js',
  './app.js', './iq-engine.js', './v9-engines.js', './games.js', './maths-gen.js', './pages.js', './triple.js', './catalog.json', './master_lexicon.json'
];
// Photos. One missing photo must not block the app.
const PHOTOS = [
  'airplane','ambulance','apple','banana','bee','bicycle','boat','book','bus','butterfly','cat','caterpillar','city_scene','clock','clownfish','cow',
  'crab','deer','doctor','dog','dolphin','duck','elephant','farm_scene','firefighter','firetruck','frog','garden_scene','home_scene','horse','jungle_scene','ladybug',
  'lamp','lighthouse','lion','mango','milk','monkey','ocean_scene','octopus','owl','parrot','peacock','pineapple','police','rain_cloud','rainbow','rooster',
  'rose','seagull','sheep','snail','sport_cricket','sport_football','sport_rugby','starfish','sun','sunflower','taxi','teacher','tiger','tractor','traffic_light',
  'train','turtle','watering_can','whale'
].map(n => './assets/' + n + '.jpg');

// cache: 'reload' skips the browser's own HTTP cache, so an update never mixes old and new files
const fresh = url => new Request(url, { cache: 'reload' });

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CORE_CACHE).then(cache =>
      cache.addAll(SHELL.map(fresh)).then(() => Promise.allSettled(PHOTOS.map(u => cache.add(fresh(u)))))
    ).then(() => caches.keys()).then(keys => {
      // Versions before 9.1 have no "Restart now" bar, so this first change happens by itself
      if (keys.some(k => /^aiia-force-v(8|9-0)/.test(k))) return self.skipWaiting();
    })
  );
});

// The page asks for the switch ("Restart now"), so a lesson or an exam is never interrupted.
self.addEventListener('message', event => { if (event.data === 'SKIP_WAITING') self.skipWaiting(); });

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k.indexOf('aiia-force') === 0 && !ALLOWED_CACHES.includes(k)).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

const offline = () => new Response(JSON.stringify({ ok: false, offline: true }), { status: 503, headers: { 'Content-Type': 'application/json' } });

// catalog.json tells the tablet what is new: network first, three seconds at most, then the saved copy
function catalogFirstFromNetwork(req) {
  const net = fetch(req, { cache: 'no-cache' }).then(res => {
    if (res && res.ok) { const copy = res.clone(); caches.open(CORE_CACHE).then(c => c.put('./catalog.json', copy)); }
    return res;
  });
  const wait = new Promise(resolve => setTimeout(() => resolve(null), 3000));
  const saved = () => caches.match('./catalog.json').then(c => c || net.catch(offline));
  return Promise.race([net, wait]).then(res => (res && res.ok ? res : saved())).catch(saved);
}

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;                       // never touch the Google Apps Script POST calls
  let url;
  try { url = new URL(req.url); } catch (e) { return; }
  if (url.origin !== self.location.origin) return;

  // The pack manager asks for the real file from the server ("Check and repair")
  if (req.cache === 'reload' || req.cache === 'no-store') { event.respondWith(fetch(req).catch(offline)); return; }
  if (/\/catalog\.json$/.test(url.pathname)) { event.respondWith(catalogFirstFromNetwork(req)); return; }

  const pack = /\/(packs|diagrams)\/|\/master_lexicon\.json$/.test(url.pathname) ? PACKS_CACHE : /\/audio\//.test(url.pathname) ? AUDIO_CACHE : '';
  event.respondWith((async () => {
    if (pack) { const p = await (await caches.open(pack)).match(req, { ignoreSearch: true }); if (p) return p; }
    const hit = await caches.match(req, { ignoreSearch: true });
    if (hit) return hit;
    try {
      const res = await fetch(req);
      if (pack && res && res.ok && res.status === 200) { const copy = res.clone(); caches.open(pack).then(c => c.put(req, copy)).catch(() => {}); }
      return res;
    } catch (e) {
      if (req.mode === 'navigate') { const shell = await caches.match('./index.html'); if (shell) return shell; }
      return offline();
    }
  })());
});
