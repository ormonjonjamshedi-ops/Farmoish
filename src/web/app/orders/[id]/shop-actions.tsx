'use client';

import type { ShopOrder } from '@farmoish/contracts';
import Link from 'next/link';
import { useState } from 'react';
import { useText } from '../../../i18n/context';
import { Note, Submit } from '../../../ui/parts';
import { Failure } from '../../../ui/send';
import { useAct } from './act';
import { ConfirmAsk } from './confirm';

/** What the shop may still do with its order (004-AC21, AC29, AC37). */
export function ShopActions({ order }: { order: ShopOrder }) {
  const t = useText();
  const [asking, setAsking] = useState<'cancel' | 'confirm'>();
  const action = useAct('shop', order);
  const { busy, failure, setFailure, act } = action;
  if (!order.can.change && !order.can.cancel && !order.can.confirm && !order.can.claim) return null;
  const cancel = () => act('cancel');
  const back = () => { setAsking(undefined); setFailure(undefined); };
  if (asking === 'confirm') return <ConfirmAsk side="shop" order={order} action={action} onNo={back} />;
  return (
    <section className="card no-print">
      {asking === 'cancel' ? (
        <>
          <Note code="P55" />
          <Failure failure={failure} retry={cancel} />
          <Submit type="button" kind="danger" busy={busy} busyText={t.sending} onClick={cancel}>{t.cancelOrderYes}</Submit>
          <button type="button" className="button plain" disabled={busy} onClick={back}>{t.no}</button>
        </>
      ) : (
        <>
          {order.can.confirm && <Submit type="button" busy={false} onClick={() => setAsking('confirm')}>{t.received}</Submit>}
          {order.can.claim && <Link className="button plain" href={`/orders/${order.id}/return`}>{order.confirmed.shop ? t.makeClaim : t.shortage}</Link>}
          {order.can.change && <Link className="button plain" href={`/orders/${order.id}/change`}>{t.change}</Link>}
          {order.can.cancel && <Submit type="button" kind="danger" busy={false} onClick={() => setAsking('cancel')}>{t.cancelOrder}</Submit>}
        </>
      )}
    </section>
  );
}
