import { showPrice, type Lang, type ProductView } from '@farmoish/contracts';
import Link from 'next/link';
import { ui, type UiText } from '../i18n/ui';
import { showDay } from '../lib/format';

export const money = (t: UiText, dirams: number) => `${showPrice(dirams)} ${t.somoni}`;

/** One product in a list, with the prices it has. With `href` the whole card opens it. */
export function ProductCard({ product, lang, href }: { product: ProductView; lang: Lang; href?: string }) {
  const t = ui[lang];
  const { name, photoId, boxPrice, piecesPerBox, piecePrice, discount, hidden, code } = product;
  return (
    <article className="product">
      <img className="thumb" src={`/api/files/${photoId}?size=small`} alt="" loading="lazy" />
      <div className="about">
        {href ? <Link className="title" href={href}>{name}</Link> : <span className="title">{name}</span>}
        {boxPrice !== null && <span className="price">{t.boxUnit}: {discount && <><s>{money(t, boxPrice)}</s> </>}<b>{money(t, discount?.price ?? boxPrice)}</b> · {t.inBox.replace('{n}', String(piecesPerBox))}</span>}
        {discount && <span className="tag firm">{t.discountUntil.replace('{day}', showDay(discount.until, lang))}</span>}
        {piecePrice !== null && <span className="price">{t.pieceUnit}: <b>{money(t, piecePrice)}</b></span>}
        {code && <span className="price muted">{t.productCode}: {code}</span>}
        {hidden && <span className="tag off-list">{t.hiddenMark}</span>}
      </div>
    </article>
  );
}
