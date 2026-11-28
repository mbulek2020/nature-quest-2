/* Bump VERSION whenever any cached app asset changes. No user data in CacheStorage. */
const VERSION = 'v1';
const PREFIX = `nature-quest:${self.registration.scope}:`;
const CACHE = PREFIX + VERSION;
const FILES = ['./', './index.html', './styles.css', './app.js', './missions.js', './storage.js', './photos.js', './offline.js', './manifest.webmanifest', './icons/icon-192.png', './icons/icon-512.png', './icons/apple-touch-icon.png'];
const URLS = FILES.map(file => new URL(file, self.registration.scope).href);
self.addEventListener('install', event => {
  // addAll is atomic: a failed resource must never mean “offline ready”.
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(URLS)));
  // Updates intentionally wait until all old app windows close.
});
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) if (key.startsWith(PREFIX) && key !== CACHE) await caches.delete(key);
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', event => {
  const url = new URL(event.request.url);
  if (event.request.method !== 'GET' || url.origin !== self.location.origin || !url.href.startsWith(self.registration.scope)) return;
  if (event.request.mode === 'navigate') {
    event.respondWith(caches.open(CACHE).then(async cache => (await cache.match(new URL('./index.html', self.registration.scope).href)) || fetch(event.request)));
  } else if (URLS.includes(url.href)) {
    event.respondWith(caches.open(CACHE).then(async cache => (await cache.match(event.request)) || fetch(event.request)));
  }
});
self.addEventListener('message', event => {
  if (event.data?.type !== 'CHECK_OFFLINE' || !event.ports[0]) return;
  event.waitUntil((async () => {
    try {
      const cache = await caches.open(CACHE);
      let entries = await Promise.all(URLS.map(url => cache.match(url)));
      if (event.data.repair === true && entries.some(response => !response?.ok)) {
        await cache.addAll(URLS.filter((url, i) => !entries[i]?.ok));
        entries = await Promise.all(URLS.map(url => cache.match(url)));
      }
      event.ports[0].postMessage({ready: entries.every(response => response?.ok), version: VERSION});
    } catch { event.ports[0].postMessage({ready:false}); }
  })());
});
