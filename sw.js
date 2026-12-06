const CORE_CACHE = 'aiia-force-v8-6';
const AUDIO_CACHE = 'aiia-force-v8-6-audio';
const PRECACHE = ["./", "./index.html", "./manifest.json", "./icon-192.png", "./icon-512.png", "./data-english.js", "./data-stem.js", "./data-content.js", "./app.js", "./assets/airplane.jpg", "./assets/ambulance.jpg", "./assets/apple.jpg", "./assets/banana.jpg", "./assets/bee.jpg", "./assets/bicycle.jpg", "./assets/boat.jpg", "./assets/book.jpg", "./assets/bus.jpg", "./assets/butterfly.jpg", "./assets/cat.jpg", "./assets/caterpillar.jpg", "./assets/city_scene.jpg", "./assets/clock.jpg", "./assets/clownfish.jpg", "./assets/cow.jpg", "./assets/crab.jpg", "./assets/deer.jpg", "./assets/doctor.jpg", "./assets/dog.jpg", "./assets/dolphin.jpg", "./assets/duck.jpg", "./assets/elephant.jpg", "./assets/farm_scene.jpg", "./assets/firefighter.jpg", "./assets/firetruck.jpg", "./assets/frog.jpg", "./assets/garden_scene.jpg", "./assets/home_scene.jpg", "./assets/horse.jpg", "./assets/jungle_scene.jpg", "./assets/ladybug.jpg", "./assets/lamp.jpg", "./assets/lighthouse.jpg", "./assets/lion.jpg", "./assets/mango.jpg", "./assets/milk.jpg", "./assets/monkey.jpg", "./assets/ocean_scene.jpg", "./assets/octopus.jpg", "./assets/owl.jpg", "./assets/parrot.jpg", "./assets/peacock.jpg", "./assets/pineapple.jpg", "./assets/police.jpg", "./assets/rain_cloud.jpg", "./assets/rainbow.jpg", "./assets/rooster.jpg", "./assets/rose.jpg", "./assets/seagull.jpg", "./assets/sheep.jpg", "./assets/snail.jpg", "./assets/sport_cricket.jpg", "./assets/sport_football.jpg", "./assets/sport_rugby.jpg", "./assets/starfish.jpg", "./assets/sun.jpg", "./assets/sunflower.jpg", "./assets/taxi.jpg", "./assets/teacher.jpg", "./assets/tiger.jpg", "./assets/tractor.jpg", "./assets/traffic_light.jpg", "./assets/train.jpg", "./assets/turtle.jpg", "./assets/watering_can.jpg", "./assets/whale.jpg"];

self.addEventListener('install', e => {
  self.skipWaiting();
  e.waitUntil(caches.open(CORE_CACHE).then(c => c.addAll(PRECACHE)).catch(()=>{}));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CORE_CACHE && k !== AUDIO_CACHE).map(k => caches.delete(k)))));
  self.clients.claim();
});
self.addEventListener('fetch', e => {
  const url = e.request.url;
  if (url.includes('wikimedia.org')) {
    e.respondWith(caches.open(AUDIO_CACHE).then(cache => cache.match(e.request).then(hit => hit || fetch(e.request).then(res => { if (res.ok) cache.put(e.request, res.clone()); return res; }))).catch(() => caches.match(e.request)));
    return;
  }
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(hit => hit || fetch(e.request).catch(() => caches.match('./index.html'))));
});
