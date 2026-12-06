const CACHE_NAME = 'manarat-alfajr-cache-v5';
const ASSETS_TO_CACHE = [
  './',
  './index.html',
  './offline.html',
  './manifest.json',
  './css/tailwind-local.css',
  './css/styles.css',
  './js/i18n.js',
  './js/data.js',
  './js/audio.js',
  './js/story.js',
  './js/world/isometric.js',
  './js/world/camera.js',
  './js/world/collision.js',
  './js/world/pathfinding.js',
  './js/world/regions.js',
  './js/world/world.js',
  './js/systems/schedules.js',
  './js/systems/economy.js',
  './js/systems/save.js',
  './js/entities/npc.js',
  './js/entities/caravan.js',
  './js/entities/animal.js',
  './js/entities/enemy.js',
  './js/render/renderer.js',
  './js/engine.js',
  './assets/char_trader.jpg',
  './assets/char_guard.jpg',
  './assets/char_scholar.jpg',
  './assets/char_craftsman.jpg',
  './assets/char_scout.jpg',
  './assets/sprites/caravan_wagon.png',
  './assets/sprites/env_palm.png',
  './assets/sprites/sand_tile.jpg',
  './assets/icons/icon-192.png',
  './assets/icons/icon-512.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS_TO_CACHE))
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((k) => k.startsWith('manarat-alfajr-cache-') && k !== CACHE_NAME)
          .map((k) => caches.delete(k))
      )
    )
  );
  self.clients.claim();
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

self.addEventListener('fetch', (event) => {
  if (event.request.mode === 'navigate') {
    event.respondWith(
      fetch(event.request).catch(() =>
        caches.match('./index.html').then((r) => r || caches.match('./offline.html'))
      )
    );
    return;
  }
  event.respondWith(
    caches.match(event.request).then((cached) => cached || fetch(event.request))
  );
});
