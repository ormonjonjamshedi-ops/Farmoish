import { dushanbeDay, isPayment, type OrderDraft } from '@farmoish/contracts';
import { Inject, Injectable } from '@nestjs/common';
import { and, asc, eq, inArray } from 'drizzle-orm';
import { UUID } from '../admin/queries.js';
import type { Db } from '../db/database.js';
import { accounts, orderLines, orders, products } from '../db/schema.js';
import { ApiError } from '../errors.js';
import { FILES, removeUnused, type FileStore } from '../files/store.js';
import { dropPhoto } from '../files/unused.js';
import { field } from '../input.js';
import { notify } from '../notices/notices.js';
import { CLOCK, type Clock } from '../ports/clock.js';
import { DB } from '../tokens.js';
import { paymentsOf } from './payments.js';
import { priced } from './priced.js';
import { seenFrom } from './seen.js';

type Tx = Parameters<Parameters<Db['transaction']>[0]>[0];

/** A shop changes its own order while it is new (R-024). */
@Injectable()
export class Changing {
  constructor(@Inject(DB) private readonly db: Db, @Inject(CLOCK) private readonly clock: Clock, @Inject(FILES) private readonly store: FileStore) {}

  /** The order with its lines and today's offer of each. With `lock` nothing of them moves until the end (plan D5). */
  private async open(db: Db | Tx, shopId: string, id: string, lock = false) {
    const query = db.select().from(orders).where(and(eq(orders.id, id), eq(orders.shopId, shopId)));
    const [order] = UUID.test(id) ? await (lock ? query.for('update') : query) : [];
    if (!order) throw new ApiError(403, 'P26');
    if (order.status !== 'sent') throw new ApiError(409, 'P52');
    const [firm] = await db.select().from(accounts).where(eq(accounts.id, order.firmId));
    const held = db.select().from(products)
      .where(inArray(products.id, db.select({ id: orderLines.productId }).from(orderLines).where(eq(orderLines.orderId, id))))
      .orderBy(asc(products.id));
    const rows = await (lock ? held.for('share') : held);
    const lines = await db.select().from(orderLines).where(eq(orderLines.orderId, id)).orderBy(asc(orderLines.place));
    const today = dushanbeDay(this.clock.now());
    return {
      order, payments: paymentsOf(firm!),
      lines: lines.map((line) => ({ line, now: priced(rows.find((p) => p.id === line.productId), line.unit, today) })),
    };
  }

  async draft(shopId: string, id: string): Promise<OrderDraft> {
    const { order, payments, lines } = await this.open(this.db, shopId, id);
    return {
      id: order.id, number: order.number, version: order.version, payment: order.payment, payments,
      lines: lines.map(({ line, now }) => ({
        id: line.id, unit: line.unit, quantity: line.quantity,
        name: now?.product.name ?? line.name, photoId: now?.product.photoId ?? line.photoId,
        now: now && { price: now.price, piecesPerBox: now.pieces },
        ...(now && now.price !== line.price && { oldPrice: line.price }),
        ...(now && line.piecesPerBox !== null && now.pieces !== line.piecesPerBox && { oldPieces: line.piecesPerBox }),
      })),
    };
  }

  async change(shopId: string, id: string, body: unknown): Promise<{ changed: boolean }> {
    const list = field(body, 'gone');
    const gone = Array.isArray(list) ? list.map(String) : [];
    const payment = field(body, 'payment');

    const { changed, names } = await this.db.transaction(async (tx) => {
      const { order, payments, lines } = await this.open(tx, shopId, id, true);
      if (field(body, 'version') !== order.version) throw new ApiError(409, 'P52');
      const seen = seenFrom(body, 'P53');
      // What the screen offered must still be offered at the same price, and what it showed as gone still gone (D3).
      const kept = seen.map((shown) => {
        const found = lines.find(({ line }) => line.id === shown.id);
        if (!found?.now || found.now.price !== shown.price || found.now.pieces !== shown.pieces) throw new ApiError(409, 'P53');
        return { line: found.line, now: found.now, quantity: shown.quantity };
      });
      if (gone.some((lineId) => lines.find(({ line }) => line.id === lineId)?.now !== null)) throw new ApiError(409, 'P53');
      if (!kept.length) throw new ApiError(400, 'P54');
      if (!isPayment(payment) || !payments.includes(payment)) throw new ApiError(400, 'P49', { field: 'payment' });
      const same = payment === order.payment && kept.length === lines.length && kept.every((k) => k.quantity === k.line.quantity);
      if (same) return { changed: false, names: [] };

      kept.sort((a, b) => a.line.place - b.line.place);
      await tx.delete(orderLines).where(eq(orderLines.orderId, order.id));
      await tx.insert(orderLines).values(kept.map(({ line, now, quantity }) => ({
        orderId: order.id, place: line.place, productId: now.product.id, photoId: now.product.photoId, name: now.product.name,
        code: now.product.code, unit: line.unit, piecesPerBox: now.pieces, quantity, price: now.price,
      })));
      const total = kept.reduce((sum, { now, quantity }) => sum + now.price * quantity, 0);
      await tx.update(orders).set({ payment, total, version: order.version + 1 }).where(eq(orders.id, order.id));
      // A picture that only this order still showed is not needed any more.
      const names: string[] = [];
      for (const photoId of new Set(lines.map(({ line }) => line.photoId))) names.push(...(await dropPhoto(tx, photoId)));
      await notify(tx, { accountId: order.firmId, orderId: order.id, code: 'P62', createdAt: this.clock.now() });
      return { changed: true, names };
    });
    await removeUnused(this.store, names);
    return { changed };
  }
}
