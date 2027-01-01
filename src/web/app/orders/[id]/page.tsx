import type { FirmOrder, ShopOrder } from '@farmoish/contracts';
import { redirect } from 'next/navigation';
import { currentLang } from '../../../i18n/lang';
import { ui } from '../../../i18n/ui';
import { currentAccount, homeOf, readApi } from '../../../lib/server-api';
import { AppShell } from '../../../ui/app-shell';
import { Note } from '../../../ui/parts';
import { DeliveryNote } from './note';

export default async function Order({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ sent?: string }> }) {
  const me = await currentAccount();
  if (me.role === 'admin') redirect(homeOf(me));
  const lang = await currentLang();
  const order = await readApi<ShopOrder | FirmOrder>(`/${me.role}/orders/${encodeURIComponent((await params).id)}`);
  return (
    <AppShell place="orders" title={ui[lang].orderTitle.replace('{n}', String(order.number))} back="/orders" role={me.role}>
      {(await searchParams).sent && me.role === 'shop' && <div className="no-print"><Note code="P50" tone="good" icon="check" values={{ number: String(order.number) }} /></div>}
      <DeliveryNote order={order} side={me.role} lang={lang} />
    </AppShell>
  );
}
