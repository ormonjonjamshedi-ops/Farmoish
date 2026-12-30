import { dushanbeDay, type ProductView } from '@farmoish/contracts';
import { currentLang } from '../../../i18n/lang';
import { ui } from '../../../i18n/ui';
import { readApi, requireFirm } from '../../../lib/server-api';
import { AppShell } from '../../../ui/app-shell';
import { ProductForm } from '../product-form';
import { ProductActions } from './actions';

/** One product of the firm. Someone else's or a deleted one opens «Иҷозат нест» (AC35). */
export default async function OneProduct({ params }: { params: Promise<{ id: string }> }) {
  await requireFirm();
  const product = await readApi<ProductView>(`/products/${encodeURIComponent((await params).id)}`);
  return (
    <AppShell place="catalogue" title={ui[await currentLang()].product} back="/catalogue">
      <div className="columns">
        <ProductForm key={product.id} product={product} today={dushanbeDay(new Date())} />
        <ProductActions id={product.id} hidden={product.hidden} />
      </div>
    </AppShell>
  );
}
