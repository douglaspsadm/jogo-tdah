const CACHE_NAME = 'trilha-do-foco-v23';
const ASSETS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './src/styles.css',
  './src/main.js',
  './src/state/app-state.js',
  './src/ui/a11y-modal.js',
  './src/ui/progress-panel.js',
  './src/ui/screen-controller.js',
  './src/ui/mission-controller.js',
  './src/ui/memory-controller.js',
  './src/config/worlds.js',
  './src/config/profiles.js',
  './src/data/curiosities.js',
  './src/engine/adaptive.js',
  './src/engine/audio.js',
  './src/engine/campaign.js',
  './src/engine/celebration.js',
  './src/engine/crew.js',
  './src/engine/game.js',
  './src/engine/game-renderer.js',
  './src/engine/ids.js',
  './src/engine/memory.js',
  './src/engine/progress.js',
  './src/engine/sprites.js',
  './src/engine/storage.js',
  './src/engine/tts.js',
  './src/engine/worldmap.js',
  './src/assets/icons/icon.svg',
  './src/assets/icons/icon-192.png',
  './src/assets/icons/icon-512.png',
  './src/assets/icons/icon-192-maskable.png',
  './src/assets/icons/icon-512-maskable.png',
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

// Precache atômico de todos os ES Modules e assets antes de promover a nova versão (anti-version-skew)
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(ASSETS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
      )
      .then(() => self.clients.claim())
  );
});

function isCacheableResponse(resp) {
  return Boolean(resp && resp.ok && resp.type === 'basic');
}

function matchCachedDoc(request) {
  return caches.match(request, { ignoreSearch: true }).then((cached) => {
    if (cached) return cached;
    if (request.mode === 'navigate') {
      return caches.match('./index.html', { ignoreSearch: true });
    }
    return Response.error();
  });
}

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  const reqUrl = new URL(event.request.url);
  if (reqUrl.origin !== self.location.origin) return;

  const isCodeOrDoc =
    event.request.mode === 'navigate' ||
    /\.(html|js|mjs|css|webmanifest)$/i.test(reqUrl.pathname);

  if (isCodeOrDoc) {
    // Network-first para código/HTML com fallback 100% offline (inclusive em respostas 5xx)
    event.respondWith(
      fetch(event.request)
        .then(async (resp) => {
          if (resp && resp.status >= 500) {
            return matchCachedDoc(event.request);
          }
          if (isCacheableResponse(resp)) {
            const clone = resp.clone();
            try {
              const cache = await caches.open(CACHE_NAME);
              await cache.put(event.request, clone);
            } catch {
              // Falha de gravação no cache não impede entregar a resposta da rede
            }
          }
          return resp;
        })
        .catch(() => matchCachedDoc(event.request))
    );
    return;
  }

  // Stale-while-revalidate para imagens e assets estáticos:
  // cria a promessa de atualização e registra event.waitUntil() de forma síncrona.
  const updatePromise = fetch(event.request)
    .then(async (resp) => {
      if (isCacheableResponse(resp)) {
        const clone = resp.clone();
        try {
          const cache = await caches.open(CACHE_NAME);
          await cache.put(event.request, clone);
        } catch {
          // Falha pontual de gravação no cache mantém a cópia anterior intacta
        }
      }
      return resp;
    })
    .catch(() => null);

  event.waitUntil(updatePromise.then(() => undefined));

  event.respondWith(
    caches.match(event.request, { ignoreSearch: true }).then((cached) => {
      if (cached) return cached;
      return updatePromise.then((resp) => resp || Response.error());
    })
  );
});
