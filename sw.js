const CACHE = 'livetv-v1';
const ASSETS = ['./', './index.html', './manifest.json', 'https://cdn.tailwindcss.com', 'https://cdn.jsdelivr.net/npm/hls.js@1', 'https://cdn.jsdelivr.net/npm/mpegts.js@1/dist/mpegts.min.js'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => Promise.all(ASSETS.map(u => c.add(u).catch(() => {})))));
  self.skipWaiting();
});
self.addEventListener('activate', e => { e.waitUntil(self.clients.claim()); });
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || e.request.url.includes('firestore.googleapis.com') || e.request.url.includes('identitytoolkit')) return;
  e.respondWith(
    fetch(e.request).then(res => {
      if (res && res.status === 200) { const cl = res.clone(); caches.open(CACHE).then(c => c.put(e.request, cl)); }
      return res;
    }).catch(() => caches.match(e.request).then(r => r || caches.match('./index.html')))
  );
});
