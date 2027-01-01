'use client';

import type { MessageKey } from '@farmoish/contracts';
import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import { useText } from '../../../../i18n/context';
import { callApi } from '../../../../lib/api';
import type { RequestDetails } from '../../../../lib/requests';
import { Fact } from '../../../../ui/account-cards';
import { Icon } from '../../../../ui/icons';
import { Note, Submit, TextArea } from '../../../../ui/parts';
import { Failure, useSend } from '../../../../ui/send';

/** Shuts an approved firm or shop out, with a reason, and opens it again (004-AC48, AC49, AC55). */
export function Block({ account }: { account: RequestDetails }) {
  const t = useText();
  const router = useRouter();
  const [showing, show] = useTransition();
  const [asking, setAsking] = useState(false);
  const [reason, setReason] = useState('');
  const [wrong, setWrong] = useState<{ code: MessageKey; values?: Record<string, string> }>();
  const { busy, failure, setFailure, send } = useSend();

  const act = (action: 'block' | 'unblock', body?: object) => {
    setWrong(undefined);
    void send(async () => {
      const result = await callApi('POST', `/admin/accounts/${account.id}/${action}`, body);
      if (result.ok) return show(() => router.refresh());
      if (!result.field) return result;
      setWrong({ code: result.code, values: result.params });
    });
  };
  const block = () => act('block', { reason });
  const unblock = () => act('unblock');

  if (account.status === 'blocked') {
    return (
      <section className="card">
        <span className="tag bad"><Icon name="lock" size={16} />{t.statusBlocked}</span>
        <dl className="stack tight"><Fact name={t.reason}>{account.blockReason}</Fact></dl>
        <Failure failure={failure} retry={unblock} />
        <Submit type="button" busy={busy || showing} busyText={t.sending} onClick={unblock}>{t.unblock}</Submit>
      </section>
    );
  }
  if (!asking) return <section className="card"><Submit type="button" kind="danger" busy={false} onClick={() => setAsking(true)}><Icon name="lock" size={20} />{t.block}</Submit></section>;
  return (
    <section className="card">
      <Note code="P70" />
      <TextArea label={t.blockReason} value={reason} error={wrong?.code} errorValues={wrong?.values} onChange={(value) => { setReason(value); setWrong(undefined); }} />
      <Failure failure={failure} retry={block} />
      <Submit type="button" kind="danger" busy={busy || showing} busyText={t.sending} onClick={block}>{t.blockYes}</Submit>
      <button type="button" className="button plain" disabled={busy || showing} onClick={() => { setAsking(false); setWrong(undefined); setFailure(undefined); }}>{t.no}</button>
    </section>
  );
}
