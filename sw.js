// Pocket GBC service worker — caches the app shell so it runs offline.
const CACHE = 'pocket-gbc-v7';
const ASSETS = ['./', './index.html', './wasmboy.js', './manifest.webmanifest',
  './icons/icon-192.png', './icons/icon-512.png', './icons/icon-maskable-512.png', './icons/apple-touch-icon.png'];
self.addEventListener('install', e => {
  // cache:'reload' skips the browser's HTTP cache so an update never stores stale files
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  // Network-first for the page (so updates arrive), cache-first for everything else.
  if (e.request.mode === 'navigate') {
    // Only the app shell is stored as index.html; other pages (the N64 engine frame) keep their own entry.
    const path = new URL(e.request.url).pathname;
    const key = /\/(index\.html)?$/.test(path) ? './index.html' : e.request;
    e.respondWith(fetch(e.request, { cache: 'no-cache' }).then(r => {
      if (r.ok) { const c = r.clone(); caches.open(CACHE).then(x => x.put(key, c)); }
      return r;
    }).catch(() => caches.match(key)));
    return;
  }
  e.respondWith(caches.match(e.request).then(hit => hit || fetch(e.request).then(r => {
    if (r.ok) { const c = r.clone(); caches.open(CACHE).then(x => x.put(e.request, c)); }
    return r;
  })));
});
