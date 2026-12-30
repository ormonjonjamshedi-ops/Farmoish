'use client';

import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { useText } from '../../i18n/context';
import { useEarlyText, useReady } from '../../ui/hydration';
import { Icon } from '../../ui/icons';

/** Looks for a product by part of its name or by the whole code (R-068). Runs on Enter or the button. */
export function Search({ asked }: { asked: string }) {
  const t = useText();
  const router = useRouter();
  const ready = useReady();
  const [q, setQ] = useState(asked);
  const input = useEarlyText(q, setQ);

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    router.push(q.trim() ? `/catalogue?q=${encodeURIComponent(q.trim())}` : '/catalogue');
  }

  return (
    <form className="find" role="search" onSubmit={onSubmit}>
      <div className="input"><input ref={input} type="search" aria-label={t.searchHint} placeholder={t.searchHint} value={q} onChange={(e) => setQ(e.target.value)} /></div>
      <button type="submit" className="button plain" disabled={!ready} aria-label={t.search}><Icon name="search" /></button>
    </form>
  );
}
