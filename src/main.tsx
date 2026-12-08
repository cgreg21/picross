import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import {PWA_UPDATE_READY_EVENT} from './utils/pwaUpdates';
import './index.css';

createRoot(document.getElementById('root')!).render(<App />);

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  const hadControllerAtStartup = Boolean(navigator.serviceWorker.controller);
  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register(`${import.meta.env.BASE_URL}sw.js`)
      .then(async (registration) => {
        let hadController = hadControllerAtStartup;
        let reloading = false;
        navigator.serviceWorker.addEventListener('controllerchange', () => {
          if (hadController && !reloading) {
            reloading = true;
            window.location.reload();
          }
          hadController = true;
        });

        const announceUpdate = (worker: ServiceWorker | null) => {
          if (!worker || !navigator.serviceWorker.controller) return;
          window.dispatchEvent(
            new CustomEvent<ServiceWorker>(PWA_UPDATE_READY_EVENT, {
              detail: worker,
            })
          );
        };
        const checkForUpdate = () => {
          if (document.visibilityState !== 'visible') return;
          if (registration.waiting) {
            announceUpdate(registration.waiting);
            return;
          }
          void registration.update().catch((error: unknown) => {
            if (navigator.onLine) {
              console.error('Kurogrid update check failed.', error);
            }
          });
        };
        const watchInstallingWorker = () => {
          const installing = registration.installing;
          if (!installing) return;
          installing.addEventListener('statechange', () => {
            if (installing.state === 'installed') {
              announceUpdate(registration.waiting ?? installing);
            }
          });
        };

        announceUpdate(registration.waiting);
        registration.addEventListener('updatefound', watchInstallingWorker);
        document.addEventListener('visibilitychange', checkForUpdate);
        window.addEventListener('online', checkForUpdate);
        checkForUpdate();

        await navigator.serviceWorker.ready;
        const worker =
          navigator.serviceWorker.controller ?? registration.active;
        if (!worker) return;

        const basePath = new URL(
          import.meta.env.BASE_URL,
          window.location.origin
        ).pathname;
        const cachedAssets = performance
          .getEntriesByType('resource')
          .map(({ name }) => new URL(name, window.location.href))
          .filter(
            (url) =>
              url.origin === window.location.origin &&
              url.pathname.startsWith(basePath) &&
              /\.(js|css|png|svg|webp|woff2)$/.test(url.pathname)
          )
          .map((url) => url.href);
        worker.postMessage({ type: 'CACHE_ASSETS', urls: cachedAssets });
      })
      .catch((error: unknown) => {
        console.error('Kurogrid service worker registration failed.', error);
      });
  });
}
