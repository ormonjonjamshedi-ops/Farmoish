import { unitPrice, type Unit } from '@farmoish/contracts';
import type { products } from '../db/schema.js';
import { toShopProduct } from '../shop/visible.js';

/** Today's offer of a product for one unit; null when it is not sold by it any more («Дигар нест»). */
export function priced(row: typeof products.$inferSelect | undefined, unit: Unit, today: string) {
  if (!row || row.hidden) return null;
  const product = toShopProduct(row, today);
  const price = unitPrice(product, unit);
  return price === null ? null : { product, price, pieces: unit === 'box' ? product.piecesPerBox : null };
}
