'use client';

import { normalizePhone, TEXT_MAX, type MessageKey } from '@farmoish/contracts';
import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { useText } from '../../../../i18n/context';
import { callApi } from '../../../../lib/api';
import { listOf } from '../../../../lib/requests';
import { Field, PhoneField, Submit } from '../../../../ui/parts';
import { Failure, useSend } from '../../../../ui/send';
import { SizeChoice, type Size } from '../../../../ui/size-choice';

/** The admin adds a firm that did not register by itself; it is approved at once (AC37). */
export function NewFirm() {
  const t = useText();
  const router = useRouter();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [size, setSize] = useState<Size>();
  const [errors, setErrors] = useState<Partial<Record<'name' | 'phone' | 'size', MessageKey>>>({});
  const { busy, failure, setFailure, send } = useSend();

  function submit(event: FormEvent) {
    event.preventDefault();
    const full = normalizePhone(phone);
    setFailure(undefined);
    setErrors({ name: name.trim() ? undefined : 'P10', phone: full ? undefined : 'P02', size: size ? undefined : 'P16' });
    if (!name.trim() || !full || !size) return;
    void send(async () => {
      const result = await callApi('POST', '/admin/firms', { name, phone: full, size });
      if (result.ok) return router.push(listOf('approved'));
      if (result.code === 'P20') return setErrors({ phone: 'P20' });
      return result;
    });
  }

  return (
    <form className="card narrow" onSubmit={submit} noValidate>
      <Failure failure={failure} />
      <Field label={t.firmName} value={name} onChange={setName} error={errors.name} maxLength={TEXT_MAX} autoComplete="off" />
      <PhoneField value={phone} onChange={setPhone} error={errors.phone} autoComplete="off" />
      <SizeChoice value={size} error={errors.size} onChange={setSize} />
      <Submit busy={busy} busyText={t.sending}>{t.addFirmSend}</Submit>
    </form>
  );
}
