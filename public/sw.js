const CACHE_NAME = 'kurogrid-pwa-__KUROGRID_BUILD_ID__';
const APP_SCOPE = new URL(self.registration.scope);
const APP_ENTRY = new URL('./', APP_SCOPE).href;
const PRECACHE_MANIFEST = new URL('precache-manifest.json', APP_SCOPE).href;
const MUSIC_URL = 'https://opengameart.org/sites/default/files/The_Old_Tower_Inn.mp3';
const MUSIC_REQUEST = new Request(MUSIC_URL, {mode: 'no-cors'});
const APP_FILES = [APP_ENTRY, new URL('manifest.webmanifest', APP_SCOPE).href];

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const response = await fetch(PRECACHE_MANIFEST, { cache: 'no-store' });
      if (!response.ok) {
        throw new Error(`Unable to load offline asset manifest: ${response.status}`);
      }

      const files = await response.json();
      if (!Array.isArray(files) || !files.every((file) => typeof file === 'string')) {
        throw new Error('Invalid offline asset manifest.');
      }

      const assets = files.map((file) => new URL(file, APP_SCOPE)).filter((url) =>
        url.origin === APP_SCOPE.origin &&
        url.pathname.startsWith(APP_SCOPE.pathname)
      );
      const urls = [...new Set([...APP_FILES, PRECACHE_MANIFEST, ...assets].map(String))];
      const cache = await caches.open(CACHE_NAME);
      await cache.addAll(urls);
    })()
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
  }
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  const requestUrl = new URL(request.url);

  if (request.method === 'GET' && requestUrl.href === MUSIC_URL) {
    event.respondWith(
      (async () => {
        const cache = await caches.open(CACHE_NAME);
        const cachedResponse = await cache.match(MUSIC_REQUEST);
        if (cachedResponse) return cachedResponse;

        try {
          const response = await fetch(MUSIC_REQUEST);
          if (response.ok || response.type === 'opaque') {
            await cache.put(MUSIC_REQUEST, response.clone());
          }
          return response;
        } catch {
          return cachedResponse || Response.error();
        }
      })()
    );
    return;
  }

  if (
    request.method !== 'GET' ||
    requestUrl.origin !== APP_SCOPE.origin ||
    !requestUrl.pathname.startsWith(APP_SCOPE.pathname)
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

  event.respondWith(
    (async () => {
      const cache = await caches.open(CACHE_NAME);
      const cachedResponse = await cache.match(request);
      if (cachedResponse) return cachedResponse;

      const response = await fetch(request);
      if (response.ok && response.type === 'basic') {
        await cache.put(request, response.clone());
      }
      return response;
    })()
  );
});