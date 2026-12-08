import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';

createRoot(document.getElementById('root')!).render(<App />);

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register(`${import.meta.env.BASE_URL}sw.js`)
      .then(async (registration) => {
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
