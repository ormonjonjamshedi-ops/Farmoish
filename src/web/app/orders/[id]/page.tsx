import type { FirmOrder, ShopOrder } from '@farmoish/contracts';
import { redirect } from 'next/navigation';
import { currentLang } from '../../../i18n/lang';
import { ui } from '../../../i18n/ui';
import { currentAccount, homeOf, readApi } from '../../../lib/server-api';
import { AppShell } from '../../../ui/app-shell';
import { Note } from '../../../ui/parts';
import { DeliveryNote } from './note';
import { ShopActions } from './shop-actions';

export default async function Order({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ sent?: string; changed?: string; moved?: string }> }) {
  const me = await currentAccount();
  if (me.role === 'admin') redirect(homeOf(me));
  const lang = await currentLang();
  const order = await readApi<ShopOrder | FirmOrder>(`/${me.role}/orders/${encodeURIComponent((await params).id)}`);
  const { sent, changed, moved } = await searchParams;
  return (
    <AppShell place="orders" title={ui[lang].orderTitle.replace('{n}', String(order.number))} back="/orders" role={me.role}>
      {sent && me.role === 'shop' && <div className="no-print"><Note code="P50" tone="good" icon="check" values={{ number: String(order.number) }} /></div>}
      {changed && me.role === 'shop' && <div className="no-print"><Note code="P68" tone="good" icon="check" /></div>}
      {moved && <div className="no-print"><Note code="P52" tone="info" /></div>}
      <DeliveryNote order={order} side={me.role} lang={lang}>
        {me.role === 'shop' && <ShopActions order={order as ShopOrder} />}
      </DeliveryNote>
    </AppShell>
  );
}
