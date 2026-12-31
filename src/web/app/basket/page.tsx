import type { BasketSummary } from '@farmoish/contracts';
import { currentLang } from '../../i18n/lang';
import { ui } from '../../i18n/ui';
import { readApi, requireShop } from '../../lib/server-api';
import { AppShell } from '../../ui/app-shell';
import { List } from './list';

/** The baskets of the shop, one for each firm. */
export default async function Baskets() {
  await requireShop();
  const { items } = await readApi<{ items: BasketSummary[] }>('/shop/baskets');
  return <AppShell place="basket" title={ui[await currentLang()].basket}><List baskets={items} /></AppShell>;
}
