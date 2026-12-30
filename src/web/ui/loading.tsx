'use client';

import { useText } from '../i18n/context';
import { AppShell } from './app-shell';

/** The shape of the page while its data is on the way. */
export function Loading({ place }: { place: 'requests' | 'profile' }) {
  const t = useText();
  return (
    <AppShell place={place} title={place === 'profile' ? t.profile : t.requests}>
      <div className="stack tight" role="status" aria-label={t.wait}>{[0, 1, 2, 3].map((k) => <div key={k} className="bone" />)}</div>
    </AppShell>
  );
}
