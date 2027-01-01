'use client';

import type { FirmOrder, ShopOrder } from '@farmoish/contracts';
import { useText } from '../../../i18n/context';
import { Note, Submit } from '../../../ui/parts';
import { Failure } from '../../../ui/send';
import type { useAct } from './act';

/** The question before «Расондам» or «Гирифтам»: it cannot be taken back (П-71, П-72), and П-73 says when it ends the order. */
export function ConfirmAsk({ side, order, action, onNo }: { side: 'shop' | 'firm'; order: ShopOrder | FirmOrder; action: ReturnType<typeof useAct>; onNo: () => void }) {
  const t = useText();
  const { busy, failure, act } = action;
  const other = side === 'shop' ? order.confirmed.firm : order.confirmed.shop;
  const yes = () => act('confirm');
  return (
    <section className="card no-print">
      <Note code={side === 'firm' ? 'P71' : 'P72'} />
      {other && <Note code="P73" tone="info" />}
      <Failure failure={failure} retry={yes} />
      <Submit type="button" busy={busy} busyText={t.sending} onClick={yes}>{t.confirmYes}</Submit>
      <button type="button" className="button plain" disabled={busy} onClick={onNo}>{t.no}</button>
    </section>
  );
}
