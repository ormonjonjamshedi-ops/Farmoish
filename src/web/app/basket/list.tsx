'use client';

import type { BasketSummary } from '@farmoish/contracts';
import Link from 'next/link';
import { useState } from 'react';
import { useText } from '../../i18n/context';
import { useBasketNow } from '../../ui/basket-now';
import { FirmLogo } from '../../ui/firm-logo';
import { Icon } from '../../ui/icons';
import { Message } from '../../ui/parts';
import { money } from '../../ui/product-card';

/** One basket for each firm the shop has lines from (003-AC21, AC22). */
export function List({ baskets }: { baskets: BasketSummary[] }) {
  const t = useText();
  const [items, setItems] = useState(baskets);
  useBasketNow<{ items: BasketSummary[] }>('/shop/baskets', (now) => setItems(now.items));
  if (items.length === 0) return <div className="empty"><span className="tile info"><Icon name="cart" /></span><Message code="P14" /></div>;
  return (
    <div className="products">
      {items.map(({ firm, lines, total }) => (
        <article className="product firm-row" key={firm.id}>
          <FirmLogo logoId={firm.logoId} />
          <div className="about">
            <Link className="title" href={`/basket/${firm.id}`}>{firm.name}</Link>
            <span className="muted">{t.lineCount.replace('{n}', String(lines))}</span>
            <b>{money(t, total)}</b>
          </div>
        </article>
      ))}
    </div>
  );
}
