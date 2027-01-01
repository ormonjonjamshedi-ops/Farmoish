'use client';

import { TEXT_MAX, type MessageKey } from '@farmoish/contracts';
import { useRouter } from 'next/navigation';
import { useId, useState } from 'react';
import { useLang, useText } from '../../../../i18n/context';
import { callApi } from '../../../../lib/api';
import { showDate } from '../../../../lib/format';
import { listOf, type RequestDetails } from '../../../../lib/requests';
import { Fact } from '../../../../ui/account-cards';
import { Icon } from '../../../../ui/icons';
import { FieldError, Note, Submit } from '../../../../ui/parts';
import { Failure, useSend } from '../../../../ui/send';
import { SizeChoice, type Size } from '../../../../ui/size-choice';
import { MessageState } from '../message-state';

/** What the admin answers, or the answer already given. */
export function Answer({ request }: { request: RequestDetails }) {
  return <section className="card">{request.status === 'pending' ? <Decide request={request} /> : <Decided request={request} />}</section>;
}

function Decided({ request }: { request: RequestDetails }) {
  const t = useText();
  const lang = useLang();
  // Only an approved account can be blocked; that state has its own card.
  const approved = request.status !== 'rejected';
  return (
    <>
      <h2>{t.answer}</h2>
      <span className={approved ? 'tag good' : 'tag bad'}><Icon name={approved ? 'check' : 'close'} size={16} />{approved ? t.statusApproved : t.statusRejected}</span>
      <dl className="stack tight">
        {request.decidedAt && <Fact name={t.date}>{showDate(request.decidedAt, lang)}</Fact>}
        {request.rejectReason && <Fact name={t.reason}>{request.rejectReason}</Fact>}
      </dl>
      <MessageState id={request.id} smsFailed={request.smsFailed} canResend={request.canResend} />
    </>
  );
}

function Decide({ request }: { request: RequestDetails }) {
  const t = useText();
  const router = useRouter();
  const id = useId();
  const [size, setSize] = useState<Size>();
  const [reason, setReason] = useState('');
  const [rejecting, setRejecting] = useState(false);
  const [mistake, setMistake] = useState<MessageKey>();
  const { busy, failure, send } = useSend();

  function answer(kind: 'approve' | 'reject', body: object) {
    setMistake(undefined);
    void send(async () => {
      const result = await callApi('POST', `/admin/accounts/${request.id}/${kind}`, body);
      if (!result.ok) {
        if (result.code !== 'P16' && result.code !== 'P18') return result;
        return setMistake(result.code);
      }
      router.push(listOf(kind === 'approve' ? 'approved' : 'rejected'));
    });
  }
  const approve = () => (request.role === 'firm' && !size ? setMistake('P16') : answer('approve', { size }));
  const reject = () => (reason.trim() ? answer('reject', { reason }) : setMistake('P18'));

  // Someone answered this request first: there is nothing left to decide (AC36).
  if (failure?.code === 'P19') return <><h2>{t.answer}</h2><Note code="P19" tone="info" icon="check" /></>;

  if (rejecting) {
    const wrong = mistake === 'P18' ? mistake : undefined;
    return (
      <>
        <h2>{t.answer}</h2>
        <Failure failure={failure} retry={reject} />
        <div>
          <label className="label" htmlFor={id}>{t.rejectReason}</label>
          <div className={wrong ? 'input bad' : 'input'}>
            <textarea id={id} value={reason} maxLength={TEXT_MAX} autoFocus aria-invalid={Boolean(wrong)} aria-describedby={wrong ? `${id}-error` : undefined} onChange={(e) => setReason(e.target.value)} />
          </div>
          <FieldError id={`${id}-error`} code={wrong} />
        </div>
        <Submit type="button" kind="danger" busy={busy} busyText={t.sending} onClick={reject}>{t.rejectSend}</Submit>
        <button type="button" className="button plain" disabled={busy} onClick={() => { setRejecting(false); setMistake(undefined); }}>{t.cancel}</button>
      </>
    );
  }
  return (
    <>
      <h2>{t.answer}</h2>
      {request.role === 'firm' && <SizeChoice value={size} error={mistake === 'P16' ? mistake : undefined} onChange={(next) => { setSize(next); setMistake(undefined); }} />}
      <Failure failure={failure} retry={approve} />
      <Submit type="button" busy={busy} busyText={t.sending} onClick={approve}><Icon name="check" size={20} />{t.approve}</Submit>
      <Submit type="button" kind="danger" busy={false} disabled={busy} onClick={() => { setRejecting(true); setMistake(undefined); }}><Icon name="close" size={20} />{t.reject}</Submit>
    </>
  );
}
