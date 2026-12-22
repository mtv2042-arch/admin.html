// LIVE TV *6 - Offline for GitHub Pages
// ملي تبدل index.html ولا app.js تبديل مهم، بدل v6 بـ v7
const VERSION = 'live-tv-v6';
const STATIC_CACHE = VERSION + '-static';
const RUNTIME_CACHE = VERSION + '-runtime';
const IMAGE_CACHE = VERSION + '-images';
const LOCAL_FILES = ['./', './index.html', './app.js', './manifest.json', './icon-192.png', './icon-512.png'];
const CDN_FILES = [
  'https://www.gstatic.com/firebasejs/10.12.0/firebase-app-compat.js',
  'https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore-compat.js',
  'https://cdn.jsdelivr.net/npm/hls.js@1',
  'https://cdn.jsdelivr.net/npm/mpegts.js@1/dist/mpegts.min.js'
];

self.addEventListener('install', function(event) {
  event.waitUntil((async function() {
    const cache = await caches.open(STATIC_CACHE);
    await Promise.allSettled(LOCAL_FILES.map(function(url){ return cache.add(url); }));
    await Promise.allSettled(CDN_FILES.map(async function(url){
      const response = await fetch(url, { mode: 'no-cors' });
      await cache.put(url, response);
    }));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', function(event) {
  event.waitUntil((async function() {
    const keys = await caches.keys();
    await Promise.all(keys.map(function(key){
      if (key.indexOf(VERSION) !== 0) return caches.delete(key);
    }));
    await self.clients.claim();
  })());
});

function isStreamOrFirebase(url) {
  const host = url.hostname, path = url.pathname.toLowerCase();
  if (host === 'firestore.googleapis.com') return true;
  if (host.indexOf('youtube.com') !== -1) return true;
  if (host.indexOf('vimeo.com') !== -1) return true;
  if (host.indexOf('dailymotion.com') !== -1) return true;
  if (host.indexOf('tiktok.com') !== -1) return true;
  if (host.indexOf('facebook.com') !== -1) return true;
  if (host.indexOf('drive.google.com') !== -1) return true;
  return /\.(m3u8|ts|mp4|mkv|webm|mov|mpd)$/.test(path);
}

self.addEventListener('fetch', function(event) {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (isStreamOrFirebase(url)) return;

  if (request.mode === 'navigate') {
    event.respondWith((async function(){
      try {
        const response = await fetch(request);
        const cache = await caches.open(STATIC_CACHE);
        cache.put('./index.html', response.clone());
        return response;
      } catch(e) {
        return (await caches.match('./index.html', { ignoreSearch: true })) ||
               caches.match('./', { ignoreSearch: true });
      }
    })());
    return;
  }

  if (request.destination === 'image') {
    event.respondWith((async function(){
      const cached = await caches.match(request, { ignoreSearch: true });
      if (cached) return cached;
      const response = await fetch(request);
      if (response && (response.ok || response.type === 'opaque')) {
        const cache = await caches.open(IMAGE_CACHE);
        cache.put(request, response.clone());
      }
      return response;
    })());
    return;
  }

  if (url.origin === self.location.origin && /\.(js|html|json)$/.test(url.pathname)) {
    event.respondWith((async function(){
      try {
        const response = await fetch(request);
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

  event.respondWith((async function(){
    const cached = await caches.match(request);
    if (cached) return cached;
    try {
      const response = await fetch(request);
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
});
