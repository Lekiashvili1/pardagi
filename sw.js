// Keeps a copy of the game on the phone. The page itself is asked for fresh every
// time, so a new version shows as soon as the game is opened; everything else has
// the version in its address and never needs asking twice.
const VERSION = 'c00568d8';
const CACHE = 'pardagi-' + VERSION;
const FILES = [
  "./",
  "manifest.webmanifest",
  "css/style.css?v=c00568d8",
  "js/engine.js?v=c00568d8",
  "js/ai.js?v=c00568d8",
  "js/carpet.js?v=c00568d8",
  "js/faces.js?v=c00568d8",
  "js/art.js?v=c00568d8",
  "js/words.js?v=c00568d8",
  "js/sound.js?v=c00568d8",
  "js/line.js?v=c00568d8",
  "js/rooms-open.js?v=c00568d8",
  "js/net.js?v=c00568d8",
  "js/install.js?v=c00568d8",
  "skins/runtime/renderer.js?v=c00568d8",
  "skins/runtime/bridge.js?v=c00568d8",
  "js/game.js?v=c00568d8",
  "skins/runtime/bridge.css?v=c00568d8",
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
// The pictures of the cards are large and rarely change, so they live in a place of
// their own: a new version of the game does not download them again.
const ART = '1ffe031d';
const GALLERY = 'pardagi-art-' + ART;
const PICTURES = ["skins/art/woven/000.webp","skins/art/woven/001.webp","skins/art/woven/002.webp","skins/art/woven/003.webp","skins/art/woven/004.webp","skins/art/woven/005.webp","skins/art/woven/006.webp","skins/art/woven/007.webp","skins/art/woven/008.webp","skins/art/woven/009.webp","skins/art/woven/010.webp","skins/art/woven/011.webp","skins/art/woven/012.webp","skins/art/woven/013.webp","skins/art/woven/014.webp","skins/art/woven/015.webp","skins/art/woven/016.webp","skins/art/woven/017.webp","skins/art/woven/018.webp","skins/art/woven/019.webp","skins/art/woven/020.webp","skins/art/woven/021.webp","skins/art/woven/022.webp","skins/art/woven/023.webp","skins/art/woven/024.webp","skins/art/woven/025.webp","skins/art/woven/026.webp","skins/art/woven/027.webp","skins/art/woven/028.webp","skins/art/woven/029.webp","skins/art/woven/030.webp","skins/art/woven/031.webp","skins/art/woven/032.webp","skins/art/woven/033.webp","skins/art/woven/034.webp","skins/art/woven/035.webp","skins/art/woven/036.webp","skins/art/woven/037.webp","skins/art/woven/038.webp","skins/art/woven/039.webp","skins/art/woven/040.webp","skins/art/woven/041.webp","skins/art/woven/042.webp","skins/art/woven/043.webp","skins/art/woven/044.webp","skins/art/woven/045.webp","skins/art/woven/046.webp","skins/art/woven/047.webp","skins/art/woven/048.webp","skins/art/woven/049.webp","skins/art/woven/050.webp","skins/art/woven/051.webp","skins/art/woven/052.webp","skins/art/woven/053.webp","skins/art/woven/054.webp","skins/art/woven/055.webp","skins/art/woven/056.webp","skins/art/woven/057.webp","skins/art/woven/058.webp","skins/art/woven/059.webp","skins/art/woven/060.webp","skins/art/woven/061.webp","skins/art/woven/062.webp","skins/art/woven/063.webp","skins/art/woven/064.webp","skins/art/woven/065.webp","skins/art/woven/066.webp","skins/art/woven/067.webp","skins/art/woven/068.webp","skins/art/woven/069.webp","skins/art/woven/070.webp","skins/art/woven/071.webp","skins/art/woven/072.webp","skins/art/woven/073.webp","skins/art/woven/074.webp","skins/art/woven/075.webp","skins/art/woven/076.webp","skins/art/woven/077.webp","skins/art/woven/078.webp","skins/art/woven/079.webp","skins/art/woven/080.webp","skins/art/woven/081.webp","skins/art/woven/082.webp","skins/art/woven/083.webp","skins/art/woven/084.webp","skins/art/woven/085.webp","skins/art/woven/086.webp","skins/art/woven/087.webp","skins/art/woven/088.webp","skins/art/woven/089.webp","skins/art/enamel/000.webp","skins/art/enamel/001.webp","skins/art/enamel/002.webp","skins/art/enamel/003.webp","skins/art/enamel/004.webp","skins/art/enamel/005.webp","skins/art/enamel/006.webp","skins/art/enamel/007.webp","skins/art/enamel/008.webp","skins/art/enamel/009.webp","skins/art/enamel/010.webp","skins/art/enamel/011.webp","skins/art/enamel/012.webp","skins/art/enamel/013.webp","skins/art/enamel/014.webp","skins/art/enamel/015.webp","skins/art/enamel/016.webp","skins/art/enamel/017.webp","skins/art/enamel/018.webp","skins/art/enamel/019.webp","skins/art/enamel/020.webp","skins/art/enamel/021.webp","skins/art/enamel/022.webp","skins/art/enamel/023.webp","skins/art/enamel/024.webp","skins/art/enamel/025.webp","skins/art/enamel/026.webp","skins/art/enamel/027.webp","skins/art/enamel/028.webp","skins/art/enamel/029.webp","skins/art/enamel/030.webp","skins/art/enamel/031.webp","skins/art/enamel/032.webp","skins/art/enamel/033.webp","skins/art/enamel/034.webp","skins/art/enamel/035.webp","skins/art/enamel/036.webp","skins/art/enamel/037.webp","skins/art/enamel/038.webp","skins/art/enamel/039.webp","skins/art/enamel/040.webp","skins/art/enamel/041.webp","skins/art/enamel/042.webp","skins/art/enamel/043.webp","skins/art/enamel/044.webp","skins/art/enamel/045.webp","skins/art/enamel/046.webp","skins/art/enamel/047.webp","skins/art/enamel/048.webp","skins/art/enamel/049.webp","skins/art/enamel/050.webp","skins/art/enamel/051.webp","skins/art/enamel/052.webp","skins/art/enamel/053.webp","skins/art/enamel/054.webp","skins/art/enamel/055.webp","skins/art/enamel/056.webp","skins/art/enamel/057.webp","skins/art/enamel/058.webp","skins/art/enamel/059.webp","skins/art/enamel/060.webp","skins/art/enamel/061.webp","skins/art/enamel/062.webp","skins/art/enamel/063.webp","skins/art/enamel/064.webp","skins/art/enamel/065.webp","skins/art/enamel/066.webp","skins/art/enamel/067.webp","skins/art/enamel/068.webp","skins/art/enamel/069.webp","skins/art/enamel/070.webp","skins/art/enamel/071.webp","skins/art/enamel/072.webp","skins/art/enamel/073.webp","skins/art/enamel/074.webp","skins/art/enamel/075.webp","skins/art/enamel/076.webp","skins/art/enamel/077.webp","skins/art/enamel/078.webp","skins/art/enamel/079.webp","skins/art/enamel/080.webp","skins/art/enamel/081.webp","skins/art/enamel/082.webp","skins/art/enamel/083.webp","skins/art/enamel/084.webp","skins/art/enamel/085.webp","skins/art/enamel/086.webp","skins/art/enamel/087.webp","skins/art/enamel/088.webp","skins/art/enamel/089.webp","skins/art/illustrated/000.webp","skins/art/illustrated/001.webp","skins/art/illustrated/002.webp","skins/art/illustrated/003.webp","skins/art/illustrated/004.webp","skins/art/illustrated/005.webp","skins/art/illustrated/006.webp","skins/art/illustrated/007.webp","skins/art/illustrated/008.webp","skins/art/illustrated/009.webp","skins/art/illustrated/010.webp","skins/art/illustrated/011.webp","skins/art/illustrated/012.webp","skins/art/illustrated/013.webp","skins/art/illustrated/014.webp","skins/art/illustrated/015.webp","skins/art/illustrated/016.webp","skins/art/illustrated/017.webp","skins/art/illustrated/018.webp","skins/art/illustrated/019.webp","skins/art/illustrated/020.webp","skins/art/illustrated/021.webp","skins/art/illustrated/022.webp","skins/art/illustrated/023.webp","skins/art/illustrated/024.webp","skins/art/illustrated/025.webp","skins/art/illustrated/026.webp","skins/art/illustrated/027.webp","skins/art/illustrated/028.webp","skins/art/illustrated/029.webp","skins/art/illustrated/030.webp","skins/art/illustrated/031.webp","skins/art/illustrated/032.webp","skins/art/illustrated/033.webp","skins/art/illustrated/034.webp","skins/art/illustrated/035.webp","skins/art/illustrated/036.webp","skins/art/illustrated/037.webp","skins/art/illustrated/038.webp","skins/art/illustrated/039.webp","skins/art/illustrated/040.webp","skins/art/illustrated/041.webp","skins/art/illustrated/042.webp","skins/art/illustrated/043.webp","skins/art/illustrated/044.webp","skins/art/illustrated/045.webp","skins/art/illustrated/046.webp","skins/art/illustrated/047.webp","skins/art/illustrated/048.webp","skins/art/illustrated/049.webp","skins/art/illustrated/050.webp","skins/art/illustrated/051.webp","skins/art/illustrated/052.webp","skins/art/illustrated/053.webp","skins/art/illustrated/054.webp","skins/art/illustrated/055.webp","skins/art/illustrated/056.webp","skins/art/illustrated/057.webp","skins/art/illustrated/058.webp","skins/art/illustrated/059.webp","skins/art/illustrated/060.webp","skins/art/illustrated/061.webp","skins/art/illustrated/062.webp","skins/art/illustrated/063.webp","skins/art/illustrated/064.webp","skins/art/illustrated/065.webp","skins/art/illustrated/066.webp","skins/art/illustrated/067.webp","skins/art/illustrated/068.webp","skins/art/illustrated/069.webp","skins/art/illustrated/070.webp","skins/art/illustrated/071.webp","skins/art/illustrated/072.webp","skins/art/illustrated/073.webp","skins/art/illustrated/074.webp","skins/art/illustrated/075.webp","skins/art/illustrated/076.webp","skins/art/illustrated/077.webp","skins/art/illustrated/078.webp","skins/art/illustrated/079.webp","skins/art/illustrated/080.webp","skins/art/illustrated/081.webp","skins/art/illustrated/082.webp","skins/art/illustrated/083.webp","skins/art/illustrated/084.webp","skins/art/illustrated/085.webp","skins/art/illustrated/086.webp","skins/art/illustrated/087.webp","skins/art/illustrated/088.webp","skins/art/illustrated/089.webp"];
let filling = null;
async function fill(first) { // the style in use comes first; one missing picture spoils nothing, it is tried again next time
  const c = await caches.open(GALLERY), have = new Set((await c.keys()).map(r => new URL(r.url).pathname));
  const list = PICTURES.filter(p => !have.has(new URL(p, self.registration.scope).pathname)).sort((a, b) => b.includes(`/${first}/`) - a.includes(`/${first}/`));
  for (let i = 0; i < list.length; i += 6) await Promise.all(list.slice(i, i + 6).map(p => c.add(p).catch(() => {})));
}
self.addEventListener('message', e => { if (e.data?.gallery) e.waitUntil(filling ||= fill(String(e.data.gallery)).finally(() => { filling = null; })); });
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(all => Promise.all(all.filter(k => k.startsWith('pardagi-') && k !== CACHE && k !== GALLERY).map(k => caches.delete(k)))).then(() => self.clients.claim()));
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
  e.respondWith(caches.match(r).then(hit => hit || fetch(r).then(res => { if (res.ok) { const copy = res.clone(); caches.open(url.pathname.includes('/skins/art/') ? GALLERY : CACHE).then(c => c.put(r, copy)); } return res; })));
});
