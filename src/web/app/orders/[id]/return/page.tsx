import type { ShopOrder } from '@farmoish/contracts';
import { redirect } from 'next/navigation';
import { currentLang } from '../../../../i18n/lang';
import { ui } from '../../../../i18n/ui';
import { readApi, requireShop } from '../../../../lib/server-api';
import { AppShell } from '../../../../ui/app-shell';
import { ReturnForm } from './form';

/** The shop chooses what it sends back (005-AC13). An order that takes no return shows itself instead. */
export default async function Return({ params }: { params: Promise<{ id: string }> }) {
  await requireShop();
  const id = encodeURIComponent((await params).id);
  const order = await readApi<ShopOrder>(`/shop/orders/${id}`);
  if (!order.can.claim) redirect(`/orders/${id}?moved=1`);
  const t = ui[await currentLang()];
  return (
    <AppShell place="orders" title={`${t.claimTitle} · ${t.orderTitle.replace('{n}', String(order.number))}`} back={`/orders/${id}`} role="shop">
      <ReturnForm order={order} />
    </AppShell>
  );
}
