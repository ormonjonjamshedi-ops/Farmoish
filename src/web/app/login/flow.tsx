'use client';

import { normalizePhone } from '@farmoish/contracts';
import Link from 'next/link';
import { useState, type FormEvent } from 'react';
import { useLang, useText } from '../../i18n/context';
import { callApi, type ApiFailure } from '../../lib/api';
import { CodeForm, type CodeSent } from '../../ui/code-form';
import { Heading, PasswordField, PhoneField, Submit } from '../../ui/parts';
import { Failure, useSend } from '../../ui/send';

type Answer = { step: 'done' | 'set-password' } | { step: 'code'; retryAfterSec: number };
// A full load, so nothing seen before the login stays in the page's memory.
const open = (path: string) => window.location.assign(path);

/** Number and password; the admin also gives a code from an SMS (AC24). */
export function LoginFlow() {
  const t = useText();
  const lang = useLang();
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [wait, setWait] = useState<number>();
  const { busy, failure, setFailure, send } = useSend();

  function submit(event: FormEvent) {
    event.preventDefault();
    const full = normalizePhone(phone);
    if (!full) return setFailure({ ok: false, status: 400, code: 'P02', field: 'phone' });
    void send(async () => {
      const result = await callApi<Answer>('POST', '/auth/login', { phone: full, password, lang });
      if (!result.ok) return result;
      if (result.data.step === 'code') setWait(result.data.retryAfterSec);
      else open(result.data.step === 'done' ? '/profile' : '/password');
    });
  }

  /** The password was given more than 15 minutes ago, so it is asked for again. */
  function tooLate(refused: ApiFailure) {
    if (refused.code !== 'P03' || refused.field) return false;
    setWait(undefined);
    setPassword('');
    return true;
  }

  async function onCode(code: string) {
    const result = await callApi('POST', '/auth/login/code', { code });
    if (result.ok) open('/admin/requests');
    else if (!tooLate(result)) return result;
  }
  async function onResend() {
    const result = await callApi<CodeSent>('POST', '/auth/login/code/resend');
    if (!result.ok) tooLate(result);
    return result;
  }

  if (wait !== undefined) return <CodeForm hint={t.adminCodeHint} wait={wait} onCode={onCode} onResend={onResend} />;
  const wrongNumber = failure?.code === 'P02';
  return (
    <form className="stack" onSubmit={submit} noValidate>
      <Heading title={t.signIn} />
      <Failure failure={wrongNumber ? undefined : failure} />
      <PhoneField value={phone} onChange={setPhone} error={wrongNumber ? 'P02' : undefined} autoComplete="username" />
      <PasswordField label={t.password} value={password} onChange={setPassword} autoComplete="current-password" />
      <Submit busy={busy}>{t.signIn}</Submit>
      <div className="row between"><Link className="link" href="/forgot">{t.forgot}</Link><Link className="link" href="/register">{t.register}</Link></div>
    </form>
  );
}
