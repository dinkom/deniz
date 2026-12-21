// Deniz — service worker. Povećaj VERZIJU pri svakoj promjeni datoteka.
const VERZIJA = 'deniz-v2';
const FILES = ['./', 'index.html', 'app.js', 'data.js', 'manifest.json', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png', 'bg.jpg'];
self.addEventListener('install', e => { e.waitUntil(caches.open(VERZIJA).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' }))))); self.skipWaiting(); });
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('deniz-') && k !== VERZIJA).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request; if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin === self.location.origin) {
    // mreža prvo (uvijek najnovija verzija), predmemorija kad nema interneta
    e.respondWith(fetch(req, { cache: 'no-cache' }).then(res => {
      if (res.ok) { const copy = res.clone(); caches.open(VERZIJA).then(c => c.put(req, copy)); }
      return res;
    }).catch(() => caches.match(req, { ignoreSearch: true }).then(r => r || caches.match('index.html'))));
  } else if (url.hostname.includes('fonts.g')) {
    e.respondWith(caches.match(req).then(r => r || fetch(req).then(res => { const copy = res.clone(); caches.open(VERZIJA).then(c => c.put(req, copy)); return res; })));
  }
});
