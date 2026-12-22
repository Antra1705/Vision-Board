/* Works offline after the first visit. Always tries the network first, so new deploys show up straight away. */
const CACHE = 'bloom-local';
const FILES = [
  './',
  'index.html',
  'css/app.css',
  'build/bloom.js',
  'manifest.webmanifest',
  'icons/icon.svg',
  'icons/icon-180.png',
  'icons/icon-192.png',
  'icons/icon-512.png',
];
self.addEventListener('install', (e) =>
  e.waitUntil(
    caches
      .open(CACHE)
      .then((c) => c.addAll(FILES))
      .then(() => self.skipWaiting()),
  ),
);
self.addEventListener('activate', (e) =>
  e.waitUntil(
    caches
      .keys()
      .then((k) =>
        Promise.all(k.filter((x) => x.startsWith('bloom-') && x !== CACHE).map((x) => caches.delete(x))),
      )
      .then(() => self.clients.claim()),
  ),
);
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url),
    font = /fonts\.(googleapis|gstatic)\.com$/.test(u.hostname);
  if (
    e.request.method !== 'GET' ||
    u.pathname.includes('/.netlify/functions/') ||
    /^\/(api|signin-with-chatgpt|signout-with-chatgpt|callback)(\/|$)/.test(u.pathname) ||
    (u.origin === location.origin &&
      u.pathname !== '/' &&
      !FILES.includes(u.pathname.slice(1)) &&
      !u.pathname.startsWith('/ocr/')) ||
    /\/(rest|auth)\/v1\//.test(u.pathname) ||
    (u.origin !== location.origin && !font)
  )
    return;
  const net = () =>
    fetch(e.request).then((r) => {
      if (r.ok || r.type === 'opaque') {
        const c = r.clone();
        caches.open(CACHE).then((x) => x.put(e.request, c));
      }
      return r;
    });
  e.respondWith(
    font
      ? caches.match(e.request).then((h) => h || net())
      : net().catch(() =>
          caches.match(e.request, { ignoreSearch: true }).then((h) => h || caches.match('index.html')),
        ),
  );
});

self.addEventListener('push', (event) => {
  let data = {};
  try {
    data = event.data.json();
  } catch {}
  event.waitUntil(
    self.registration.showNotification('Bloom', {
      body: data.body || 'Check your planner',
      tag: data.tag,
      icon: 'icons/icon-192.png',
      data: { route: data.route },
    }),
  );
});
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const route = event.notification.data?.route;
  const target = new URL(self.registration.scope);
  target.hash = /^(college|settings|health|day\/\d{4}-\d{2}-\d{2})$/.test(route) ? route : 'home';
  event.waitUntil(
    (async () => {
      const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
      const page = windows.find((w) => w.url.startsWith(self.registration.scope));
      if (!page) return self.clients.openWindow(target.href);
      await page.focus();
      page.postMessage({ type: 'open-reminder', route: target.hash });
    })(),
  );
});
