import { formatMessage, type ShopFirmPage } from '@farmoish/contracts';
import { currentLang } from '../../../i18n/lang';
import { ui } from '../../../i18n/ui';
import { showPhone } from '../../../lib/format';
import { readFound, requireShop } from '../../../lib/server-api';
import { AppShell } from '../../../ui/app-shell';
import { FirmLogo } from '../../../ui/firm-logo';
import { Icon } from '../../../ui/icons';
import { ProductCard } from '../../../ui/product-card';
import { Search } from '../../../ui/search';

/** One firm for a shop: who it is and its visible products (003-AC6 … AC13, AC35). */
export default async function Firm({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ q?: string | string[] }> }) {
  await requireShop();
  const lang = await currentLang();
  const t = ui[lang];
  const id = encodeURIComponent((await params).id);
  const asked = (await searchParams).q;
  const q = typeof asked === 'string' ? asked : '';
  const found = await readFound<ShopFirmPage>(`/shop/firms/${id}?q=${encodeURIComponent(q)}`);
  if (found.missing) {
    return (
      <AppShell place="firms" title={t.firms} back="/firms">
        <div className="empty"><span className="tile info"><Icon name="search" /></span>{formatMessage(found.missing, lang)}</div>
      </AppShell>
    );
  }
  const { firm, items } = found.data;
  return (
    <AppShell place="firms" title={firm.name} back="/firms">
      <section className="card firm-head">
        <FirmLogo logoId={firm.logoId} />
        <div className="stack tight">
          {!q && <span className="strong">{t.productCount.replace('{n}', String(items.length))}</span>}
          <a className="button plain small" href={`tel:${firm.phone}`}><Icon name="phone" size={18} />{showPhone(firm.phone)}</a>
        </div>
      </section>
      <Search key={q} asked={q} path={`/firms/${firm.id}`} hint={t.searchHint} codes={{ api: `/shop/firms/${firm.id}/by-code`, open: `/firms/${firm.id}` }} />
      {items.length === 0 ? (
        <div className="empty"><span className="tile info"><Icon name={q ? 'search' : 'box'} /></span>{formatMessage(q ? 'P31' : 'P14', lang)}</div>
      ) : (
        <div className="posts">{items.map((p) => <ProductCard key={p.id} product={p} lang={lang} href={`/firms/${firm.id}/${p.id}`} />)}</div>
      )}
    </AppShell>
  );
}
