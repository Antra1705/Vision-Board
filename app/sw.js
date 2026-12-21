/* Works offline after the first visit. Always tries the network first, so new deploys show up straight away. */
const CACHE = 'bloom-12';
const FILES = ['./', 'index.html', 'css/app.css', 'js/config.js', 'js/store.js', 'js/art.js', 'js/look.js', 'js/ui.js', 'js/motion.js', 'js/water.js', 'js/sync.js', 'js/cloud.js', 'js/pages.js', 'js/actions.js', 'js/main.js', 'manifest.webmanifest', 'icons/icon.svg', 'icons/icon-192.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('bloom-') && x !== CACHE).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url), font = /fonts\.(googleapis|gstatic)\.com$/.test(u.hostname);
  if (e.request.method !== 'GET' || /\/(rest|auth)\/v1\//.test(u.pathname) || (u.origin !== location.origin && !font)) return;
  const net = () => fetch(e.request).then(r => { if (r.ok || r.type === 'opaque') { const c = r.clone(); caches.open(CACHE).then(x => x.put(e.request, c)); } return r; });
  e.respondWith(font ? caches.match(e.request).then(h => h || net()) : net().catch(() => caches.match(e.request, { ignoreSearch: true }).then(h => h || caches.match('index.html'))));
});
