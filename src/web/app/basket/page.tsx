import { formatMessage, type BasketSummary } from '@farmoish/contracts';
import Link from 'next/link';
import { currentLang } from '../../i18n/lang';
import { ui } from '../../i18n/ui';
import { readApi, requireShop } from '../../lib/server-api';
import { AppShell } from '../../ui/app-shell';
import { Icon } from '../../ui/icons';
import { money } from '../../ui/product-card';

/** One basket for each firm the shop has lines from (003-AC21, AC22). */
export default async function Baskets() {
  await requireShop();
  const lang = await currentLang();
  const t = ui[lang];
  const { items } = await readApi<{ items: BasketSummary[] }>('/shop/baskets');
  return (
    <AppShell place="basket" title={t.basket}>
      {items.length === 0 ? (
        <div className="empty"><span className="tile info"><Icon name="cart" /></span>{formatMessage('P14', lang)}</div>
      ) : (
        <div className="products">
          {items.map(({ firm, lines, total }) => (
            <article className="product firm-row" key={firm.id}>
              {firm.logoId ? <img className="thumb" src={`/api/files/${firm.logoId}?size=small`} alt="" loading="lazy" /> : <span className="thumb tile firm"><Icon name="firm" size={30} /></span>}
              <div className="about">
                <Link className="title" href={`/basket/${firm.id}`}>{firm.name}</Link>
                <span className="muted">{t.lineCount.replace('{n}', String(lines))}</span>
                <b>{money(t, total)}</b>
              </div>
            </article>
          ))}
        </div>
      )}
    </AppShell>
  );
}
