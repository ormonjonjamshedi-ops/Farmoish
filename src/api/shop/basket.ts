import { dushanbeDay, isUnit, parseQuantity, unitPrice } from '@farmoish/contracts';
import { Inject, Injectable } from '@nestjs/common';
import { and, eq, getTableColumns, lt, sql } from 'drizzle-orm';
import { UUID } from '../admin/queries.js';
import type { Db } from '../db/database.js';
import { accounts, basketAdds, basketLines, products } from '../db/schema.js';
import { ApiError } from '../errors.js';
import { field } from '../input.js';
import { CLOCK, type Clock } from '../ports/clock.js';
import { DB } from '../tokens.js';
import { toShopProduct, visibleProduct } from './visible.js';

const text = (body: unknown, name: string) => String(field(body, name) ?? '');
/** A price or a number of pieces the screen showed. It is only remembered, never counted with. */
const seen = (body: unknown, name: string) => {
  const value = field(body, name);
  return typeof value === 'number' && Number.isInteger(value) && value >= 0 && value <= 100_000_000 ? value : null;
};

function quantityFrom(body: unknown) {
  const quantity = parseQuantity(text(body, 'quantity'));
  if (quantity === null) throw new ApiError(400, 'P44', { field: 'quantity' });
  return quantity;
}

/** The baskets of a shop (003, ADR-0008). Every method looks only at the lines of the shop that asks. */
@Injectable()
export class Baskets {
  constructor(@Inject(DB) private readonly db: Db, @Inject(CLOCK) private readonly clock: Clock) {}

  private today() {
    return dushanbeDay(this.clock.now());
  }

  async add(shopId: string, body: unknown): Promise<{ quantity: number }> {
    const key = text(body, 'key');
    if (!UUID.test(key)) throw new ApiError(400, 'P28', { field: 'key' });
    const unit = field(body, 'unit');
    if (!isUnit(unit)) throw new ApiError(400, 'P46', { field: 'unit' });
    const quantity = quantityFrom(body);
    const productId = text(body, 'productId');
    if (!UUID.test(productId)) throw new ApiError(409, 'P41');
    const now = this.clock.now();

    return this.db.transaction(async (tx) => {
      await tx.delete(basketAdds).where(and(eq(basketAdds.shopId, shopId), lt(basketAdds.createdAt, new Date(now.getTime() - 24 * 3600_000))));
      // The same key at the same moment waits here for the first one (AC19). A refusal below takes the key back.
      const [fresh] = await tx.insert(basketAdds).values({ shopId, key, createdAt: now }).onConflictDoNothing().returning();
      // Held until the end, so it cannot be hidden or deleted in between (plan D7).
      const [row] = await tx.select(getTableColumns(products)).from(products)
        .innerJoin(accounts, eq(accounts.id, products.firmId))
        .where(and(eq(products.id, productId), visibleProduct))
        .for('share', { of: products });
      const line = and(eq(basketLines.shopId, shopId), eq(basketLines.productId, productId), eq(basketLines.unit, unit));
      if (!fresh) {
        const [done] = await tx.select({ quantity: basketLines.quantity }).from(basketLines).where(line);
        return { quantity: done?.quantity ?? quantity };
      }
      const price = row && unitPrice(toShopProduct(row, this.today()), unit);
      if (!row || price === null) throw new ApiError(409, 'P41');
      const last = { seenPrice: seen(body, 'seenPrice') ?? price!, seenPieces: unit === 'box' ? seen(body, 'seenPieces') ?? row.piecesPerBox : null, name: row.name };
      const [saved] = await tx.insert(basketLines)
        .values({ shopId, firmId: row.firmId, productId, unit, quantity, ...last, createdAt: now })
        .onConflictDoUpdate({
          target: [basketLines.shopId, basketLines.productId, basketLines.unit],
          set: { ...last, quantity: sql`${basketLines.quantity} + ${quantity}` },
          setWhere: sql`${basketLines.quantity} + ${quantity} <= 10000`,
        })
        .returning({ quantity: basketLines.quantity });
      if (saved) return saved;
      const [full] = await tx.select({ quantity: basketLines.quantity }).from(basketLines).where(line);
      throw new ApiError(409, 'P47', { field: 'quantity', params: { count: String(full!.quantity) } });
    });
  }
}
