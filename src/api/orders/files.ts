import { and, eq } from 'drizzle-orm';
import type { Db } from '../db/database.js';
import { files, orderLines, orders } from '../db/schema.js';

/**
 * What an order lets the other side open: the shop the pictures of the products it ordered, the firm the photo
 * (never the documents) of a shop that ordered from it (004-AC61).
 */
export async function orderShows(db: Db, file: typeof files.$inferSelect, role: 'shop' | 'firm' | 'admin', accountId: string) {
  if (role === 'shop' && file.kind === 'product') {
    const found = await db.select({ id: orders.id }).from(orderLines)
      .innerJoin(orders, eq(orders.id, orderLines.orderId))
      .where(and(eq(orderLines.photoId, file.id), eq(orders.shopId, accountId))).limit(1);
    return found.length > 0;
  }
  if (role === 'firm' && file.kind === 'photo') {
    const found = await db.select({ id: orders.id }).from(orders)
      .where(and(eq(orders.shopId, file.accountId), eq(orders.firmId, accountId))).limit(1);
    return found.length > 0;
  }
  return false;
}
