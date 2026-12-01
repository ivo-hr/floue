import { useEffect } from 'react';
import { useI18n } from '../i18n/i18n';
import { showToast } from '../components/Toast';

/**
 * Registers the service worker (offline use) in the built app, and when a new
 * version has downloaded in the background, offers it in a toast:
 * "Petalli 0.3.0 · buñuelo is ready · Update". Ignoring it is fine too: the
 * new version starts the next time the app is fully reopened.
 */
export function UpdatePrompt() {
  const { t } = useI18n();

  useEffect(() => {
    if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return;
    const sw = navigator.serviceWorker;
    let reloading = false;
    let switching = false;
    const onControllerChange = () => {
      // Only reload when the user asked for the update (not on the very first install).
      if (!switching || reloading) return;
      reloading = true;
      window.location.reload();
    };
    sw.addEventListener('controllerchange', onControllerChange);

    const announce = async (worker: ServiceWorker) => {
      let label = '';
      try {
        const info = (await (await fetch('/version.json', { cache: 'no-store' })).json()) as {
          version?: string;
          releaseName?: string;
        };
        label = [info.version, info.releaseName].filter(Boolean).join(' · ');
      } catch {
        /* offline or missing: the toast still works without the number */
      }
      showToast(t('toast.updateReady', { version: label }).replace('  ', ' '), {
        duration: Infinity,
        action: {
          label: 'toast.update',
          run: () => {
            switching = true;
            worker.postMessage({ type: 'SKIP_WAITING' });
          },
        },
      });
    };

    let registration: ServiceWorkerRegistration | undefined;
    const onVisible = () => {
      if (document.visibilityState === 'visible') void registration?.update().catch(() => {});
    };
    sw.register('/sw.js', { scope: '/' })
      .then((reg) => {
        registration = reg;
        // A version that finished downloading earlier and is still waiting.
        if (reg.waiting && sw.controller) void announce(reg.waiting);
        reg.addEventListener('updatefound', () => {
          const worker = reg.installing;
          worker?.addEventListener('statechange', () => {
            if (worker.state === 'installed' && sw.controller) void announce(worker);
          });
        });
        document.addEventListener('visibilitychange', onVisible);
      })
      .catch(() => {
        /* no offline support in this browser: the app still works online */
      });
    return () => {
      sw.removeEventListener('controllerchange', onControllerChange);
      document.removeEventListener('visibilitychange', onVisible);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return null;
}
