// Mornye Neo: show a friendly offline page when a navigation cannot reach the network.
const CACHE = 'mornye-neo-offline-v1';
const OFFLINE_URL = '/offline.html';

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE)
      .then(cache => cache.add(OFFLINE_URL))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(key => key !== CACHE).map(key => caches.delete(key))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', event => {
  if (event.request.mode !== 'navigate') return;
  // Network first: live pages and release data are never served stale.
  event.respondWith(fetch(event.request).catch(() => caches.match(OFFLINE_URL)));
});
