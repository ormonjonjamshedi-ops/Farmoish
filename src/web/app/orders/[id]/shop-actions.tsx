'use client';

import type { ShopOrder } from '@farmoish/contracts';
import Link from 'next/link';
import { useText } from '../../../i18n/context';

/** What the shop may still do with its order. */
export function ShopActions({ order }: { order: ShopOrder }) {
  const t = useText();
  if (!order.can.change) return null;
  return <section className="card no-print"><Link className="button plain" href={`/orders/${order.id}/change`}>{t.change}</Link></section>;
}
