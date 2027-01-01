import type { FirmOrder, Lang, ShopOrder } from '@farmoish/contracts';
import type { ReactNode } from 'react';
import { ui } from '../../../i18n/ui';
import { showDate, showDay, showPhone } from '../../../lib/format';
import { PAY_LABEL } from '../../../lib/pay-label';
import { mapTiles } from '../../../lib/tiles';
import { Fact } from '../../../ui/account-cards';
import { PlaceMap } from '../../../ui/map';
import { OrderStatusTag } from '../../../ui/order-status';
import { Photo } from '../../../ui/photo';
import { money } from '../../../ui/product-card';
import { ClaimSection } from './claim';
import { PrintButton } from './print';
import { Notes } from './notes';

const Phone = ({ phone }: { phone: string }) => <a className="link" href={`tel:${phone}`}>{showPhone(phone)}</a>;

/** The накладной: the order as it was sent, and the other side (004-AC14 … AC18). `children` are the actions, under the sum. */
export function DeliveryNote({ order, side, lang, children }: { order: ShopOrder | FirmOrder; side: 'shop' | 'firm'; lang: Lang; children?: ReactNode }) {
  const t = ui[lang];
  const shop = (
    <section className="card" key="shop">
      <h2>{t.shop}</h2>
      <dl className="stack tight">
        <Fact name={t.name}>{order.shop.name}</Fact>
        <Fact name={t.phone}><Phone phone={order.shop.phone} /></Fact>
        <Fact name={t.address}>{order.shop.address}</Fact>
      </dl>
      {side === 'firm' && 'lat' in order.shop && (
        <div className="stack no-print">
          <PlaceMap tiles={mapTiles()} point={{ lat: order.shop.lat, lng: order.shop.lng }} />
          {order.shop.photoId && <Photo id={order.shop.photoId} />}
        </div>
      )}
    </section>
  );
  const firm = (
    <section className="card" key="firm">
      <h2>{t.firm}</h2>
      <dl className="stack tight"><Fact name={t.name}>{order.firm.name}</Fact><Fact name={t.phone}><Phone phone={order.firm.phone} /></Fact></dl>
    </section>
  );
  return (
    <div className="columns">
      <div className="stack">
        <section className="card">
          <div className="row between wrap"><OrderStatusTag status={order.status} t={t} /><PrintButton label={t.print} /></div>
          <Notes order={order} side={side} lang={lang} />
          <dl className="stack tight">
            <Fact name={t.sentAt}>{showDate(order.sentAt, lang)}</Fact>
            <Fact name={t.payWith}>{t[PAY_LABEL[order.payment]]}</Fact>
            {order.deliveryDay && <Fact name={t.deliveryDay}>{showDay(order.deliveryDay, lang)}</Fact>}
            {order.returnReason && <Fact name={t.reason}>{order.returnReason}</Fact>}
          </dl>
        </section>
        <section className="card" aria-label={t.goods}>
          <ul className="stack">
            {order.lines.map((line) => (
              <li className="order-line" key={line.id}>
                <img src={`/api/files/${line.photoId}?size=small`} alt="" />
                <div className="about">
                  <span className="strong">{line.name}</span>
                  {line.code && <span className="muted">{t.productCode}: {line.code}</span>}
                  <span>{line.unit === 'box' ? `${t.boxUnit} · ${t.inBox.replace('{n}', String(line.piecesPerBox))}` : t.pieceUnit}</span>
                  <div className="row between wrap"><span>{line.quantity} × {money(t, line.price)}</span><b>{money(t, line.sum)}</b></div>
                </div>
              </li>
            ))}
          </ul>
          <p className="total">{t.total}: <b>{money(t, order.total)}</b></p>
        </section>
        {order.claim && <ClaimSection claim={order.claim} lang={lang} />}
        {children}
      </div>
      <div className="stack">{side === 'firm' ? [shop, firm] : [firm, shop]}</div>
    </div>
  );
}
