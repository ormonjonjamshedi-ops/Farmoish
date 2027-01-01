'use client';

import type { ContactApp, MessageKey } from '@farmoish/contracts';
import { useRouter } from 'next/navigation';
import { useId, useState, type FormEvent } from 'react';
import { useText } from '../../i18n/context';
import { callApi } from '../../lib/api';
import type { Me } from '../../lib/server-api';
import { useEarlyChoice } from '../../ui/hydration';
import { Field, FieldError, Submit } from '../../ui/parts';
import { Failure, useSend } from '../../ui/send';

const grouped = (card: string) => card.replace(/(\d{4})(?=\d)/g, '$1 ');
const APPS: Record<ContactApp, string> = { whatsapp: 'WhatsApp', telegram: 'Telegram' };

/** Where a shop's money and its receipt go (004-AC1 … AC3). Only the firm sees these. */
export function PaymentCard({ payment }: { payment: NonNullable<Me['payment']> }) {
  const t = useText();
  const router = useRouter();
  const id = useId();
  const [card, setCard] = useState(grouped(payment.card ?? ''));
  const [app, setApp] = useState<ContactApp | undefined>(payment.app ?? undefined);
  const [phone, setPhone] = useState(payment.phone?.replace(/^\+992/, '') ?? '');
  const [wrong, setWrong] = useState<{ field: string; code: MessageKey }>();
  const [kept, setKept] = useState(false);
  const choice = useEarlyChoice<ContactApp>(setApp);
  const { busy, failure, send } = useSend();

  /** A message and «kept» are about what was sent; they go once the text changes. */
  const typed = (set: (value: string) => void) => (value: string) => { set(value); setWrong(undefined); setKept(false); };
  const error = (field: string) => (wrong?.field === field ? wrong.code : undefined);

  function keep(event?: FormEvent) {
    event?.preventDefault();
    setWrong(undefined);
    setKept(false);
    void send(async () => {
      const result = await callApi('PUT', '/me/payment', { card, app, phone });
      if (!result.ok) {
        if (!result.field) return result;
        return setWrong({ field: result.field, code: result.code });
      }
      setKept(true);
      router.refresh();
    });
  }

  return (
    <form className="card" onSubmit={keep} noValidate>
      <h2>{t.payment}</h2>
      <p className="muted">{t.paymentHint}</p>
      <Field label={t.cardNumber} value={card} error={error('card')} inputMode="numeric" autoComplete="off" maxLength={23} onChange={typed(setCard)} />
      <fieldset ref={choice} className="plain-set" aria-describedby={error('app') ? id : undefined}>
        <legend className="label">{t.receiptApp}</legend>
        <div className="choices">
          {(Object.keys(APPS) as ContactApp[]).map((name) => (
            <label className="choice" key={name}><input type="radio" name={`${id}-app`} value={name} checked={app === name} onChange={() => typed(() => setApp(name))('')} />{APPS[name]}</label>
          ))}
        </div>
        <FieldError id={id} code={error('app')} />
      </fieldset>
      <Field label={t.receiptPhone} prefix="+992" value={phone} error={error('phone')} type="tel" inputMode="numeric" maxLength={17} onChange={typed(setPhone)} />
      <Failure failure={failure} />
      {kept && <p className="note good" role="status">{t.saved}</p>}
      <Submit busy={busy} busyText={t.sending}>{t.save}</Submit>
    </form>
  );
}
