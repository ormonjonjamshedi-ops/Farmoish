import type { OrderRow } from '@farmoish/contracts';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { currentLang } from '../../i18n/lang';
import { ui } from '../../i18n/ui';
import { showDate, showDay } from '../../lib/format';
import { currentAccount, homeOf, readApi } from '../../lib/server-api';
import { AppShell } from '../../ui/app-shell';
import { Icon } from '../../ui/icons';
import { OrderStatusTag } from '../../ui/order-status';
import { Message } from '../../ui/parts';
import { money } from '../../ui/product-card';

/** A shop's sent orders, a firm's received ones, newest first (004-AC19, AC20). */
export default async function Orders() {
  const me = await currentAccount();
  if (me.role === 'admin') redirect(homeOf(me));
  const lang = await currentLang();
  const t = ui[lang];
  const { items } = await readApi<{ items: OrderRow[] }>(`/${me.role}/orders`);
  return (
    <AppShell place="orders" title={t.orders} role={me.role}>
      {items.length === 0
        ? <div className="empty"><span className="tile info"><Icon name="list" /></span><Message code="P14" /></div>
        : (
          <div className="products">
            {items.map((order) => (
              <article className="product order-row" key={order.id}>
                <div className="about">
                  <div className="row between wrap"><Link className="title" href={`/orders/${order.id}`}>№ {order.number}</Link><OrderStatusTag status={order.status} t={t} /></div>
                  <span className="title">{order.name}</span>
                  <span className="muted">{showDate(order.sentAt, lang)}</span>
                  {order.deliveryDay && <span className="price">{t.deliveryDay}: <b>{showDay(order.deliveryDay, lang)}</b></span>}
                  <b>{money(t, order.total)}</b>
                </div>
              </article>
            ))}
          </div>
        )}
    </AppShell>
  );
}
