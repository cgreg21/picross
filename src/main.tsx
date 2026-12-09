import {createRoot} from 'react-dom/client';
import '@fontsource-variable/pixelify-sans';
import '@fontsource/chakra-petch/500.css';
import '@fontsource/chakra-petch/600.css';
import '@fontsource/chakra-petch/700.css';
import App from './App.tsx';
import {PWA_UPDATE_READY_EVENT} from './utils/pwaUpdates';
import './index.css';

createRoot(document.getElementById('root')!).render(<App />);

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  const hadControllerAtStartup = Boolean(navigator.serviceWorker.controller);
  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register(`${import.meta.env.BASE_URL}sw.js`)
      .then((registration) => {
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
      })
      .catch((error: unknown) => {
        console.error('Kurogrid service worker registration failed.', error);
      });
  });
}