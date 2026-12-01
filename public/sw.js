/* Petalli service worker.
 *
 * 1. Offline: the app (page, scripts, styles, fonts, icons) is kept in a cache,
 *    so Petalli opens with no connection. Your data never goes through here;
 *    it lives in IndexedDB.
 * 2. Updates: a new version downloads in the background and waits. The app
 *    shows "Petalli x.y.z is ready · Update"; tapping it (or reopening the app
 *    fully) switches over.
 * 3. Push notifications from your garden friend. Messages arrive end-to-end
 *    encrypted for this browser; the browser decrypts them before this runs.
 *
 * The build fills in VERSION and PRECACHE (see vite.config.ts). In
 * development both stay empty and nothing is cached.
 */

const VERSION = 'dev' /* version */;
const PRECACHE = [] /* precache */;
const CACHE = `petalli-${VERSION}`;

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      if (PRECACHE.length > 0) await (await caches.open(CACHE)).addAll(PRECACHE);
      // The very first install takes over at once; later versions wait for "Update".
      if (!self.registration.active) await self.skipWaiting();
    })(),
  );
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      for (const key of await caches.keys()) if (key.startsWith('petalli-') && key !== CACHE) await caches.delete(key);
      await self.clients.claim();
    })(),
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (PRECACHE.length === 0 || req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return; // the cloud and anything else go straight to the network
  // Every page of the app is the same single page.
  if (req.mode === 'navigate') {
    event.respondWith(caches.match('/', { cacheName: CACHE, ignoreVary: true }).then((hit) => hit || fetch(req)));
    return;
  }
  // App files: from the cache, or fetched once and kept (e.g. fonts for other alphabets).
  if (PRECACHE.includes(url.pathname) || url.pathname.startsWith('/assets/')) {
    event.respondWith(
      caches.match(req, { cacheName: CACHE, ignoreVary: true }).then(
        (hit) =>
          hit ||
          fetch(req).then((res) => {
            if (res.ok && url.pathname.startsWith('/assets/')) {
              const copy = res.clone();
              caches.open(CACHE).then((c) => c.put(req, copy));
            }
            return res;
          }),
      ),
    );
  }
});

self.addEventListener('push', (event) => {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch {
    data = { body: event.data ? event.data.text() : '' };
  }
  const title = data.title || 'Petalli 🌸';
  event.waitUntil(
    self.registration.showNotification(title, {
      body: data.body || '',
      tag: data.tag || 'petalli',
      icon: '/icon-192.png',
      data: { url: data.url || '/' },
    }),
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const url = new URL((event.notification.data && event.notification.data.url) || '/', self.location.origin).href;
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((windows) => {
      for (const w of windows) {
        if (w.url.startsWith(self.location.origin) && 'focus' in w) {
          w.navigate(url).catch(() => {});
          return w.focus();
        }
      }
      return self.clients.openWindow(url);
    }),
  );
});
