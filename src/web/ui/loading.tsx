'use client';

import { useText } from '../i18n/context';
import { AppShell, seen } from './app-shell';

/** The shape of the page while its data is on the way. */
export function Loading({ place }: { place: 'requests' | 'profile' | 'catalogue' | 'firms' | 'basket' | 'orders' | 'notices' }) {
  const t = useText();
  return (
    <AppShell place={place} title={t[place]} role={place === 'profile' || place === 'orders' || place === 'notices' ? seen.role : undefined}>
      <div className="stack tight" role="status" aria-label={t.wait}>{[0, 1, 2, 3].map((k) => <div key={k} className="bone" />)}</div>
    </AppShell>
  );
}
