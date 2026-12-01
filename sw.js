const CACHE_NAME = 'lsyun-shell-v3';
const APP_SHELL = [
  '/lsyun/',
  '/lsyun/index.html',
  '/lsyun/styles.css',
  '/lsyun/app.js',
  '/lsyun/manifest.webmanifest',
  '/lsyun/apple-touch-icon.png',
  '/lsyun/icon-192.png',
  '/lsyun/icon-512.png',
  '/lsyun/favicon.ico',
  '/lsyun/og-cover.jpg',
  '/lsyun/assets/favicon.svg',
  '/lsyun/mashan-subset.ttf',
  '/lsyun/site-qr.svg'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(APP_SHELL))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys
        .filter((key) => key !== CACHE_NAME)
        .map((key) => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET' || request.url.startsWith('https://events.vercount.one')) return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((response) => {
          const copy = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
          return response;
        })
        .catch(() => caches.match('/lsyun/index.html'))
    );
    return;
  }

  event.respondWith(
    caches.match(request).then((cached) => {
      if (cached) return cached;
      return fetch(request).then((response) => {
        if (response.ok) {
          const copy = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
        }
        return response;
      });
    })
  );
});
