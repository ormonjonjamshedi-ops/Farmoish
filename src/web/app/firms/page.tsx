import { formatMessage, type ShopFirm } from '@farmoish/contracts';
import Link from 'next/link';
import { currentLang } from '../../i18n/lang';
import { ui } from '../../i18n/ui';
import { readApi, requireShop } from '../../lib/server-api';
import { AppShell } from '../../ui/app-shell';
import { Icon } from '../../ui/icons';
import { Search } from '../../ui/search';

/** The firms a shop can order from, by the alphabet (003-AC1 … AC4). */
export default async function Firms({ searchParams }: { searchParams: Promise<{ q?: string | string[] }> }) {
  await requireShop();
  const lang = await currentLang();
  const t = ui[lang];
  const asked = (await searchParams).q;
  const q = typeof asked === 'string' ? asked : '';
  const { items } = await readApi<{ items: ShopFirm[] }>(`/shop/firms?q=${encodeURIComponent(q)}`);
  return (
    <AppShell place="firms" title={t.firms}>
      <Search key={q} asked={q} path="/firms" hint={t.firmName} />
      {items.length === 0 ? (
        <div className="empty"><span className="tile info"><Icon name={q ? 'search' : 'firm'} /></span>{formatMessage(q ? 'P40' : 'P14', lang)}</div>
      ) : (
        <div className="products">
          {items.map((firm) => (
            <article className="product firm-row" key={firm.id}>
              {firm.logoId ? <img className="thumb" src={`/api/files/${firm.logoId}?size=small`} alt="" loading="lazy" /> : <span className="thumb tile firm"><Icon name="firm" size={30} /></span>}
              <Link className="title" href={`/firms/${firm.id}`}>{firm.name}</Link>
            </article>
          ))}
        </div>
      )}
    </AppShell>
  );
}
