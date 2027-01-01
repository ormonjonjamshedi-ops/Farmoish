import type { Lang } from '@farmoish/contracts';
import { ui } from '../../../../i18n/ui';
import { showMonth } from '../../../../lib/format';
import { readApi } from '../../../../lib/server-api';

/** How many orders of the firm became «Успешно» in each month, and from how many shops (004-AC58). */
export async function Months({ firmId, lang }: { firmId: string; lang: Lang }) {
  const t = ui[lang];
  const { items } = await readApi<{ items: { month: string; orders: number; shops: number }[] }>(`/admin/accounts/${firmId}/months`);
  return (
    <section className="card">
      <h2>{t.doneByMonth}</h2>
      <ul className="months">
        {items.map(({ month, orders, shops }) => (
          <li className="month" key={month}><b>{showMonth(month, lang)}</b><span>{t.orders}: {orders}</span><span>{t.shops}: {shops}</span></li>
        ))}
      </ul>
    </section>
  );
}
