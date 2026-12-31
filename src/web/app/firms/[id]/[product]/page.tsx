import { formatMessage, type ShopProductPage } from '@farmoish/contracts';
import Link from 'next/link';
import { currentLang } from '../../../../i18n/lang';
import { ui } from '../../../../i18n/ui';
import { readFound, requireShop } from '../../../../lib/server-api';
import { AppShell } from '../../../../ui/app-shell';
import { FirmLogo } from '../../../../ui/firm-logo';
import { Icon } from '../../../../ui/icons';
import { Photo } from '../../../../ui/photo';
import { Prices } from '../../../../ui/product-card';
import { Add } from './add';

/** One visible product of a firm, with the way into the basket (003-AC9, AC14). */
export default async function Product({ params }: { params: Promise<{ id: string; product: string }> }) {
  await requireShop();
  const lang = await currentLang();
  const t = ui[lang];
  const { id, product: productId } = await params;
  const found = await readFound<ShopProductPage>(`/shop/products/${encodeURIComponent(productId)}`);
  if (found.missing) {
    return (
      <AppShell place="firms" title={t.product} back={`/firms/${encodeURIComponent(id)}`}>
        <div className="empty"><span className="tile info"><Icon name="search" /></span>{formatMessage(found.missing, lang)}</div>
      </AppShell>
    );
  }
  const { product, firm, inBasket } = found.data;
  return (
    <AppShell place="firms" title={product.name} back={`/firms/${firm.id}`}>
      <div className="columns">
        <section className="card post">
          <Link className="post-head" href={`/firms/${firm.id}`}><FirmLogo logoId={firm.logoId} /><span>{firm.name}</span></Link>
          <Photo id={product.photoId} />
          <div className="about">
            <Prices product={product} lang={lang} />
            {product.code && <span className="price muted">{t.productCode}: {product.code}</span>}
            {product.description && <p className="text">{product.description}</p>}
          </div>
        </section>
        <Add key={product.id} product={product} inBasket={inBasket} />
      </div>
    </AppShell>
  );
}
