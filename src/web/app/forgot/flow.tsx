'use client';

import { useState } from 'react';
import { useLang, useText } from '../../i18n/context';
import { callApi, type ApiFailure } from '../../lib/api';
import { CodeForm, type CodeSent } from '../../ui/code-form';
import { PasswordForm } from '../../ui/password-form';
import { PhoneForm } from '../../ui/phone-form';

/** Number → code → new password. Every number sees the same screens, so nothing tells who is registered (AC50, AC65). */
export function ForgotFlow() {
  const t = useText();
  const lang = useLang();
  const [state, setState] = useState<'phone' | 'code' | 'password'>('phone');
  const [phone, setPhone] = useState('');
  const [wait, setWait] = useState(0);
  const [refusal, setRefusal] = useState<ApiFailure>();

  const requestCode = (to: string) => callApi<CodeSent>('POST', '/codes', { purpose: 'reset', phone: to, lang });

  async function onPhone(to: string) {
    setRefusal(undefined);
    const result = await requestCode(to);
    if (!result.ok) return result;
    setPhone(to);
    setWait(result.data.retryAfterSec);
    setState('code');
  }
  async function onCode(code: string) {
    const result = await callApi('POST', '/auth/reset/verify', { phone, code });
    if (!result.ok) return result;
    setState('password');
  }
  async function onPassword(body: { password: string; repeat: string }) {
    const result = await callApi('POST', '/auth/reset', { ...body, lang });
    if (result.ok) return window.location.assign('/profile');
    if (result.code !== 'P03') return result;
    // The code was given more than 15 minutes ago, so the number is asked for again.
    setRefusal(result);
    setState('phone');
  }

  if (state === 'phone') return <PhoneForm title={t.forgot} hint={t.forgotHint} initial={phone.replace('+992', '')} refusal={refusal} onPhone={onPhone} />;
  if (state === 'code') return <CodeForm note="P25" wait={wait} onCode={onCode} onResend={() => requestCode(phone)} onOtherPhone={() => setState('phone')} />;
  return <PasswordForm title={t.newPassword} hint={t.newPasswordHint} onPassword={onPassword} />;
}
