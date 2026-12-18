// Offline support. App shell and hashed build assets are cached; everything else
// (Google sign-in and the Drive API) always goes to the network.
// All paths are relative to this file, so the app works from any folder of a site.
const CACHE = 'cutroom-v2';
const BASE = new URL('./', self.location).href;
const INDEX = BASE + 'index.html';
const SHELL = [BASE, INDEX, BASE + 'manifest.webmanifest', BASE + 'icon.svg'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('cutroom-') && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (e) => {
  const url = e.request.url;
  // Only this app's own files; other apps on the same site are left alone.
  if (e.request.method !== 'GET' || !url.startsWith(BASE)) return;
  if (e.request.mode === 'navigate') {
    // Network first for the page, so updates arrive; fall back to the cached shell offline.
    e.respondWith(
      fetch(e.request)
        .then((res) => {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(INDEX, copy));
          return res;
        })
        .catch(() => caches.match(INDEX)),
    );
    return;
  }
  // Cache first for static assets (Vite gives them content-hashed names).
  e.respondWith(
    caches.match(e.request).then(
      (hit) =>
        hit ||
        fetch(e.request).then((res) => {
          if (res.ok && (url.startsWith(BASE + 'assets/') || SHELL.includes(url) || url.endsWith('.png'))) {
            const copy = res.clone();
            caches.open(CACHE).then((c) => c.put(e.request, copy));
          }
          return res;
        }),
    ),
  );
});
