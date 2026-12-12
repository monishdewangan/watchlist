const CACHE_NAME = 'watchlist-shell-v15';
const APP_SHELL = [
  './',
  './index.html',
  './404.html',
  './style.css',
  './manifest.webmanifest',
  './data/seed.json',
  './js/theme-init.js',
  './js/insights.js',
  './assets/logo.svg',
  './assets/favicon-32x32.png',
  './assets/apple-touch-icon.png',
  './assets/icon-192.png',
  './assets/icon-512.png',
  './assets/fonts/plus-jakarta-sans-400.woff2',
  './assets/fonts/plus-jakarta-sans-500.woff2',
  './assets/fonts/plus-jakarta-sans-600.woff2',
  './assets/fonts/plus-jakarta-sans-700.woff2',
  './assets/fonts/fraunces-700.woff2',
  './assets/fonts/fraunces-700-italic.woff2',
  './js/data.js',
  './js/state.js',
  './js/ui.js',
  './js/storage.js',
  './js/metadata.js',
  './js/render.js',
  './js/firebase-sdk.js',
  './js/sync.js',
  './js/auth.js',
  './js/export.js',
  './js/main.js'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(APP_SHELL))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) {
    // Do not intercept cross-origin requests; Firebase falls back cleanly via dynamic import()
    return;
  }
  if (url.pathname.startsWith('/__')) return;

  // Network-first for HTML, JS, CSS, JSON, and manifest so updates land immediately when online
  const isFreshAsset =
    request.mode === 'navigate' ||
    url.pathname.endsWith('.html') ||
    url.pathname.endsWith('.js') ||
    url.pathname.endsWith('.css') ||
    url.pathname.endsWith('.json') ||
    url.pathname.endsWith('.webmanifest');
  if (isFreshAsset) {
    event.respondWith(
      fetch(request)
        .then((res) => {
          if (res && res.ok && res.type === 'basic') {
            const clone = res.clone();
            caches.open(CACHE_NAME).then((c) => c.put(request, clone));
          }
          return res;
        })
        .catch(() =>
          caches
            .match(request)
            .then(
              (cached) => cached || (request.mode === 'navigate' ? caches.match('./index.html') : undefined)
            )
        )
    );
    return;
  }

  // Stale-while-revalidate for static images & self-hosted fonts
  event.respondWith(
    caches.match(request).then((cached) => {
      const networkFetch = fetch(request)
        .then((res) => {
          if (res && res.ok && res.type === 'basic') {
            const clone = res.clone();
            caches.open(CACHE_NAME).then((c) => c.put(request, clone));
          }
          return res;
        })
        .catch(() => cached);
      return cached || networkFetch;
    })
  );
});
