const CACHE_NAME = 'livetv-v51';
const CORE_ASSETS = [
  './',
  './index.html',
  './admin.html',
  './manifest.json',
  './lang.js?v=50',
  './u1.js?v=50',
  './u2.js?v=50',
  './u3.js?v=50'
];

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) =>
      Promise.allSettled(CORE_ASSETS.map((url) => cache.add(url).catch(() => {})))
    )
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET' || req.headers.has('range')) return;

  const url = new URL(req.url);
  // عدم اعتراض الروابط الخارجية أو البث المباشر أو قوائم M3U أو Firebase
  if (url.origin !== self.location.origin) return;
  if (/\.(m3u8?|ts|mpd|flv|mp4|mkv|webm|mp3|aac|ogg)(\?|$)/i.test(url.pathname)) return;

  // Network-First للملفات الأساسية لضمان وصول التحديثات فوراً
  event.respondWith(
    fetch(req, { cache: 'no-store' })
      .then((res) => {
        if (res && res.status === 200 && res.type === 'basic') {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, copy)).catch(() => {});
        }
        return res;
      })
      .catch(() => caches.match(req).then((cached) => cached || caches.match('./index.html')))
  );
});
