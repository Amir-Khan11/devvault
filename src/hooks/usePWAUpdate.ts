import { useEffect } from 'react';
import { useToastContext } from '../contexts/ToastContext';

export function usePWAUpdate() {
  const { addToast } = useToastContext();

  useEffect(() => {
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.ready.then(registration => {
        registration.addEventListener('updatefound', () => {
          const newWorker = registration.installing;
          newWorker?.addEventListener('statechange', () => {
            if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
              addToast('New version available. Reload to update.', 'info');
            }
          });
        });
      });
    }
  }, [addToast]);
}