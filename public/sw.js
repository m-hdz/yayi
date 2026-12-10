/* Lienzo Botánico — service worker
   Estrategia: red primero para navegación, caché primero para recursos estáticos.
   Los ramos compartidos viajan en el hash (#/ramo/...), así que index.html
   siempre se sirve desde caché si no hay red. */

const VERSION = 'lienzo-botanico-v3';
const BASE = new URL('./', self.location).href;
// Vite replaces this list at build time with the hashed assets so the app
// can open offline even after a single online visit.
const BUILD_ASSETS = [];
const PRECACHE = [
  BASE,
  `${BASE}index.html`,
  `${BASE}manifest.webmanifest`,
  `${BASE}icons/favicon-32.png`,
  `${BASE}icons/apple-touch-icon.png`,
  `${BASE}icons/icon-192.png`,
  `${BASE}icons/icon-512.png`,
  `${BASE}icons/maskable-512.png`,
  `${BASE}icons/og-cover.png`,
  ...BUILD_ASSETS.map((file) => `${BASE}${file}`),
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(VERSION)
      .then((cache) => cache.addAll(PRECACHE).catch(() => undefined))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== VERSION).map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((response) => {
          const copy = response.clone();
          caches.open(VERSION).then((cache) => cache.put(`${BASE}index.html`, copy));
          return response;
        })
        .catch(async () => {
          const cached = await caches.match(`${BASE}index.html`, { ignoreVary: true });
          return cached || new Response('Sin conexión', { status: 503, statusText: 'Offline' });
        }),
    );
    return;
  }

  event.respondWith(
    caches.match(request, { ignoreVary: true }).then((cached) => {
      if (cached) return cached;
      return fetch(request).then((response) => {
        if (response.ok) {
          const copy = response.clone();
          caches.open(VERSION).then((cache) => cache.put(request, copy));
        }
        return response;
      });
    }),
  );
});
