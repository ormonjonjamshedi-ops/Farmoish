import { dushanbeDay } from '@farmoish/contracts';
import { currentLang } from '../../../i18n/lang';
import { ui } from '../../../i18n/ui';
import { requireFirm } from '../../../lib/server-api';
import { AppShell } from '../../../ui/app-shell';
import { ProductForm } from '../product-form';

export default async function NewProduct() {
  await requireFirm();
  return (
    <AppShell place="catalogue" title={ui[await currentLang()].newProduct} back="/catalogue">
      <ProductForm today={dushanbeDay(new Date())} />
    </AppShell>
  );
}
