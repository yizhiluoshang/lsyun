const CACHE_NAME = 'lsyun-shell-v45';
const MAX_CACHE_ENTRIES = 64;
const APP_SHELL = [
  './',
  './index.html',
  './404.html',
  './styles.css',
  './app.js',
  './js/scene-engine.js',
  './js/email.js',
  './js/visit-counter.js',
  './js/offline.js',
  './manifest.webmanifest',
  './robots.txt',
  './sitemap.xml',
  './apple-touch-icon.png',
  './icon-192.png',
  './icon-512.png',
  './icon-192.webp',
  './icon-512.webp',
  './favicon.ico',
  './og-cover.jpg',
  './og-cover.webp',
  './og-cover-dark.webp',
  './assets/favicon.svg',
  './mashan-subset.ttf'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => Promise.allSettled(APP_SHELL.map((asset) => cache.add(asset))))
      .then(() => self.skipWaiting())
      .catch((error) => {
        console.warn('Service worker shell cache failed:', error);
        return self.skipWaiting();
      })
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys
        .filter((key) => key !== CACHE_NAME)
        .map((key) => caches.delete(key))))
      .then(() => self.clients.claim())
      .catch(() => {})
  );
});

function isCacheable(response) {
  return response.ok && response.status !== 404 && response.status !== 500;
}

async function trimCache(cache) {
  const keys = await cache.keys();
  if (keys.length <= MAX_CACHE_ENTRIES) return;
  const excess = keys.slice(0, keys.length - MAX_CACHE_ENTRIES);
  await Promise.all(excess.map((request) => cache.delete(request)));
}

function cacheResponse(request, response) {
  if (!isCacheable(response) || response.bodyUsed) return;
  const copy = response.clone();
  caches.open(CACHE_NAME)
    .then(async (cache) => {
      await cache.put(request, copy);
      await trimCache(cache);
    })
    .catch(() => {});
}

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET' || request.url.startsWith('https://events.vercount.one')) return;

  const url = new URL(request.url);
  if (!url.protocol.startsWith('http')) return;
  if (url.origin !== self.location.origin) return;

  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((response) => {
          cacheResponse(request, response);
          return response;
        })
        .catch(() => {
          const fallback = new URL(request.url).pathname === '/' ? './index.html' : './404.html';
          return caches.match(fallback);
        })
    );
    return;
  }

  event.respondWith(
    caches.match(request).then((cached) => {
      const network = fetch(request)
        .then((response) => {
          cacheResponse(request, response);
          return response;
        })
        .catch(() => cached);

      return cached || network;
    }).catch(() => cached || new Response('Offline', { status: 503 }))
  );
});
