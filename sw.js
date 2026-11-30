const CACHE_NAME = 'trilha-do-foco-v16';
const ASSETS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './src/styles.css',
  './src/main.js',
  './src/ui/progress-panel.js',
  './src/config/profiles.js',
  './src/data/curiosities.js',
  './src/engine/adaptive.js',
  './src/engine/audio.js',
  './src/engine/campaign.js',
  './src/engine/celebration.js',
  './src/engine/crew.js',
  './src/engine/game.js',
  './src/engine/memory.js',
  './src/engine/progress.js',
  './src/engine/sprites.js',
  './src/engine/storage.js',
  './src/engine/tts.js',
  './src/engine/worldmap.js',
  './src/assets/icons/icon.svg',
  './src/assets/icons/icon-192.png',
  './src/assets/icons/icon-512.png',
  './src/assets/nave-casco.png',
  './src/assets/nave-cupula.png',
  './src/assets/nave-fogo.png',
  './src/assets/piloto-raposa.png',
  './src/assets/piloto-golfinho.png',
  './src/assets/piloto-coruja.png',
  './src/assets/boss-vagalume.png',
  './src/assets/boss-manta.png',
  './src/assets/boss-forest.png',
  './src/assets/boss-prisma.png',
  './src/assets/guardians/guardian-vagalume-portrait.png',
  './src/assets/guardians/guardian-manta-portrait.png',
  './src/assets/guardians/guardian-forest-portrait.png',
  './src/assets/guardians/guardian-prism-portrait.png',
  './src/assets/biomes/biome-river-bg.webp',
  './src/assets/biomes/biome-clouds-bg.webp',
  './src/assets/biomes/biome-forest-bg.webp',
  './src/assets/biomes/biome-nebula-bg.webp',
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
  const reqUrl = new URL(event.request.url);
  if (reqUrl.origin !== self.location.origin) return;

  const isCodeOrDoc =
    event.request.mode === 'navigate' ||
    /\.(html|js|mjs|css|webmanifest)$/i.test(reqUrl.pathname);

  if (isCodeOrDoc) {
    // Network-first para código/HTML (evita prender usuário em versão antiga) com fallback 100% offline
    event.respondWith(
      fetch(event.request)
        .then((resp) => {
          if (resp && resp.ok) {
            const clone = resp.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
          }
          return resp;
        })
        .catch(() => caches.match(event.request))
    );
    return;
  }

  // Stale-while-revalidate para imagens e assets estáticos
  event.respondWith(
    caches.match(event.request).then((cached) => {
      const net = fetch(event.request)
        .then((resp) => {
          if (resp && resp.ok) {
            const clone = resp.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
          }
          return resp;
        })
        .catch(() => cached);
      return cached || net;
    })
  );
});
