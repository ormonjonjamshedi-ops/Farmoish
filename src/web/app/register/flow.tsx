'use client';

import Link from 'next/link';
import { useState } from 'react';
import { useLang, useText } from '../../i18n/context';
import { callApi, type ApiFailure } from '../../lib/api';
import { showPhone } from '../../lib/format';
import { AuthShell } from '../../ui/auth-shell';
import { CodeForm, type CodeSent } from '../../ui/code-form';
import { BigMessage } from '../../ui/parts';
import { PhoneForm } from '../../ui/phone-form';
import { FirmForm } from './firm/firm-form';
import { ShopForm } from './shop/shop-form';

type State = 'phone' | 'code' | 'form' | 'done' | 'pending' | 'registered';

/** Number → code → form → answer. `confirmed` opens the form at once: the number was confirmed before a reload. */
export function RegisterFlow({ category, confirmed, tiles = '' }: { category: 'firm' | 'shop'; confirmed: boolean; tiles?: string }) {
  const t = useText();
  const lang = useLang();
  const [state, setState] = useState<State>(confirmed ? 'form' : 'phone');
  const [phone, setPhone] = useState('');
  const [wait, setWait] = useState(0);
  const [refusal, setRefusal] = useState<ApiFailure>();

  function go(next: State) {
    window.history.replaceState(null, '', next === 'form' ? '?step=form' : window.location.pathname);
    window.scrollTo(0, 0);
    setState(next);
  }

  const requestCode = (to: string) => callApi<CodeSent>('POST', '/codes', { purpose: 'register', phone: to, lang });

  async function onPhone(to: string) {
    setRefusal(undefined);
    const result = await requestCode(to);
    if (!result.ok) return result;
    setPhone(to);
    setWait(result.data.retryAfterSec);
    go('code');
  }

  async function onCode(code: string) {
    const result = await callApi<{ state: 'form' | 'pending' | 'registered' }>('POST', '/register/verify', { phone, code });
    if (!result.ok) return result;
    go(result.data.state);
  }

  /** Answers of the form that lead away from it; anything else stays with the form. */
  function onSent(refused?: ApiFailure): boolean {
    if (!refused) go('done');
    else if (refused.code === 'P07') go('pending');
    else if (refused.code === 'P08') go('registered');
    // More than two hours passed since the number was confirmed, so it is confirmed again.
    else if (refused.code === 'P03') { setRefusal(refused); go('phone'); }
    else return false;
    return true;
  }

  if (state === 'phone') return <AuthShell step={1}><PhoneForm title={t.phone} hint={t.phoneHint} initial={phone.replace('+992', '')} refusal={refusal} onPhone={onPhone} /></AuthShell>;
  if (state === 'code') {
    return (
      <AuthShell step={2}>
        <CodeForm hint={t.codeSent.replace('{phone}', showPhone(phone))} wait={wait} onCode={onCode} onResend={() => requestCode(phone)} onOtherPhone={() => go('phone')} />
      </AuthShell>
    );
  }
  if (state === 'form') return <AuthShell step={3} wide={category === 'shop'}>{category === 'firm' ? <FirmForm onSent={onSent} /> : <ShopForm onSent={onSent} tiles={tiles} />}</AuthShell>;
  return (
    <AuthShell>
      {state === 'done' && <BigMessage code="P09" icon="check" tone="good" />}
      {state === 'pending' && <BigMessage code="P07" icon="clock" tone="info" />}
      {state === 'registered' && <BigMessage code="P08" icon="user" tone="info"><Link className="button primary" href="/login">{t.signIn}</Link></BigMessage>}
    </AuthShell>
  );
}
