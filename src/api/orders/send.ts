import { randomInt } from 'node:crypto';
import { dushanbeDay, isPayment } from '@farmoish/contracts';
import { Inject, Injectable } from '@nestjs/common';
import { and, asc, eq, inArray } from 'drizzle-orm';
import { UUID } from '../admin/queries.js';
import type { Db } from '../db/database.js';
import { accounts, basketLines, orderLines, orders, products } from '../db/schema.js';
import { ApiError } from '../errors.js';
import { field } from '../input.js';
import { notify } from '../notices/notices.js';
import { CLOCK, type Clock } from '../ports/clock.js';
import { knownFirm } from '../shop/visible.js';
import { DB } from '../tokens.js';
import { paymentsOf } from './payments.js';
import { priced } from './priced.js';
import { sameAsSeen, seenFrom } from './seen.js';

/** «Фиристодан»: a copy of the basket becomes an order, all of it or nothing (ADR-0010). */
@Injectable()
export class Sending {
  constructor(@Inject(DB) private readonly db: Db, @Inject(CLOCK) private readonly clock: Clock) {}

  async send(shopId: string, body: unknown): Promise<{ id: string; number: number }> {
    const key = String(field(body, 'key') ?? '');
    if (!UUID.test(key)) throw new ApiError(400, 'P28', { field: 'key' });
    const firmId = String(field(body, 'firmId') ?? '');
    if (!UUID.test(firmId)) throw new ApiError(404, 'P40');
    const seen = seenFrom(body, 'P48');
    const payment = field(body, 'payment');

    return this.db.transaction(async (tx) => {
      // Sends of one shop go one after the other, so a repeat of one finds its order (plan D4).
      const [shop] = await tx.select({ status: accounts.status }).from(accounts).where(eq(accounts.id, shopId)).for('no key update');
      // Blocked while this send was waiting: the guard let it in before that.
      if (shop!.status === 'blocked') throw new ApiError(403, 'P26', { reason: 'blocked' });
      const [done] = await tx.select({ id: orders.id, number: orders.number }).from(orders)
        .where(and(eq(orders.shopId, shopId), eq(orders.sendKey, key)));
      if (done) return done;

      // Locks in one order: accounts, products, basket lines (plan D5).
      const [firm] = await tx.select().from(accounts).where(and(eq(accounts.id, firmId), knownFirm)).for('share');
      if (!firm) throw new ApiError(404, 'P40');
      // A blocked firm's lines are «Дигар нест»: the screen that still shows them is out of date.
      if (firm.status === 'blocked') throw new ApiError(409, 'P48');
      if (!isPayment(payment) || !paymentsOf(firm).includes(payment)) throw new ApiError(400, 'P49', { field: 'payment' });
      const basket = and(eq(basketLines.shopId, shopId), eq(basketLines.firmId, firmId));
      const held = await tx.select().from(products)
        .where(inArray(products.id, tx.select({ id: basketLines.productId }).from(basketLines).where(basket)))
        .orderBy(asc(products.id)).for('share');
      const lines = await tx.select().from(basketLines).where(basket)
        .orderBy(asc(basketLines.createdAt), asc(basketLines.id)).for('update');

      const today = dushanbeDay(this.clock.now());
      const counted = lines.flatMap((line) => {
        const now = priced(held.find((p) => p.id === line.productId), line.unit, today);
        return now ? [{ line, ...now }] : [];
      });
      const now = counted.map(({ line, price, pieces }) => ({ id: line.id, quantity: line.quantity, price, pieces }));
      // With nothing that counts there is nothing to send, whatever the screen showed (AC9).
      if (!counted.length || !sameAsSeen(seen, now)) throw new ApiError(409, 'P48');

      const total = counted.reduce((sum, { line, price }) => sum + price * line.quantity, 0);
      const sentAt = this.clock.now();
      const order = await this.numbered((number) => tx.insert(orders)
        .values({ number, shopId, firmId, sendKey: key, status: 'sent', payment, total, sentAt })
        .onConflictDoNothing({ target: orders.number })
        .returning({ id: orders.id, number: orders.number }));
      await tx.insert(orderLines).values(counted.map(({ line, product, price, pieces }, place) => ({
        orderId: order.id, place, productId: product.id, photoId: product.photoId, name: product.name, code: product.code,
        unit: line.unit, piecesPerBox: pieces, quantity: line.quantity, price,
      })));
      await tx.delete(basketLines).where(inArray(basketLines.id, counted.map(({ line }) => line.id)));
      await notify(tx, { accountId: firmId, orderId: order.id, code: 'P61', createdAt: sentAt });
      return order;
    });
  }

  /** A random free number: a counting one would show a shop how many orders a firm gets (plan D6). */
  private async numbered<T>(insert: (number: number) => Promise<T[]>): Promise<T> {
    for (let attempt = 0; attempt < 20; attempt++) {
      const [order] = await insert(randomInt(100_000, 1_000_000));
      if (order) return order;
    }
    throw new Error('no free order number');
  }
}
