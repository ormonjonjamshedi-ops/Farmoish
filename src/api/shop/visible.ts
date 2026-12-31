import type { ShopProduct } from '@farmoish/contracts';
import { and, eq } from 'drizzle-orm';
import { accounts, products } from '../db/schema.js';
import { toView } from '../products/view.js';

/** A firm that shops see. Every shop route looks only through these two (plan D3). */
export const approvedFirm = and(eq(accounts.role, 'firm'), eq(accounts.status, 'approved'));
/** A product that shops see; join `accounts` on its firm. */
export const visibleProduct = and(eq(products.hidden, false), approvedFirm);

/** A product without what only its firm may know. */
export function toShopProduct(row: typeof products.$inferSelect, today: string): ShopProduct {
  const { id, name, description, code, photoId, boxPrice, piecesPerBox, piecePrice, discount } = toView(row, today);
  return { id, name, description, code, photoId, boxPrice, piecesPerBox, piecePrice, discount };
}
