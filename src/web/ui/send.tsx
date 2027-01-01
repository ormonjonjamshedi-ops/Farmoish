'use client';

import { useState } from 'react';
import { useText } from '../i18n/context';
import type { ApiFailure } from '../lib/api';
import { Note } from './parts';

/** Runs one action at a time and keeps why it failed. The action returns the API's refusal, or nothing when it worked. */
export function useSend() {
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<ApiFailure>();

  async function send(action: () => Promise<ApiFailure | void>) {
    setBusy(true);
    setFailure(undefined);
    const refused = await action();
    if (refused?.status === 401 || refused?.status === 403) {
      // The session ended while the page was open (AC52, AC53), the account was blocked (004-AC51), or the person has no access any more.
      window.location.assign(refused.reason === 'ended' ? '/login' : refused.reason === 'blocked' ? '/blocked' : '/no-access');
      return;
    }
    setBusy(false);
    // P27 is already on the screen (ui/offline.tsx).
    if (refused && refused.code !== 'P27') setFailure(refused);
  }
  return { busy, failure, setFailure, send };
}

/** A refusal about the whole action. A fault gets «Аз нав» (AC66): it sends the form around it, or calls `retry`. */
export function Failure({ failure, retry }: { failure?: ApiFailure; retry?: () => void }) {
  const t = useText();
  if (!failure) return null;
  return (
    <div className="stack tight">
      <Note code={failure.code} icon={failure.code === 'P24' ? 'lock' : 'warn'} />
      {failure.code === 'P28' && <button className="button plain" type={retry ? 'button' : 'submit'} onClick={retry}>{t.retry}</button>}
    </div>
  );
}
