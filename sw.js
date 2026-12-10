// Offline support. The network is always tried first, so a new version of the
// game shows up as soon as it is published; the saved copy is only used when
// there is no connection. All paths are relative to wherever the game is hosted.

const CACHE = 'chowders-bowl-v2';
const CORE = [
  './', './index.html', './manifest.webmanifest',
  './src/main.js',
  './src/core/util.js', './src/core/screen.js', './src/core/input.js', './src/core/assets.js',
  './src/core/audio.js', './src/core/save.js', './src/core/ui.js', './src/core/match3.js',
  './src/data/level.js',
  './src/scenes/run.js', './src/scenes/match.js', './src/scenes/battle.js',
  './src/scenes/boss.js', './src/scenes/defend.js', './src/scenes/end.js',
  './assets/img/atlas.json', './assets/img/chowder.webp', './assets/img/cast.webp', './assets/img/world.webp',
  './assets/img/scenery.webp', './assets/img/bg_street.webp', './assets/img/bg_park.webp',
  './assets/img/arena.webp', './assets/img/ground.webp', './assets/img/bg_market.webp', './assets/img/bg_river.webp',
  './assets/img/arena_oak.webp', './assets/img/garden.webp',
  './assets/fonts/PatrickHand.woff2', './icons/icon-192.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((c) => c.addAll(CORE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((names) => Promise.all(names.filter((n) => n !== CACHE).map((n) => caches.delete(n)))).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  event.respondWith(
    fetch(req).then((res) => {
      if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); }
      return res;
    }).catch(() => caches.match(req, { ignoreSearch: true }).then((hit) => hit || caches.match('./index.html')))
  );
});
