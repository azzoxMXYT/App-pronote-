const CACHE_NAME = 'nova-shell-v2';
const APP_ROOT = new URL('./', self.registration.scope).href;
const APP_PATH = new URL(APP_ROOT).pathname;
const API_PATH = new URL('api/', APP_ROOT).pathname;
const SHELL_FILES = [
  './',
  'manifest.webmanifest',
  'favicon.svg',
  'pwa-192.png',
  'pwa-512.png',
  'apple-touch-icon.png',
  'icons/icon-192.webp',
  'icons/icon-512.webp',
].map((file) => new URL(file, APP_ROOT).href);

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(SHELL_FILES))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys.filter((key) => key.startsWith('nova-shell-') && key !== CACHE_NAME)
          .map((key) => caches.delete(key)),
      ))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin || url.pathname.startsWith(API_PATH)) return;

  if (request.mode === 'navigate' && url.pathname.startsWith(APP_PATH)) {
    event.respondWith((async () => {
      try {
        const response = await fetch(request);
        if (response.ok) await (await caches.open(CACHE_NAME)).put(APP_ROOT, response.clone());
        return response;
      } catch {
        return (await caches.match(request)) || (await caches.match(APP_ROOT));
      }
    })());
    return;
  }

  event.respondWith((async () => {
    const cached = await caches.match(request);
    if (cached) return cached;
    const response = await fetch(request);
    if (response.ok) await (await caches.open(CACHE_NAME)).put(request, response.clone());
    return response;
  })());
});
