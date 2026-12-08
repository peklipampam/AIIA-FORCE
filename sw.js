'use strict';

// AIIA FORCE v9.0.2 — Hardened Offline-First Service Worker
// Preserves CORE, PACKS, and AUDIO caches; bypasses non-GET & cross-origin API calls.
const CORE_CACHE = 'aiia-force-v9-0-2';
const PACKS_CACHE = 'aiia-force-v9-0-2-packs';
const AUDIO_CACHE = 'aiia-force-v9-0-2-audio';
const ALLOWED_CACHES = [CORE_CACHE, PACKS_CACHE, AUDIO_CACHE];

const PRECACHE = [
  './',
  './index.html',
  './manifest.json',
  './icon-192.png',
  './icon-512.png',
  './data-english.js',
  './data-stem.js',
  './data-content.js',
  './app.js',
  './v9-engines.js',
  './catalog.json',
  './master_lexicon.json',
  './assets/airplane.jpg', './assets/ambulance.jpg', './assets/apple.jpg', './assets/banana.jpg',
  './assets/bee.jpg', './assets/bicycle.jpg', './assets/boat.jpg', './assets/book.jpg',
  './assets/bus.jpg', './assets/butterfly.jpg', './assets/cat.jpg', './assets/caterpillar.jpg',
  './assets/city_scene.jpg', './assets/clock.jpg', './assets/clownfish.jpg', './assets/cow.jpg',
  './assets/crab.jpg', './assets/deer.jpg', './assets/doctor.jpg', './assets/dog.jpg',
  './assets/dolphin.jpg', './assets/duck.jpg', './assets/elephant.jpg', './assets/farm_scene.jpg',
  './assets/firefighter.jpg', './assets/firetruck.jpg', './assets/frog.jpg', './assets/garden_scene.jpg',
  './assets/home_scene.jpg', './assets/horse.jpg', './assets/jungle_scene.jpg', './assets/ladybug.jpg',
  './assets/lamp.jpg', './assets/lighthouse.jpg', './assets/lion.jpg', './assets/mango.jpg',
  './assets/milk.jpg', './assets/monkey.jpg', './assets/ocean_scene.jpg', './assets/octopus.jpg',
  './assets/owl.jpg', './assets/parrot.jpg', './assets/peacock.jpg', './assets/pineapple.jpg',
  './assets/police.jpg', './assets/rain_cloud.jpg', './assets/rainbow.jpg', './assets/rooster.jpg',
  './assets/rose.jpg', './assets/seagull.jpg', './assets/sheep.jpg', './assets/snail.jpg',
  './assets/sport_cricket.jpg', './assets/sport_football.jpg', './assets/sport_rugby.jpg',
  './assets/starfish.jpg', './assets/sun.jpg', './assets/sunflower.jpg', './assets/taxi.jpg',
  './assets/teacher.jpg', './assets/tiger.jpg', './assets/tractor.jpg', './assets/traffic_light.jpg',
  './assets/train.jpg', './assets/turtle.jpg', './assets/watering_can.jpg', './assets/whale.jpg'
];

self.addEventListener('install', event => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CORE_CACHE).then(cache =>
      Promise.allSettled(
        PRECACHE.map(url =>
          cache.add(url).catch(err => {
            console.warn('[AIIA SW] Precache skipped:', url, err && err.message);
          })
        )
      )
    )
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys =>
        Promise.all(
          keys
            .filter(key => !ALLOWED_CACHES.includes(key))
            .map(key => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const req = event.request;
  // Never intercept non-GET (e.g. POST to Google Apps Script) or cross-origin requests
  if (req.method !== 'GET') return;
  let reqUrl;
  try {
    reqUrl = new URL(req.url);
  } catch (e) {
    return;
  }
  if (reqUrl.origin !== self.location.origin) return;

  // Same-origin static assets & offline packs: cache-first across CORE, PACKS, and AUDIO caches
  event.respondWith(
    caches.match(req, { ignoreSearch: true }).then(cached => {
      if (cached) return cached;
      return fetch(req).catch(() => {
        // Only fall back to app shell on top-level HTML document navigation;
        // never return HTML for missing JSON packs or images.
        if (req.mode === 'navigate') {
          return caches.match('./index.html');
        }
        return new Response(JSON.stringify({ ok: false, offline: true }), {
          status: 503,
          headers: { 'Content-Type': 'application/json' }
        });
      });
    })
  );
});
