const CACHE_NAME = 'trilha-do-foco-v8';
const ASSETS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './src/styles.css',
  './src/main.js',
  './src/config/profiles.js',
  './src/data/curiosities.js',
  './src/engine/adaptive.js',
  './src/engine/audio.js',
  './src/engine/campaign.js',
  './src/engine/crew.js',
  './src/engine/game.js',
  './src/engine/memory.js',
  './src/engine/progress.js',
  './src/engine/storage.js',
  './src/engine/tts.js',
  './src/engine/worldmap.js',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS))
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  event.respondWith(
    caches.match(event.request).then((cached) => cached || fetch(event.request))
  );
});
