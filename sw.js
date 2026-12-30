// Keeps a copy of the game on the phone. The page itself is asked for fresh every
// time, so a new version shows as soon as the game is opened; everything else has
// the version in its address and never needs asking twice.
const VERSION = '225944e1';
const CACHE = 'pardagi-' + VERSION;
const FILES = [
  "./",
  "manifest.webmanifest",
  "css/style.css?v=225944e1",
  "js/engine.js?v=225944e1",
  "js/ai.js?v=225944e1",
  "js/carpet.js?v=225944e1",
  "js/faces.js?v=225944e1",
  "js/art.js?v=225944e1",
  "js/words.js?v=225944e1",
  "js/sound.js?v=225944e1",
  "js/line.js?v=225944e1",
  "js/rooms-open.js?v=225944e1",
  "js/net.js?v=225944e1",
  "js/install.js?v=225944e1",
  "js/game.js?v=225944e1",
  "fonts/noto-sans-georgian-georgian-400-normal.woff2",
  "fonts/noto-sans-georgian-georgian-700-normal.woff2",
  "fonts/noto-sans-georgian-georgian-900-normal.woff2",
  "fonts/overlock-latin-400-normal.woff2",
  "fonts/overlock-latin-700-normal.woff2",
  "fonts/overlock-latin-900-normal.woff2",
  "fonts/overlock-latin-ext-400-normal.woff2",
  "fonts/overlock-latin-ext-700-normal.woff2",
  "fonts/overlock-latin-ext-900-normal.woff2",
  "icons/icon-32.png",
  "icons/icon-180.png",
  "icons/icon-192.png"
];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(all => Promise.all(all.filter(k => k.startsWith('pardagi-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const r = e.request, url = new URL(r.url);
  if (r.method !== 'GET' || url.origin !== location.origin) return;
  if (url.searchParams.has('now') || url.pathname.endsWith('.apk')) return; // the look for a newer version, and the Android app
  if (r.mode === 'navigate') {
    e.respondWith((async () => {
      const cache = await caches.open(CACHE), late = new Promise((_, no) => setTimeout(no, 4000));
      try { const fresh = await Promise.race([fetch('./', { cache: 'no-cache' }), late]); if (fresh.ok) { cache.put('./', fresh.clone()); return fresh; } } catch { /* offline or slow */ }
      return (await cache.match('./')) || fetch(r);
    })());
    return;
  }
  e.respondWith(caches.match(r).then(hit => hit || fetch(r).then(res => { if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(r, copy)); } return res; })));
});
