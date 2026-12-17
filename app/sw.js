// Offline copy for the home-screen app. Serve this file next to index.html (same folder, https).
const CACHE = 'soul-layers-v4';
const FILES = ['./', './manifest.webmanifest', './icon-192.png', './icon-512.png', './icon-maskable-512.png', './apple-touch-icon.png', './favicon-64.png'];
const PAGE = new URL('./', self.registration.scope).href;

self.addEventListener('install', e => {
  // cache: 'reload' skips the browser's HTTP cache, so a new worker starts from the files on the site now
  e.waitUntil(caches.open(CACHE)
    .then(c => Promise.all(FILES.map(f => c.add(new Request(f, {cache: 'reload'})).catch(() => null))))
    .then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

// One cache entry per file, whatever query string a shared link adds (?fbclid=, ?utm_source=).
// The page is always stored under './', so every launch refreshes the copy that the next launch opens.
function keyOf(req){
  const u = new URL(req.url);
  if(req.mode === 'navigate' && /\/(index\.html)?$/.test(u.pathname)) return PAGE;
  return u.origin + u.pathname;
}

// cached copy first (opens instantly and offline), refreshed in the background for the next launch
self.addEventListener('fetch', e => {
  const req = e.request;
  if(req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  const key = keyOf(req);
  const net = fetch(req).then(res => {
    if(!res.ok || res.type !== 'basic' || res.redirected) return res;
    const copy = res.clone();
    return caches.open(CACHE).then(c => c.put(key, copy)).then(() => res, () => res);
  });
  e.waitUntil(net.catch(() => null));   // keep the worker alive until the fresh copy is stored
  e.respondWith(caches.open(CACHE).then(c => c.match(key)).then(hit => hit || net));
});
