/* Offline-first Service Worker for Hibi — Daily Habits.
 * CACHE_NAME and PRECACHE_PATHS are automatically populated at build time by vite.config.ts.
 */
const CACHE_NAME = 'hibi-offline-d82366836d';
const PRECACHE_PATHS = ["assets/index-Bjd-SFXs.js","assets/style-B2SxKbJO.css","data/kotobashi-3000.json","icons/icon-192.png","icons/icon-512.png","icons/icon-maskable-512.png","icons/icon.svg","index.html","manifest.json"];

function resolveScopeUrls(paths) {
  const scope = self.registration.scope;
  const urls = new Set([scope]);
  for (const path of paths) {
    urls.add(new URL(path, scope).href);
  }
  return Array.from(urls);
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(resolveScopeUrls(PRECACHE_PATHS)))
      .then(() => {
        if (!self.registration.active) {
          return self.skipWaiting();
        }
      }),
  );
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.endsWith('/sw.js')) return;

  event.respondWith(
    caches.open(CACHE_NAME).then(async (cache) => {
      const cached = await cache.match(request, { ignoreSearch: true });
      if (cached) {
        return cached;
      }

      if (request.mode === 'navigate') {
        const indexFallback =
          (await cache.match(new URL('index.html', self.registration.scope).href)) ||
          (await cache.match(self.registration.scope));
        if (indexFallback) {
          return indexFallback;
        }
      }

      try {
        const response = await fetch(request);
        if (response && response.status === 200 && response.type === 'basic') {
          cache.put(request, response.clone());
        }
        return response;
      } catch {
        if (request.mode === 'navigate') {
          const fallback = await cache.match(new URL('index.html', self.registration.scope).href);
          if (fallback) return fallback;
        }
        return new Response('Offline', {
          status: 503,
          statusText: 'Offline',
          headers: { 'Content-Type': 'text/plain; charset=utf-8' },
        });
      }
    }),
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const scopeUrl = self.registration.scope;
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
      for (const client of clientList) {
        if ('focus' in client) {
          return client.focus();
        }
      }
      if (self.clients.openWindow) {
        return self.clients.openWindow(scopeUrl);
      }
      return undefined;
    }),
  );
});

