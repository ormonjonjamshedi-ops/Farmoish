import { showPrice, type ProductView } from '@farmoish/contracts';
import Link from 'next/link';
import type { UiText } from '../i18n/ui';

export const money = (t: UiText, dirams: number) => `${showPrice(dirams)} ${t.somoni}`;

/** One product in a list, with the prices it has. With `href` the whole card opens it. */
export function ProductCard({ product, t, href }: { product: ProductView; t: UiText; href?: string }) {
  const { name, photoId, boxPrice, piecesPerBox, piecePrice, hidden, code } = product;
  return (
    <article className="product">
      <img className="thumb" src={`/api/files/${photoId}?size=small`} alt="" loading="lazy" />
      <div className="about">
        {href ? <Link className="title" href={href}>{name}</Link> : <span className="title">{name}</span>}
        {boxPrice !== null && <span className="price">{t.boxUnit}: <b>{money(t, boxPrice)}</b> · {t.inBox.replace('{n}', String(piecesPerBox))}</span>}
        {piecePrice !== null && <span className="price">{t.pieceUnit}: <b>{money(t, piecePrice)}</b></span>}
        {code && <span className="price muted">{t.productCode}: {code}</span>}
        {hidden && <span className="tag off-list">{t.hiddenMark}</span>}
      </div>
    </article>
  );
}
