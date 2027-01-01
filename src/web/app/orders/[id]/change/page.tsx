import type { OrderDraft } from '@farmoish/contracts';
import { redirect } from 'next/navigation';
import { currentLang } from '../../../../i18n/lang';
import { ui } from '../../../../i18n/ui';
import { readFound, requireShop } from '../../../../lib/server-api';
import { AppShell } from '../../../../ui/app-shell';
import { ChangeForm } from './form';

/** A new order opened for changing (004-AC21). One that moved on shows itself instead. */
export default async function ChangeOrder({ params }: { params: Promise<{ id: string }> }) {
  await requireShop();
  const id = encodeURIComponent((await params).id);
  const found = await readFound<OrderDraft>(`/shop/orders/${id}/draft`, 409);
  if (found.missing) redirect(`/orders/${id}?moved=1`);
  return (
    <AppShell place="orders" title={ui[await currentLang()].orderTitle.replace('{n}', String(found.data.number))} back={`/orders/${id}`} role="shop">
      <ChangeForm draft={found.data} />
    </AppShell>
  );
}
