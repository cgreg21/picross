const CACHE_NAME = 'kurogrid-pwa-__KUROGRID_BUILD_ID__';
const APP_SCOPE = new URL(self.registration.scope);
const APP_ENTRY = new URL('./', APP_SCOPE).href;
const APP_FILES = [
  APP_ENTRY,
  new URL('manifest.webmanifest', APP_SCOPE).href,
  new URL('icons/kurogrid-192.png', APP_SCOPE).href,
  new URL('icons/kurogrid-512.png', APP_SCOPE).href,
  new URL('icons/kurogrid-maskable-512.png', APP_SCOPE).href,
];
const MAX_RUNTIME_ENTRIES = 100;

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(APP_FILES))
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key.startsWith('kurogrid-pwa-') && key !== CACHE_NAME)
            .map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('message', (event) => {
  if (event.data?.type === 'SKIP_WAITING') {
    event.waitUntil(self.skipWaiting());
    return;
  }

  if (event.data?.type !== 'CACHE_ASSETS' || !Array.isArray(event.data.urls)) {
    return;
  }

  const assetUrls = event.data.urls.filter((value) => {
    if (typeof value !== 'string') return false;
    const url = new URL(value, APP_SCOPE);
    return (
      url.origin === APP_SCOPE.origin &&
      url.pathname.startsWith(APP_SCOPE.pathname)
    );
  });
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(assetUrls))
  );
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  const requestUrl = new URL(request.url);
  const scopeUrl = new URL(self.registration.scope);

  if (
    request.method !== 'GET' ||
    requestUrl.origin !== scopeUrl.origin ||
    !requestUrl.pathname.startsWith(scopeUrl.pathname)
  ) {
    return;
  }

  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then(async (response) => {
          if (response.ok) {
            const cache = await caches.open(CACHE_NAME);
            await cache.put(request, response.clone());
          }
          return response;
        })
        .catch(async () => {
          const cache = await caches.open(CACHE_NAME);
          return (
            (await cache.match(request)) ||
            (await cache.match(APP_ENTRY)) ||
            Response.error()
          );
        })
    );
    return;
  }

  if (
    !['script', 'style', 'image', 'font', 'manifest'].includes(
      request.destination
    ) &&
    !requestUrl.pathname.endsWith('/manifest.webmanifest')
  ) {
    return;
  }

  event.respondWith(
    (async () => {
      const cache = await caches.open(CACHE_NAME);
      const cachedResponse = await cache.match(request);
      if (cachedResponse) return cachedResponse;

      const response = await fetch(request);
      if (response.ok && response.type === 'basic') {
        await cache.put(request, response.clone());
        const keys = await cache.keys();
        if (keys.length > MAX_RUNTIME_ENTRIES) {
          await cache.delete(keys[0]);
        }
      }
      return response;
    })()
  );
});
