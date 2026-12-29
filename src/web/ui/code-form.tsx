'use client';

import type { MessageKey } from '@farmoish/contracts';
import { useEffect, useId, useState, type FormEvent } from 'react';
import { useText } from '../i18n/context';
import type { ApiFailure, ApiResult } from '../lib/api';
import { useEarlyText } from './hydration';
import { FieldError, Heading, Note, Submit } from './parts';
import { Failure, useSend } from './send';

export interface CodeSent { retryAfterSec: number }
interface Props {
  hint?: string; note?: MessageKey; wait: number;
  onCode: (code: string) => Promise<ApiFailure | void>; onResend: () => Promise<ApiResult<CodeSent>>; onOtherPhone?: () => void;
}

/** Seconds left until a new code may be asked for (AC12). */
function useCountdown(seconds: number) {
  const [now, setNow] = useState(() => Date.now());
  const [end, setEnd] = useState(() => now + seconds * 1000);
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  const restart = (again: number) => { setNow(Date.now()); setEnd(Date.now() + again * 1000); };
  return [Math.max(0, Math.ceil((end - now) / 1000)), restart] as const;
}

/** The 6-digit SMS code: registration, forgotten password and the admin's login share it. */
export function CodeForm({ hint, note, wait, onCode, onResend, onOtherPhone }: Props) {
  const t = useText();
  const id = useId();
  const [code, setCode] = useState('');
  const change = (typed: string) => setCode(typed.replace(/\D/g, '').slice(0, 6));
  const input = useEarlyText(code, change);
  const [left, restart] = useCountdown(wait);
  const [resending, setResending] = useState(false);
  const { busy, failure, send } = useSend();

  function submit(event: FormEvent) {
    event.preventDefault();
    setResending(false);
    void send(() => onCode(code));
  }
  function resend() {
    setResending(true);
    void send(async () => {
      const result = await onResend();
      if (!result.ok) {
        // A refused SMS starts the wait as well (AC12, AC13).
        if (result.code === 'P06') restart(60);
        return result;
      }
      setCode('');
      restart(result.data.retryAfterSec);
    });
  }

  const wrong = failure?.code === 'P03' || failure?.code === 'P04' ? failure.code : undefined;
  return (
    <form className="stack" onSubmit={submit} noValidate>
      <Heading title={t.code}>{hint}</Heading>
      {note && <Note code={note} tone="info" icon="sms" />}
      <Failure failure={wrong ? undefined : failure} retry={resending ? resend : undefined} />
      <div>
        <div className={wrong ? 'code bad' : 'code'}>
          {Array.from({ length: 6 }, (_, k) => <span key={k} className={k === Math.min(code.length, 5) ? 'next' : ''} aria-hidden="true">{code[k]}</span>)}
          <input ref={input} aria-label={t.code} aria-invalid={Boolean(wrong)} aria-describedby={wrong ? id : undefined} value={code} autoFocus
            onChange={(e) => change(e.target.value)} inputMode="numeric" autoComplete="one-time-code" />
        </div>
        <FieldError id={id} code={wrong} />
      </div>
      <Submit busy={busy && !resending} disabled={busy}>{t.confirm}</Submit>
      <Submit type="button" kind="plain" onClick={resend} disabled={busy || left > 0} busy={busy && resending} busyText={t.sending}>
        {left > 0 ? t.newCodeIn.replace('{n}', String(left)) : t.newCode}
      </Submit>
      {onOtherPhone && <button type="button" className="link" onClick={onOtherPhone}>{t.otherPhone}</button>}
    </form>
  );
}
