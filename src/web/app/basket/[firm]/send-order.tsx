'use client';

import type { MessageKey, Payment, Seen } from '@farmoish/contracts';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { useText } from '../../../i18n/context';
import type { ApiFailure } from '../../../lib/api';
import { changeBasket, settled } from '../../../ui/basket-now';
import { FieldError, Message, Submit } from '../../../ui/parts';
import { PaymentChoice } from '../../../ui/payment-choice';
import { Failure, useSend } from '../../../ui/send';

interface Props {
  firmId: string;
  payments: Payment[];
  /** Some lines are «Дигар нест» and stay behind (004-AC8). */
  someGone: boolean;
  /** The key of this sending: the same until the basket is read anew. */
  sendKey: () => string;
  /** Called at the press: keeps what the screen shows. Its answer gives the lines once all is saved; null when a field holds no valid number. */
  look: () => () => Seen[] | null;
  /** The basket is not what the screen shows: it is read again, and `code` says why. */
  onChanged: (code: MessageKey) => Promise<ApiFailure | void>;
  onSend: () => void;
}

/** The choice of payment and «Фиристодан» under the basket (004-AC4 … AC13). */
export function SendOrder({ firmId, payments, someGone, sendKey, look, onChanged, onSend }: Props) {
  const t = useText();
  const router = useRouter();
  const [payment, setPayment] = useState<Payment>();
  const [wrong, setWrong] = useState<MessageKey>();
  const [sent, setSent] = useState(false);
  const { busy, failure, send } = useSend();
  // A payment the firm no longer takes is not chosen any more.
  const chosen = payment && payments.includes(payment) ? payment : undefined;

  function press() {
    const seen = look();
    // A number still in its field is saved first, as if the shop had left the field (plan D14).
    (document.activeElement as HTMLElement | null)?.blur();
    setWrong(undefined);
    onSend();
    void send(async () => {
      await settled();
      const lines = seen();
      if (!lines) return setWrong('P44');
      const result = await changeBasket<{ id: string }>('POST', '/shop/orders', { key: sendKey(), firmId, payment: chosen, seen: lines });
      if (result.ok) {
        setSent(true);
        return router.push(`/orders/${result.data.id}?sent=1`);
      }
      if (result.code === 'P44') return setWrong('P44');
      if (result.code === 'P49') setWrong('P49');
      else if (result.code !== 'P48' && result.code !== 'P40') return result;
      return onChanged(result.code);
    });
  }

  return (
    <section className="card">
      <PaymentChoice payments={payments} value={chosen} error={wrong === 'P49' ? wrong : undefined} onChange={(next) => { setPayment(next); setWrong(undefined); }} />
      {someGone && <p className="muted"><Message code="P51" /></p>}
      <FieldError id="send-error" code={wrong === 'P44' ? wrong : undefined} />
      <Failure failure={failure} retry={press} />
      {/* The field keeps the cursor until the press is done: an error appearing above would move the button away from the finger. */}
      <Submit type="button" busy={busy || sent} busyText={t.sending} onMouseDown={(e) => e.preventDefault()} onClick={press}>{t.sendOrder}</Submit>
    </section>
  );
}
