import { formatMessage, type ProductView } from '@farmoish/contracts';
import { currentLang } from '../../../../../i18n/lang';
import { ui } from '../../../../../i18n/ui';
import type { RequestDetails } from '../../../../../lib/requests';
import { readApi } from '../../../../../lib/server-api';
import { AppShell } from '../../../../../ui/app-shell';
import { Icon } from '../../../../../ui/icons';
import { ProductCard } from '../../../../../ui/product-card';

/** Everything a firm sells, for the admin to look at and not to change (AC31, AC32). */
export default async function FirmCatalogue({ params }: { params: Promise<{ id: string }> }) {
  const id = encodeURIComponent((await params).id);
  const lang = await currentLang();
  const t = ui[lang];
  const [firm, { items }] = await Promise.all([
    readApi<RequestDetails>(`/admin/accounts/${id}`), readApi<{ items: ProductView[] }>(`/admin/accounts/${id}/products`),
  ]);
  return (
    <AppShell place="requests" title={`${t.catalogue}: ${firm.name}`} back={`/admin/requests/${id}`}>
      {items.length === 0 ? (
        <div className="empty"><span className="tile info"><Icon name="box" /></span>{formatMessage('P14', lang)}</div>
      ) : (
        <div className="products">{items.map((p) => <ProductCard key={p.id} product={p} lang={lang} full />)}</div>
      )}
    </AppShell>
  );
}
