'use client';

import { useRouter } from 'next/navigation';
import { startTransition } from 'react';
import { useText } from '../i18n/context';
import { AuthShell } from '../ui/auth-shell';
import { BigMessage } from '../ui/parts';

/** Any page that could not be opened because of a fault (AC66). */
export default function Failed({ reset }: { reset: () => void }) {
  const t = useText();
  const router = useRouter();
  // The data comes from the server, so it is asked for again before the page is drawn again.
  const again = () => startTransition(() => { router.refresh(); reset(); });
  return (
    <AuthShell>
      <BigMessage code="P28" icon="warn" tone="bad"><button type="button" className="button primary" onClick={again}>{t.retry}</button></BigMessage>
    </AuthShell>
  );
}
