'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { useText } from '../../../i18n/context';
import { callApi } from '../../../lib/api';
import { Note, Submit } from '../../../ui/parts';
import { Failure, useSend } from '../../../ui/send';

/** Hide or show at once; delete only after the question П-37 (AC24–AC27). */
export function ProductActions({ id, hidden }: { id: string; hidden: boolean }) {
  const t = useText();
  const router = useRouter();
  const [asking, setAsking] = useState(false);
  const { busy, failure, setFailure, send } = useSend();

  const toggle = () => send(async () => {
    const result = await callApi('PUT', `/products/${id}/hidden`, { hidden: !hidden });
    if (!result.ok) return result;
    // Only the page's data is read again: what is typed in the form stays.
    router.refresh();
  });
  const remove = () => send(async () => {
    const result = await callApi('DELETE', `/products/${id}`);
    if (!result.ok) return result;
    window.location.replace('/catalogue');
  });

  if (asking) {
    return (
      <section className="card">
        <Note code="P37" />
        <Failure failure={failure} retry={remove} />
        <Submit type="button" kind="danger" busy={busy} onClick={remove}>{t.deleteYes}</Submit>
        <button type="button" className="button plain" disabled={busy} onClick={() => { setAsking(false); setFailure(undefined); }}>{t.cancel}</button>
      </section>
    );
  }
  return (
    <section className="card">
      {hidden && <span className="tag off-list">{t.hiddenMark}</span>}
      <Failure failure={failure} retry={toggle} />
      <Submit type="button" kind="plain" busy={busy} onClick={toggle}>{hidden ? t.showAgain : t.hide}</Submit>
      <Submit type="button" kind="danger" busy={false} disabled={busy} onClick={() => { setAsking(true); setFailure(undefined); }}>{t.deleteIt}</Submit>
    </section>
  );
}
