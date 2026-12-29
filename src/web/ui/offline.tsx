'use client';

import { useEffect, useSyncExternalStore } from 'react';
import { Icon } from './icons';
import { Message } from './parts';

const watch = (changed: () => void) => {
  window.addEventListener('online', changed);
  window.addEventListener('offline', changed);
  return () => { window.removeEventListener('online', changed); window.removeEventListener('offline', changed); };
};

/**
 * Without internet: shows P27, sends nothing and keeps the open page, so a filled form is not lost (AC59).
 * Links and the language switch would reload the page, so they are stopped here; other actions stop in `callApi`.
 */
export function Offline() {
  const offline = useSyncExternalStore(watch, () => !navigator.onLine, () => false);

  useEffect(() => {
    if ('serviceWorker' in navigator) void navigator.serviceWorker.register('/sw.js').catch(() => {});
  }, []);

  useEffect(() => {
    if (!offline) return;
    const stop = (event: Event) => {
      const leaves = event.type === 'submit' || (event.target instanceof Element && event.target.closest('a[href], .lang button'));
      if (leaves) { event.preventDefault(); event.stopPropagation(); }
    };
    document.addEventListener('click', stop, true);
    document.addEventListener('submit', stop, true);
    return () => { document.removeEventListener('click', stop, true); document.removeEventListener('submit', stop, true); };
  }, [offline]);

  return offline ? <div className="offline" role="alert"><Icon name="wifi" size={20} /><Message code="P27" /></div> : null;
}
