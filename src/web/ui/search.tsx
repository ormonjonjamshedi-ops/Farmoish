'use client';

import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { useText } from '../i18n/context';
import { callApi } from '../lib/api';
import { useEarlyText, useReady } from './hydration';
import { Icon } from './icons';
import { Note } from './parts';
import { useScanner } from './scanner';
import { Failure, useSend } from './send';

interface Props {
  /** The page that shows the found list; `?q=` is added. */
  path: string;
  asked: string;
  hint: string;
  /** With `codes`, a code can be scanned: `api` finds the id, its page is under `open`. */
  codes?: { api: string; open: string };
}

/** Search by part of a name or by the whole code. Runs on Enter or the button; a scanned code opens its product. */
export function Search({ path, asked, hint, codes }: Props) {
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
      const result = await callApi<{ id: string | null }>('GET', `${codes!.api}?code=${encodeURIComponent(code)}`);
      if (!result.ok) return result;
      if (result.data.id) router.push(`${codes!.open}/${result.data.id}`);
      else setMissing(true);
    });
  }

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    setMissing(false);
    router.push(q.trim() ? `${path}?q=${encodeURIComponent(q.trim())}` : path);
  }

  return (
    <div className="stack tight">
      <form className="find" role="search" onSubmit={onSubmit}>
        <div className="input"><input ref={input} type="search" aria-label={hint} placeholder={hint} value={q} onChange={(e) => setQ(e.target.value)} />{codes && scanner.button}</div>
        <button type="submit" className="button plain" disabled={!ready} aria-label={t.search}><Icon name="search" /></button>
      </form>
      {scanner.refused && <Note code="P30" />}
      {missing && <Note code="P31" tone="info" icon="search" />}
      <Failure failure={failure} retry={() => openByCode(scanned)} />
      {scanner.window}
    </div>
  );
}
