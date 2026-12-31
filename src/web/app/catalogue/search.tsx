'use client';

import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { useText } from '../../i18n/context';
import { useEarlyText, useReady } from '../../ui/hydration';
import { callApi } from '../../lib/api';
import { Icon } from '../../ui/icons';
import { Note } from '../../ui/parts';
import { useScanner } from '../../ui/scanner';
import { Failure, useSend } from '../../ui/send';

/** Looks for a product by part of its name or by the whole code (R-068). Runs on Enter or the button; a scanned code opens its product. */
export function Search({ asked }: { asked: string }) {
  const t = useText();
  const router = useRouter();
  const ready = useReady();
  const [q, setQ] = useState(asked);
  const input = useEarlyText(q, setQ);
  const [scanned, setScanned] = useState('');
  const [missing, setMissing] = useState(false);
  const { failure, send } = useSend();
  const scanner = useScanner(openByCode);

  function openByCode(code: string) {
    setScanned(code);
    setMissing(false);
    void send(async () => {
      const result = await callApi<{ id: string | null }>('GET', `/products/by-code?code=${encodeURIComponent(code)}`);
      if (!result.ok) return result;
      if (result.data.id) router.push(`/catalogue/${result.data.id}`);
      else setMissing(true);
    });
  }

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    setMissing(false);
    router.push(q.trim() ? `/catalogue?q=${encodeURIComponent(q.trim())}` : '/catalogue');
  }

  return (
    <div className="stack tight">
      <form className="find" role="search" onSubmit={onSubmit}>
        <div className="input"><input ref={input} type="search" aria-label={t.searchHint} placeholder={t.searchHint} value={q} onChange={(e) => setQ(e.target.value)} />{scanner.button}</div>
        <button type="submit" className="button plain" disabled={!ready} aria-label={t.search}><Icon name="search" /></button>
      </form>
      {scanner.refused && <Note code="P30" />}
      {missing && <Note code="P31" tone="info" icon="search" />}
      <Failure failure={failure} retry={() => openByCode(scanned)} />
      {scanner.window}
    </div>
  );
}
