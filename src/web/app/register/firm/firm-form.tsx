'use client';

import { TEXT_MAX } from '@farmoish/contracts';
import { useState, type FormEvent } from 'react';
import { useLang, useText } from '../../../i18n/context';
import { callApi, type ApiFailure } from '../../../lib/api';
import { Field, Heading, Submit } from '../../../ui/parts';
import { Failure } from '../../../ui/send';
import { useRegistration } from '../form';

export function FirmForm({ onSent }: { onSent: (refused?: ApiFailure) => boolean }) {
  const t = useText();
  const lang = useLang();
  const [name, setName] = useState('');
  const { busy, failure, errors, submit } = useRegistration(onSent);

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    submit({ name: name.trim() ? undefined : 'P10' }, () => callApi('POST', '/register/firm', { name, lang }));
  }

  return (
    <form className="stack" onSubmit={onSubmit} noValidate>
      <Heading title={t.firmData} />
      <Failure failure={failure} />
      <Field label={t.firmName} value={name} onChange={setName} error={errors.name} maxLength={TEXT_MAX} autoComplete="organization" autoFocus />
      <Submit busy={busy} busyText={t.sending}>{t.sendRequest}</Submit>
    </form>
  );
}
