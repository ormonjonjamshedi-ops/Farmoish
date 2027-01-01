'use client';

import type { ShopOrder } from '@farmoish/contracts';
import Link from 'next/link';
import { useState } from 'react';
import { useText } from '../../../i18n/context';
import { Note, Submit } from '../../../ui/parts';
import { Failure } from '../../../ui/send';
import { useAct } from './act';

/** What the shop may still do with its order (004-AC21, AC29, AC37). */
export function ShopActions({ order }: { order: ShopOrder }) {
  const t = useText();
  const [asking, setAsking] = useState(false);
  const { busy, failure, setFailure, act } = useAct('shop', order);
  if (!order.can.change && !order.can.cancel) return null;
  const cancel = () => act('cancel');
  return (
    <section className="card no-print">
      {asking ? (
        <>
          <Note code="P55" />
          <Failure failure={failure} retry={cancel} />
          <Submit type="button" kind="danger" busy={busy} busyText={t.sending} onClick={cancel}>{t.cancelOrderYes}</Submit>
          <button type="button" className="button plain" disabled={busy} onClick={() => { setAsking(false); setFailure(undefined); }}>{t.no}</button>
        </>
      ) : (
        <>
          {order.can.change && <Link className="button plain" href={`/orders/${order.id}/change`}>{t.change}</Link>}
          <Submit type="button" kind="danger" busy={false} onClick={() => setAsking(true)}>{t.cancelOrder}</Submit>
        </>
      )}
    </section>
  );
}
