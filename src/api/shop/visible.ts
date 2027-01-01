import type { ShopProduct } from '@farmoish/contracts';
import { and, eq, inArray } from 'drizzle-orm';
import type { Db } from '../db/database.js';
import { accounts, files, products } from '../db/schema.js';
import { toView } from '../products/view.js';

/** A firm that shops see. Every shop route looks only through these two (plan D3). */
export const approvedFirm = and(eq(accounts.role, 'firm'), eq(accounts.status, 'approved'));
/** A firm a basket may still name: a blocked one keeps its lines, all «Дигар нест» (004-AC53). */
export const knownFirm = and(eq(accounts.role, 'firm'), inArray(accounts.status, ['approved', 'blocked']));
/** A product that shops see; join `accounts` on its firm. */
export const visibleProduct = and(eq(products.hidden, false), approvedFirm);

/** Whether a shop may open the file: the photo of a visible product or the logo of an approved firm (003-AC34). */
export async function shopSees(db: Db, file: typeof files.$inferSelect) {
  if (file.kind === 'logo') {
    return (await db.select({ id: accounts.id }).from(accounts).where(and(eq(accounts.id, file.accountId), approvedFirm))).length > 0;
  }
  if (file.kind !== 'product') return false;
  const rows = await db.select({ id: products.id }).from(products)
    .innerJoin(accounts, eq(accounts.id, products.firmId))
    .where(and(eq(products.photoId, file.id), visibleProduct));
  return rows.length > 0;
}

/** A product without what only its firm may know. */
export function toShopProduct(row: typeof products.$inferSelect, today: string): ShopProduct {
  const { id, name, description, code, photoId, boxPrice, piecesPerBox, piecePrice, discount } = toView(row, today);
  return { id, name, description, code, photoId, boxPrice, piecesPerBox, piecePrice, discount };
}
