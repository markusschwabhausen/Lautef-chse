
const CACHE = 'fuchslaut-offline-v3';
const HOME = new URL('./index.html', self.registration.scope).href;
const ASSETS = [
  './index.html',
  './manifest.json',
  './icon-192.png',
  './icon-512.png'
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE)
      .then(cache => cache.addAll(
        ASSETS.map(url => new Request(url, {cache:'reload'}))
      ))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(
        keys.filter(k =>
          k.startsWith('fuchslaut-offline-') && k !== CACHE
        ).map(k => caches.delete(k))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const req = event.request;
  if(req.method !== 'GET' || !req.url.startsWith(self.registration.scope)) return;

  if(req.mode === 'navigate') {
    event.respondWith(
      fetch(req).then(async response => {
        if(!response.ok) throw new Error('Navigation failed');
        const url = new URL(req.url);
        const base = new URL(self.registration.scope);
        if(url.pathname === base.pathname || url.pathname === new URL(HOME).pathname) {
          const cache = await caches.open(CACHE);
          await cache.put(HOME, response.clone());
        }
        return response;
      }).catch(async () =>
        (await caches.match(HOME)) || Response.error()
      )
    );
  } else {
    event.respondWith(
      caches.match(req).then(hit => hit || fetch(req))
    );
  }
});
