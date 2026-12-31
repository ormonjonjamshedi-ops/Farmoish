import { showPrice, type Lang, type ShopProduct } from '@farmoish/contracts';
import Link from 'next/link';
import { ui, type UiText } from '../i18n/ui';
import { showDay } from '../lib/format';

export const money = (t: UiText, dirams: number) => `${showPrice(dirams)} ${t.somoni}`;

/** The prices a product has, a discount with its last day. */
export function Prices({ product, lang }: { product: ShopProduct; lang: Lang }) {
  const t = ui[lang];
  const { boxPrice, piecesPerBox, piecePrice, discount } = product;
  return (
    <>
      {boxPrice !== null && <span className="price">{t.boxUnit}: {discount && <><s>{money(t, boxPrice)}</s> </>}<b>{money(t, discount?.price ?? boxPrice)}</b> · {t.inBox.replace('{n}', String(piecesPerBox))}</span>}
      {discount && <span className="tag firm">{t.discountUntil.replace('{day}', showDay(discount.until, lang))}</span>}
      {piecePrice !== null && <span className="price">{t.pieceUnit}: <b>{money(t, piecePrice)}</b></span>}
    </>
  );
}

/** One product in a list, with the prices it has. With `href` the whole card opens it, `full` adds the description. */
export function ProductCard({ product, lang, href, full }: { product: ShopProduct & { hidden?: boolean }; lang: Lang; href?: string; full?: boolean }) {
  const t = ui[lang];
  const { name, photoId, hidden, code, description } = product;
  return (
    <article className="product">
      <img className="thumb" src={`/api/files/${photoId}?size=small`} alt="" loading="lazy" />
      <div className="about">
        {href ? <Link className="title" href={href}>{name}</Link> : <span className="title">{name}</span>}
        <Prices product={product} lang={lang} />
        {code && <span className="price muted">{t.productCode}: {code}</span>}
        {full && description && <p className="text">{description}</p>}
        {hidden && <span className="tag off-list">{t.hiddenMark}</span>}
      </div>
    </article>
  );
}
