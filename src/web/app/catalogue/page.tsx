import { formatMessage, type ProductView } from '@farmoish/contracts';
import Link from 'next/link';
import { currentLang } from '../../i18n/lang';
import { ui } from '../../i18n/ui';
import { readApi, requireFirm } from '../../lib/server-api';
import { AppShell } from '../../ui/app-shell';
import { Icon } from '../../ui/icons';
import { ProductCard } from '../../ui/product-card';
import { Search } from '../../ui/search';

/** The firm's own products (AC1–AC5). */
export default async function Catalogue({ searchParams }: { searchParams: Promise<{ q?: string | string[] }> }) {
  await requireFirm();
  const lang = await currentLang();
  const t = ui[lang];
  const asked = (await searchParams).q;
  const q = typeof asked === 'string' ? asked : '';
  const { items } = await readApi<{ items: ProductView[] }>(`/products?q=${encodeURIComponent(q)}`);
  return (
    <AppShell place="catalogue" title={t.catalogue}>
      <div className="toolbar">
        <Search key={q} asked={q} path="/catalogue" hint={t.searchHint} codes={{ api: '/products/by-code', open: '/catalogue' }} />
        <Link className="button primary" href="/catalogue/new"><Icon name="plus" size={20} />{t.addProduct}</Link>
      </div>
      {items.length === 0 ? (
        <div className="empty"><span className="tile info"><Icon name={q ? 'search' : 'box'} /></span>{formatMessage(q ? 'P31' : 'P14', lang)}</div>
      ) : (
        <div className="products">{items.map((p) => <ProductCard key={p.id} product={p} lang={lang} href={`/catalogue/${p.id}`} />)}</div>
      )}
    </AppShell>
  );
}
