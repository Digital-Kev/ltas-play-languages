/* Makes the game work with no internet. The whole game is one page, so caching it is enough.
   Online: always try the network first so updates arrive. Offline: use the saved copy. */
const CACHE = 'lats-lang-v18';
const FAMILY = CACHE.replace(/\d+$/, '');
const FILES = ['./', './index.html', './manifest.webmanifest', './icon.svg', './icon-192.png', './icon-512.png', './icon-maskable-512.png'];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      // Only clear this site's own older copies ("lats-v28" for "lats-v29"): a second test copy of
      // the game on the same web address keeps its own cache ("lats-lang-v1").
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE && k.startsWith(FAMILY)).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  // The How to Play video is asked for in pieces (iPhones insist on it): the browser fetches it itself, and it is not saved.
  if (req.headers.has('range') || req.url.endsWith('.mp4')) return;
  event.respondWith(
    fetch(req, { cache: 'no-cache' })
      .then((res) => {
        if (res.ok) {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(req, copy));
        }
        return res;
      })
      .catch(() => caches.match(req).then((hit) => hit || caches.match('./index.html'))),
  );
});
