'use client';

import { acceptablePassword } from '@farmoish/contracts';
import { useState, type FormEvent } from 'react';
import { useText } from '../i18n/context';
import type { ApiFailure } from '../lib/api';
import { Field, Heading, Submit } from './parts';
import { Failure, useSend } from './send';

interface Props { title: string; hint: string; onPassword: (body: { password: string; repeat: string }) => Promise<ApiFailure | void> }

/** A new password, typed twice: at the first login and after a forgotten one. */
export function PasswordForm({ title, hint, onPassword }: Props) {
  const t = useText();
  const [password, setPassword] = useState('');
  const [repeat, setRepeat] = useState('');
  const { busy, failure, setFailure, send } = useSend();

  function submit(event: FormEvent) {
    event.preventDefault();
    if (acceptablePassword(password, repeat)) void send(() => onPassword({ password, repeat }));
    else setFailure({ ok: false, status: 400, code: 'P22', field: 'password' });
  }

  const refused = failure?.code === 'P22';
  return (
    <form className="stack" onSubmit={submit} noValidate>
      <Heading title={title}>{hint}</Heading>
      <Failure failure={refused ? undefined : failure} />
      <Field label={t.newPassword} type="password" value={password} onChange={setPassword} autoComplete="new-password" autoFocus />
      <Field label={t.repeatPassword} type="password" value={repeat} onChange={setRepeat} error={refused ? 'P22' : undefined} autoComplete="new-password" />
      <Submit busy={busy}>{t.savePassword}</Submit>
    </form>
  );
}
