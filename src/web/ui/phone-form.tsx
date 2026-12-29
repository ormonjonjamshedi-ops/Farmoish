'use client';

import { normalizePhone } from '@farmoish/contracts';
import { useState, type FormEvent } from 'react';
import { useText } from '../i18n/context';
import type { ApiFailure } from '../lib/api';
import { Heading, PhoneField, Submit } from './parts';
import { Failure, useSend } from './send';

interface Props { title: string; hint: string; initial: string; refusal?: ApiFailure; onPhone: (phone: string) => Promise<ApiFailure | void> }

/** Asks for the number a code goes to. */
export function PhoneForm({ title, hint, initial, refusal, onPhone }: Props) {
  const t = useText();
  const [phone, setPhone] = useState(initial);
  const { busy, failure = refusal, setFailure, send } = useSend();

  function submit(event: FormEvent) {
    event.preventDefault();
    const full = normalizePhone(phone);
    if (full) void send(() => onPhone(full));
    else setFailure({ ok: false, status: 400, code: 'P02', field: 'phone' });
  }

  const wrongNumber = failure?.code === 'P02';
  return (
    <form className="stack" onSubmit={submit} noValidate>
      <Heading title={title}>{hint}</Heading>
      <Failure failure={wrongNumber ? undefined : failure} />
      <PhoneField value={phone} onChange={setPhone} error={wrongNumber ? 'P02' : undefined} autoComplete="tel-national" autoFocus />
      <Submit busy={busy} busyText={t.sending}>{t.sendCode}</Submit>
    </form>
  );
}
