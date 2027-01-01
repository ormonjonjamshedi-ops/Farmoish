'use client';

import type { MessageKey, Payment } from '@farmoish/contracts';
import { useId } from 'react';
import { useText } from '../i18n/context';
import { useEarlyChoice } from './hydration';
import { FieldError } from './parts';

export const PAY_LABEL = { cash: 'payCash', card: 'payCard', credit: 'payCredit' } as const;

/** How the shop will pay. Nothing is chosen beforehand (004-AC4); only what the firm can take is offered. */
export function PaymentChoice({ payments, value, error, onChange }: { payments: Payment[]; value?: Payment; error?: MessageKey; onChange: (payment: Payment) => void }) {
  const t = useText();
  const id = useId();
  const group = useEarlyChoice<Payment>(onChange);
  return (
    <fieldset ref={group} className="plain-set" aria-describedby={error ? id : undefined}>
      <legend className="label">{t.payWith}</legend>
      <div className={payments.length === 3 ? 'choices three' : 'choices'}>
        {payments.map((payment) => (
          <label className="choice" key={payment}><input type="radio" name={`${id}-pay`} value={payment} checked={value === payment} onChange={() => onChange(payment)} />{t[PAY_LABEL[payment]]}</label>
        ))}
      </div>
      <FieldError id={id} code={error} />
    </fieldset>
  );
}
