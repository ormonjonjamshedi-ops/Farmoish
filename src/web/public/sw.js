/* global self, caches, fetch, Request, Response */
// Shows a page of our own when the site is opened or reloaded without internet (AC59). It keeps nothing else.
// The name carries the page's SHA-256, so a changed page replaces the stored one (009-AC9). A test compares them.
const CACHE = 'offline-3256a74d';

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.add(new Request('/offline.html', { cache: 'reload' }))));
  self.skipWaiting();
});
self.addEventListener('activate', (event) => {
  event.waitUntil(caches.keys().then((names) => Promise.all(names.filter((name) => name !== CACHE).map((name) => caches.delete(name)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (event) => {
  if (event.request.mode !== 'navigate') return;
  event.respondWith(fetch(event.request).catch(async () => (await caches.match('/offline.html')) ?? Response.error()));
});
