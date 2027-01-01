// LIVE TV v10 - Clean Offline App Shell & Bypass All Streams/Admin
const VERSION = 'live-tv-v10';
const STATIC_CACHE = VERSION + '-static';
const RUNTIME_CACHE = VERSION + '-runtime';
const IMAGE_CACHE = VERSION + '-images';

const LOCAL_FILES = [
  './',
  './index.html',
  './manifest.json',
  './lang.js?v=46',
  './u1.js?v=46',
  './u2.js?v=46',
  './u3.js?v=46',
  './lang.js',
  './u1.js',
  './u2.js',
  './u3.js',
  './icon-192.png',
  './icon-512.png'
];

const CDN_FILES = [
  'https://cdn.tailwindcss.com/',
  'https://cdn.tailwindcss.com',
  'https://fonts.googleapis.com/css2?family=Cairo:wght@400;600;700;800&display=swap',
  'https://www.gstatic.com/firebasejs/10.12.0/firebase-app-compat.js',
  'https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore-compat.js',
  'https://cdn.jsdelivr.net/npm/hls.js@1',
  'https://cdn.jsdelivr.net/npm/mpegts.js@1/dist/mpegts.min.js',
  'https://cdn.jsdelivr.net/npm/dashjs@5.3.0/dist/legacy/umd/dash.all.min.js'
];

function fetchWithTimeout(request, ms) {
  return new Promise(function(resolve, reject) {
    var done = false;
    var timer = setTimeout(function() {
      if (!done) { done = true; reject(new Error('timeout')); }
    }, ms || 12000);
    fetch(request).then(function(res) {
      if (!done) { done = true; clearTimeout(timer); resolve(res); }
    }).catch(function(err) {
      if (!done) { done = true; clearTimeout(timer); reject(err); }
    });
  });
}

self.addEventListener('install', function(event) {
  event.waitUntil((async function() {
    const cache = await caches.open(STATIC_CACHE);
    await Promise.allSettled(LOCAL_FILES.map(async function(url) {
      const res = await fetch(url);
      if (res && res.ok) await cache.put(url, res);
    }));
    await Promise.allSettled(CDN_FILES.map(async function(url) {
      try {
        const res = await fetch(url, { mode: 'cors' });
        if (res && res.ok) { await cache.put(url, res); return; }
      } catch(e) {}
      const resNoCors = await fetch(url, { mode: 'no-cors' });
      if (resNoCors) await cache.put(url, resNoCors);
    }));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', function(event) {
  event.waitUntil((async function() {
    const keys = await caches.keys();
    await Promise.all(keys.map(function(key) {
      if (key.indexOf(VERSION) !== 0) return caches.delete(key);
    }));
    await self.clients.claim();
  })());
});

function isKnownCdn(host) {
  return host === 'cdn.tailwindcss.com' ||
         host === 'fonts.googleapis.com' ||
         host === 'fonts.gstatic.com' ||
         host === 'www.gstatic.com' ||
         host === 'cdn.jsdelivr.net';
}

self.addEventListener('fetch', function(event) {
  const request = event.request;
  if (request.method !== 'GET') return;
  if (request.headers.get('range')) return;
  if (request.destination === 'video' || request.destination === 'audio') return;

  const url = new URL(request.url);
  const path = url.pathname.toLowerCase();

  // استثناء صفحة الأدمن والروابط الخاصة بالبث والفحص والقوائم
  if (/\/admin\.html$/i.test(path)) return;
  if (/\.(m3u|m3u8|ts|mp4|mkv|webm|mov|mpd|flv|mp3|aac|ogg|m4a|pls)(\?|$)/.test(path)) return;

  if (request.mode === 'navigate' && url.origin === self.location.origin) {
    event.respondWith((async function() {
      try {
        const response = await fetchWithTimeout(request, 12000);
        if (response && response.ok) {
          const cache = await caches.open(STATIC_CACHE);
          cache.put('./index.html', response.clone());
        }
        return response;
      } catch(e) {
        return (await caches.match(request, { ignoreSearch: true })) ||
               (await caches.match('./index.html', { ignoreSearch: true })) ||
               caches.match('./', { ignoreSearch: true });
      }
    })());
    return;
  }

  if (request.destination === 'image') {
    event.respondWith((async function() {
      const cached = await caches.match(request, { ignoreSearch: true });
      if (cached) return cached;
      try {
        const response = await fetchWithTimeout(request, 8000);
        if (response && (response.ok || response.type === 'opaque')) {
          const cache = await caches.open(IMAGE_CACHE);
          cache.put(request, response.clone());
        }
        return response;
      } catch(e) {
        return new Response('', { status: 404 });
      }
    })());
    return;
  }

  if (url.origin === self.location.origin && /\.(js|html|json|css)$/.test(path)) {
    event.respondWith((async function() {
      try {
        const response = await fetchWithTimeout(request, 10000);
        if (response && response.ok) {
          const cache = await caches.open(STATIC_CACHE);
          cache.put(request, response.clone());
        }
        return response;
      } catch(e) {
        const cached = await caches.match(request, { ignoreSearch: true });
        if (cached) return cached;
        throw e;
      }
    })());
    return;
  }

  if (isKnownCdn(url.hostname)) {
    event.respondWith((async function() {
      const cached = await caches.match(request, { ignoreSearch: true });
      if (cached) return cached;
      try {
        const response = await fetchWithTimeout(request, 10000);
        if (response && (response.ok || response.type === 'opaque')) {
          const cache = await caches.open(RUNTIME_CACHE);
          cache.put(request, response.clone());
        }
        return response;
      } catch(e) {
        const fallback = await caches.match(request, { ignoreSearch: true });
        if (fallback) return fallback;
        throw e;
      }
    })());
  }
});
