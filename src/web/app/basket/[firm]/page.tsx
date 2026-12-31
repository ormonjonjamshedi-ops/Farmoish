import { formatMessage, type Basket } from '@farmoish/contracts';
import { currentLang } from '../../../i18n/lang';
import { ui } from '../../../i18n/ui';
import { readFound, requireShop } from '../../../lib/server-api';
import { AppShell } from '../../../ui/app-shell';
import { Icon } from '../../../ui/icons';
import { Lines } from './lines';

/** The basket of one firm (003-AC23 … AC25, AC38). */
export default async function FirmBasket({ params }: { params: Promise<{ firm: string }> }) {
  await requireShop();
  const lang = await currentLang();
  const t = ui[lang];
  const found = await readFound<Basket>(`/shop/baskets/${encodeURIComponent((await params).firm)}`);
  if (found.missing) {
    return (
      <AppShell place="basket" title={t.basket} back="/basket">
        <div className="empty"><span className="tile info"><Icon name="search" /></span>{formatMessage(found.missing, lang)}</div>
      </AppShell>
    );
  }
  return (
    <AppShell place="basket" title={found.data.firm.name} back="/basket">
      <Lines basket={found.data} />
    </AppShell>
  );
}
